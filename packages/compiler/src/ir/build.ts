import type {
  ArviaFile,
  AtRule,
  ComponentBodyItem,
  ComponentDecl,
  StyleBodyItem,
  StyleDecl,
} from "../ast/nodes.js";
import { resolveValue, type LocalTokens } from "../values.js";
import {
  buildContextScope,
  registerFileClasses,
  resolveContextClass,
  validateContextMiddle,
  type ContextScope,
} from "./context.js";
import { hashName, relativeName } from "./hash.js";
import {
  emptyStyle,
  isEmptyStyle,
  themeSlotVar,
  type AtRuleIR,
  type ComponentIR,
  type CompoundIR,
  type FileIR,
  type GlobalRuleIR,
  type KeyframesIR,
  type StyleDeclIR,
  type StyleIR,
  type ThemeEnv,
  type ThemeInstanceIR,
  type ThemeVarIR,
  type VarIR,
  type VariantIR,
} from "./ir.js";

export interface BuildOptions {
  filename: string;
  root?: string;
  minify?: boolean;
  layer?: string | null;
}

export function buildIR(ast: ArviaFile, env: ThemeEnv, options: BuildOptions): FileIR {
  const rel = relativeName(options.filename, options.root);
  const minify = options.minify ?? false;

  registerFileClasses(ast, env, options.filename, options.root, minify);
  const contextScope = buildContextScope(ast, env, options.filename);

  const globals: GlobalRuleIR[] = [];
  const globalAtRules: AtRuleIR[] = [];
  const components: ComponentIR[] = [];
  const styles: StyleDeclIR[] = [];
  const themes: ThemeInstanceIR[] = [];
  const vars: VarIR[] = [];
  const keyframes: KeyframesIR[] = [];

  // Only files that declare `token` blocks emit the token catalog (JS/DTS) and
  // the CSS custom-property definitions. Component files that inherit a shared
  // theme env must not re-ship the catalog — consumers import tokens from the
  // theme module (or `virtual:arvia/tokens` under Vite).
  const emitTokenCatalog = ast.items.some((item) => item.kind === "token");
  const themeVars: ThemeVarIR[] = [];
  if (emitTokenCatalog) {
    for (const [group, bucket] of Object.entries(env.tokens)) {
      for (const [name, entry] of Object.entries(bucket)) {
        const byMode: Record<string, string> = {};
        if (typeof entry === "string") {
          // Non-moded groups keep a single "default" key (literals / invariant CSS).
          byMode[env.groupModes[group]?.[0] ?? "default"] = entry;
        } else {
          Object.assign(byMode, entry);
        }
        themeVars.push({
          group,
          name,
          doc: env.tokenDocs[group]?.[name] ?? null,
          byMode,
        });
      }
    }
  }

  for (const [name, t] of Object.entries(env.themes)) {
    themes.push({
      name,
      nameSpan: { start: 0, end: 0, line: 1, col: 1 },
      contract: t.contract,
      className: t.className,
      slots: Object.entries(t.slots).map(([slot, value]) => ({
        name: slot,
        cssVar: themeSlotVar(name, slot),
        value,
      })),
    });
  }

  for (const [name, v] of Object.entries(env.vars)) {
    vars.push({
      name,
      nameSpan: { start: 0, end: 0, line: 1, col: 1 },
      cssVar: v.cssVar,
      type: v.type,
      fallback: v.fallback,
    });
  }

  for (const item of ast.items) {
    switch (item.kind) {
      case "global": {
        globals.push({
          selector: item.selector,
          decls: lowerDecls(item.body, env, null),
        });
        for (const b of item.body) {
          if (b.kind === "atrule") globalAtRules.push(lowerAtRule(b, env));
        }
        break;
      }
      case "style":
        styles.push(buildStyleDecl(item, env, rel, minify, contextScope));
        break;
      case "component":
        components.push(buildComponent(item, env, rel, minify, contextScope));
        break;
      case "keyframes":
        keyframes.push({
          name: item.name,
          nameSpan: item.nameSpan,
          animationName: env.keyframes[item.name] ?? `arvia-kf-${item.name}`,
          steps: item.steps.map((s) => ({
            offset: s.offset,
            decls: s.decls.map((d) => ({
              property: d.property,
              value: resolveValue(d.value, env),
            })),
          })),
        });
        break;
      case "atrule": {
        // Top-level at-rules that wrap constructs — emit wrappers + nested items
        if (item.body?.items.length) {
          for (const nested of item.body.items) {
            if (nested.kind === "component") {
              const c = buildComponent(nested, env, rel, minify, contextScope);
              c.layers = [
                `@${item.name}${item.prelude ? " " + item.prelude : ""}`,
                ...(c.layers ?? []),
              ];
              components.push(c);
            } else if (nested.kind === "style") {
              const s = buildStyleDecl(nested, env, rel, minify, contextScope);
              s.layers = [
                `@${item.name}${item.prelude ? " " + item.prelude : ""}`,
                ...(s.layers ?? []),
              ];
              styles.push(s);
            }
          }
        }
        if (
          item.body &&
          (item.body.decls.length > 0 ||
            item.body.rules.length > 0 ||
            item.body.atRules.length > 0 ||
            !item.body.items.length)
        ) {
          globalAtRules.push(lowerAtRule(item, env));
        } else if (!item.body) {
          globalAtRules.push(lowerAtRule(item, env));
        }
        break;
      }
      case "theme": {
        const existing = themes.find((x) => x.name === item.name);
        if (existing) existing.nameSpan = item.nameSpan;
        break;
      }
      case "var": {
        const existing = vars.find((x) => x.name === item.name);
        if (existing) existing.nameSpan = item.nameSpan;
        break;
      }
      default:
        break;
    }
  }

  return {
    globals,
    globalAtRules,
    components,
    styles,
    themeVars,
    groupModes: { ...env.groupModes },
    themeModes: env.modes,
    themes,
    vars,
    keyframes,
    layer: options.layer ?? null,
  };
}

function buildStyleDecl(
  item: StyleDecl,
  env: ThemeEnv,
  rel: string,
  minify: boolean,
  contextScope: ContextScope,
): StyleDeclIR {
  const hash = hashName(rel, item.name);
  const className = minify ? hash : `${item.name}_${hash}`;
  const style = lowerStyleItems(item.body, env, null, contextScope);
  for (const c of item.composes) {
    const src = env.styles[c] ?? env.recipes[c];
    if (src) {
      style.decls = [...src.decls, ...style.decls];
      style.states = [...src.states, ...style.states];
      style.atRules = [...src.atRules, ...style.atRules];
      if (src.contexts?.length) {
        style.contexts = [...src.contexts, ...(style.contexts ?? [])];
      }
    }
  }
  return {
    name: item.name,
    nameSpan: item.nameSpan,
    hash,
    className,
    style,
    composeClassNames: [...item.composes],
  };
}

function buildComponent(
  item: ComponentDecl,
  env: ThemeEnv,
  rel: string,
  minify: boolean,
  contextScope: ContextScope,
): ComponentIR {
  const hash = hashName(rel, item.name);
  const slotSet = new Set<string>(["root"]);
  const defaults: Record<string, string> = {};
  const composeClassNames: string[] = [];
  const local: LocalTokens = {};

  for (const it of item.items) {
    if (it.kind === "slot") slotSet.add(it.name);
    if (it.kind === "slotblock") slotSet.add(it.name);
    if (it.kind === "variant" && it.defaultArm) defaults[it.name] = it.defaultArm;
    if (it.kind === "base") {
      for (const c of it.composes) composeClassNames.push(c);
      collectSlots(it.body, slotSet);
    }
    if (it.kind === "tokens") {
      for (const e of it.entries) {
        const parts = e.name.split(".");
        if (parts.length === 2) {
          (local[parts[0]!] ??= {})[parts[1]!] = resolveValue(e.value, env);
        } else {
          (local["local"] ??= {})[e.name] = resolveValue(e.value, env);
        }
      }
    }
  }

  for (const it of item.items) {
    if (it.kind === "variant") for (const arm of it.arms) collectSlots(arm.body, slotSet);
    if (it.kind === "when") collectSlots(it.body, slotSet);
  }

  const slotNames = ["root", ...[...slotSet].filter((s) => s !== "root")];
  const base: Record<string, StyleIR> = {};
  for (const s of slotNames) base[s] = emptyStyle();

  const topDecls: ComponentBodyItem[] = [];
  for (const it of item.items) {
    if (it.kind === "decl" || it.kind === "nest" || it.kind === "atrule" || it.kind === "raw") {
      topDecls.push(it);
    }
    if (it.kind === "slotblock" || it.kind === "slot") {
      mergeSlot(base, it.name, lowerStyleItems(it.body, env, local, contextScope));
    }
    if (it.kind === "base") {
      for (const c of it.composes) {
        const src = env.styles[c] ?? env.recipes[c];
        if (src) mergeSlot(base, "root", src);
      }
      applyBodyToSlots(base, it.body, env, local, contextScope);
    }
  }
  if (topDecls.length) applyBodyToSlots(base, topDecls, env, local, contextScope);

  const variants: VariantIR[] = [];
  for (const it of item.items) {
    if (it.kind !== "variant") continue;
    variants.push({
      name: it.name,
      values: it.arms.map((arm) => {
        const slots: Record<string, StyleIR> = {};
        for (const s of slotNames) slots[s] = emptyStyle();
        applyBodyToSlots(slots, arm.body, env, local, contextScope);
        for (const s of Object.keys(slots)) {
          if (isEmptyStyle(slots[s]!)) delete slots[s];
        }
        return { name: arm.name, slots };
      }),
    });
  }

  const compounds: CompoundIR[] = [];
  for (const it of item.items) {
    if (it.kind !== "when") continue;
    const slots: Record<string, StyleIR> = {};
    for (const s of slotNames) slots[s] = emptyStyle();
    applyBodyToSlots(slots, it.body, env, local, contextScope);
    for (const s of Object.keys(slots)) {
      if (isEmptyStyle(slots[s]!)) delete slots[s];
    }
    compounds.push({
      match: it.conditions.map((c) => [c.variant, c.value]),
      slots,
    });
  }

  return {
    name: item.name,
    nameSpan: item.nameSpan,
    hash,
    rel,
    minify,
    slotNames,
    base,
    variants,
    compounds,
    defaults,
    composeClassNames,
  };
}

function collectSlots(body: ComponentBodyItem[], slotSet: Set<string>): void {
  for (const b of body) {
    if (b.kind === "slotblock") slotSet.add(b.name);
    if (b.kind === "nest") {
      for (const s of b.slots) slotSet.add(s.name);
      collectSlots(b.body as ComponentBodyItem[], slotSet);
    }
    if (b.kind === "context") collectSlots(b.body as ComponentBodyItem[], slotSet);
  }
}

function mergeSlot(base: Record<string, StyleIR>, slot: string, style: StyleIR): void {
  const target = (base[slot] ??= emptyStyle());
  target.decls.push(...style.decls);
  target.states.push(...style.states);
  target.atRules.push(...style.atRules);
  if (style.contexts?.length) (target.contexts ??= []).push(...style.contexts);
  if (style.raw) (target.raw ??= []).push(...style.raw);
}

function applyBodyToSlots(
  slots: Record<string, StyleIR>,
  body: ComponentBodyItem[],
  env: ThemeEnv,
  local: LocalTokens,
  contextScope: ContextScope,
): void {
  for (const b of body) {
    switch (b.kind) {
      case "decl":
        mergeSlot(slots, "root", {
          decls: [{ property: b.property, value: resolveValue(b.value, env, local) }],
          states: [],
          atRules: [],
        });
        break;
      case "slotblock":
        mergeSlot(slots, b.name, lowerStyleItems(b.body, env, local, contextScope));
        break;
      case "nest": {
        const rootDecls = lowerDecls(b.body, env, local);
        const state = {
          ...(b.prefix ? { prefix: b.prefix } : {}),
          selectors: [b.suffix],
          decls: rootDecls,
          slotDecls: {} as Record<string, { property: string; value: string }[]>,
        };
        for (const s of b.slots) {
          state.slotDecls[s.name] = lowerDecls(s.body, env, local);
        }
        (slots.root ??= emptyStyle()).states.push(state);
        break;
      }
      case "atrule":
        (slots.root ??= emptyStyle()).atRules.push(lowerAtRule(b, env, local));
        break;
      case "raw":
        ((slots.root ??= emptyStyle()).raw ??= []).push(b.css);
        break;
      case "context": {
        const contextClass = resolveContextClass(b.refPath, contextScope);
        if (contextClass && !validateContextMiddle(b.middle)) {
          const decls = lowerDecls(b.body, env, local);
          // Only emit when body is declaration-only (ARV282).
          if (b.body.every((n) => n.kind === "decl")) {
            const root = (slots.root ??= emptyStyle());
            (root.contexts ??= []).push({
              contextClass,
              middle: b.middle,
              decls,
            });
          }
        }
        break;
      }
      default:
        break;
    }
  }
}

function lowerDecls(
  body: StyleBodyItem[],
  env: ThemeEnv,
  local: LocalTokens | null,
): { property: string; value: string }[] {
  const out: { property: string; value: string }[] = [];
  for (const item of body) {
    if (item.kind === "decl") {
      out.push({ property: item.property, value: resolveValue(item.value, env, local) });
    }
  }
  return out;
}

function lowerStyleItems(
  body: StyleBodyItem[],
  env: ThemeEnv,
  local: LocalTokens | null,
  contextScope: ContextScope,
): StyleIR {
  const style = emptyStyle();
  for (const item of body) {
    switch (item.kind) {
      case "decl":
        style.decls.push({
          property: item.property,
          value: resolveValue(item.value, env, local),
        });
        break;
      case "nest":
        style.states.push({
          ...(item.prefix ? { prefix: item.prefix } : {}),
          selectors: [item.suffix],
          decls: lowerDecls(item.body, env, local),
        });
        break;
      case "atrule":
        style.atRules.push(lowerAtRule(item, env, local));
        break;
      case "raw":
        (style.raw ??= []).push(item.css);
        break;
      case "context": {
        const contextClass = resolveContextClass(item.refPath, contextScope);
        if (contextClass && !validateContextMiddle(item.middle)) {
          if (item.body.every((n) => n.kind === "decl")) {
            (style.contexts ??= []).push({
              contextClass,
              middle: item.middle,
              decls: lowerDecls(item.body, env, local),
            });
          }
        }
        break;
      }
      default:
        break;
    }
  }
  return style;
}

function lowerAtRule(node: AtRule, env: ThemeEnv, local: LocalTokens | null = null): AtRuleIR {
  const prelude = `@${node.name}${node.prelude ? " " + substitutePrelude(node.prelude, env) : ""}`;
  if (!node.body) {
    return { name: node.name, prelude, statement: true, decls: [], rules: [], atRules: [] };
  }
  return {
    name: node.name,
    prelude,
    decls: node.body.decls.map((d) => ({
      property: d.property,
      value: resolveValue(d.value, env, local),
    })),
    rules: node.body.rules.map((r) => ({
      selector: r.selector,
      decls: r.body.decls.map((d) => ({
        property: d.property,
        value: resolveValue(d.value, env, local),
      })),
      rules: [],
      atRules: [],
    })),
    atRules: node.body.atRules.map((a) => lowerAtRule(a, env, local)),
    anchor: node.nameSpan,
  };
}

function substitutePrelude(prelude: string, env: ThemeEnv): string {
  return prelude.replace(
    /\b([A-Za-z_][\w-]*)\.([\w-]+)\b/g,
    (full, group: string, name: string) => {
      const entry = env.tokens[group]?.[name];
      if (entry === undefined) return full;
      if (typeof entry === "string") return entry;
      return Object.values(entry)[0] ?? full;
    },
  );
}
