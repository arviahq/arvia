import type { ArviaFile, ComponentBodyItem, ComponentDecl, StyleBodyItem } from "../ast/nodes.js";
import { makeDiagnostic, type Diagnostic, type Span } from "../diagnostics.js";
import {
  buildContextScope,
  buildVisibleEnv,
  registerFileClasses,
  resolveContextClass,
  validateContextMiddle,
  type ContextScope,
} from "../ir/context.js";
import {
  emptyEnv,
  emptyFileExports,
  emptyStyle,
  runtimeVarName,
  type StyleIR,
  type ThemeEnv,
  type TokenModes,
} from "../ir/ir.js";
import { inferTypeFromRaw, resolveValue, valueType, type LocalTokens } from "../values.js";
import { isKnownProperty, matchValueSyntax } from "./css-validate.js";

export interface CheckOptions {
  filename: string;
  env?: ThemeEnv;
  css?: false | "names" | "syntax";
  sharedEnvFile?: boolean;
  minify?: boolean;
  imports?: Record<string, { kind: string; from: string }>;
}

export interface CheckResult {
  diagnostics: Diagnostic[];
  /** Full merged env (for import-graph accumulation). */
  env: ThemeEnv;
  /** Import-scoped + same-file env used for codegen. */
  visibleEnv: ThemeEnv;
}

export function check(ast: ArviaFile, options: CheckOptions): CheckResult {
  const diagnostics: Diagnostic[] = [];
  const env: ThemeEnv = options.env ? cloneEnv(options.env) : emptyEnv();
  const file = options.filename;
  const fileExports = (env.exportsByFile[file] ??= emptyFileExports());

  const error = (code: string, message: string, span: Span, hint?: string) => {
    diagnostics.push(makeDiagnostic(code, "error", message, file, span, hint));
  };
  const warning = (code: string, message: string, span: Span, hint?: string) => {
    diagnostics.push(makeDiagnostic(code, "warning", message, file, span, hint));
  };

  registerFileClasses(ast, env, file, undefined, options.minify ?? false);
  const contextScope = buildContextScope(ast, env, file);
  const visible = buildVisibleEnv(ast, env, file);
  const emitsTokenCatalog = ast.items.some((item) => item.kind === "token");

  for (const item of ast.items) {
    switch (item.kind) {
      case "token": {
        if (item.modes) {
          env.groupModes[item.name] = [...item.modes];
          env.modes = env.modes ? [...new Set([...env.modes, ...item.modes])] : [...item.modes];
          visible.groupModes[item.name] = [...item.modes];
          visible.modes = visible.modes
            ? [...new Set([...visible.modes, ...item.modes])]
            : [...item.modes];
        }
        const group = item.name;
        env.tokens[group] ??= {};
        env.tokenDocs[group] ??= {};
        env.tokenTypes[group] ??= {};
        visible.tokens[group] ??= {};
        visible.tokenDocs[group] ??= {};
        visible.tokenTypes[group] ??= {};
        if (!fileExports.tokens.includes(group)) fileExports.tokens.push(group);
        if (item.scale) expandScale(item, env, visible, error);
        for (const e of item.entries) {
          const resolved = resolveValue(e.value, visible);
          if (e.modeValues.length > 0 || item.modes) {
            const byMode: TokenModes = {};
            const modes = item.modes ?? env.groupModes[group] ?? ["default"];
            byMode[modes[0]!] = resolved;
            for (const mv of e.modeValues) {
              byMode[mv.mode] = resolveValue(mv.value, visible);
            }
            env.tokens[group]![e.name] = byMode;
            visible.tokens[group]![e.name] = byMode;
            if (item.modes) {
              env.groupModes[group] = [...item.modes];
              env.modes ??= [...item.modes];
              visible.groupModes[group] = [...item.modes];
              visible.modes ??= [...item.modes];
            }
          } else {
            env.tokens[group]![e.name] = resolved;
            visible.tokens[group]![e.name] = resolved;
          }
          const inferred = inferTypeFromRaw(
            typeof env.tokens[group]![e.name] === "string"
              ? (env.tokens[group]![e.name] as string)
              : resolved,
          );
          env.tokenTypes[group]![e.name] = inferred;
          visible.tokenTypes[group]![e.name] = inferred;
          if (e.doc) {
            env.tokenDocs[group]![e.name] = e.doc;
            visible.tokenDocs[group]![e.name] = e.doc;
          }
        }
        break;
      }
      case "contract": {
        env.contracts[item.name] = {};
        visible.contracts[item.name] = {};
        if (!fileExports.contracts.includes(item.name)) fileExports.contracts.push(item.name);
        for (const s of item.slots) {
          const t = s.type.kind === "css" ? s.type.name : "unknown";
          env.contracts[item.name]![s.name] = t;
          visible.contracts[item.name]![s.name] = t;
        }
        break;
      }
      case "theme": {
        const contract = visible.contracts[item.contract];
        if (!contract) {
          error("ARV210", `unknown contract '${item.contract}'`, item.contractSpan);
          break;
        }
        const slots: Record<string, string> = {};
        const seen = new Set<string>();
        for (const e of item.entries) {
          seen.add(e.name);
          if (!(e.name in contract)) {
            error("ARV211", `slot '${e.name}' is not in contract '${item.contract}'`, e.nameSpan);
            continue;
          }
          const got = valueType(e.value, visible);
          const want = contract[e.name]!;
          if (got !== "unknown" && want !== "unknown" && got !== want) {
            error("ARV212", `slot '${e.name}' expects <${want}>, got <${got}>`, e.span);
          }
          slots[e.name] = resolveValue(e.value, visible);
        }
        for (const slot of Object.keys(contract)) {
          if (!seen.has(slot)) {
            error("ARV213", `theme '${item.name}' missing contract slot '${slot}'`, item.nameSpan);
          }
        }
        const theme = {
          contract: item.contract,
          className: `arvia-theme-${item.name}`,
          slots,
        };
        env.themes[item.name] = theme;
        visible.themes[item.name] = theme;
        if (!fileExports.themes.includes(item.name)) fileExports.themes.push(item.name);
        break;
      }
      case "var": {
        const entry = {
          cssVar: runtimeVarName(item.name),
          type: item.type.kind === "css" ? item.type.name : "unknown",
          fallback: item.fallback ? resolveValue(item.fallback, visible) : null,
        };
        env.vars[item.name] = entry;
        visible.vars[item.name] = entry;
        if (!fileExports.vars.includes(item.name)) fileExports.vars.push(item.name);
        break;
      }
      case "style": {
        if (item.name === "tokens" && emitsTokenCatalog) {
          error("ARV125", `name 'tokens' conflicts with the tokens export`, item.nameSpan);
        }
        const style = lowerStyleBody(
          item.body,
          visible,
          null,
          error,
          warning,
          options.css,
          contextScope,
        );
        for (let i = 0; i < item.composes.length; i++) {
          const c = item.composes[i]!;
          const src = visible.styles[c] ?? visible.recipes[c];
          if (!src)
            error(
              "ARV220",
              `unknown compose target '${c}'`,
              item.composesSpans[i] ?? item.nameSpan,
            );
        }
        const merged = mergeStyles(
          item.composes
            .map((c) => visible.styles[c] ?? visible.recipes[c])
            .filter(Boolean) as StyleIR[],
          style,
        );
        env.styles[item.name] = merged;
        env.recipes[item.name] = merged;
        visible.styles[item.name] = merged;
        visible.recipes[item.name] = merged;
        if (!fileExports.styles.includes(item.name)) fileExports.styles.push(item.name);
        break;
      }
      case "keyframes": {
        const hashed = `arvia-kf-${item.name}`;
        env.keyframes[item.name] = hashed;
        visible.keyframes[item.name] = hashed;
        if (!fileExports.keyframes.includes(item.name)) fileExports.keyframes.push(item.name);
        break;
      }
      case "component": {
        if (item.name === "tokens" && emitsTokenCatalog) {
          error("ARV125", `name 'tokens' conflicts with the tokens export`, item.nameSpan);
        }
        checkComponent(item, visible, error, warning, options.css, contextScope);
        break;
      }
      default:
        break;
    }
  }

  for (const item of ast.items) {
    if (item.kind === "style") checkSelfStyling(item.body, error);
  }

  visible.exportsByFile = env.exportsByFile;
  return { diagnostics, env, visibleEnv: visible };
}


function warnCss(
  property: string,
  value: string,
  span: Span,
  warning: (c: string, m: string, s: Span) => void,
): void {
  if (!isKnownProperty(property)) {
    warning("ARV180", `unknown CSS property '${property}'`, span);
    return;
  }
  const mismatch = matchValueSyntax(property, value);
  if (mismatch) warning("ARV181", `invalid value for '${property}': ${mismatch}`, span);
}

function cloneEnv(env: ThemeEnv): ThemeEnv {
  return {
    groupModes: structuredClone(env.groupModes),
    modes: env.modes ? [...env.modes] : null,
    tokens: structuredClone(env.tokens),
    tokenDocs: structuredClone(env.tokenDocs),
    tokenTypes: structuredClone(env.tokenTypes),
    recipes: { ...env.recipes },
    contracts: structuredClone(env.contracts),
    themes: structuredClone(env.themes),
    vars: structuredClone(env.vars),
    keyframes: { ...env.keyframes },
    styles: { ...env.styles },
    styleClassesByFile: structuredClone(env.styleClassesByFile),
    componentClassesByFile: structuredClone(env.componentClassesByFile),
    exportsByFile: structuredClone(env.exportsByFile),
  };
}

function expandScale(
  item: Extract<ArviaFile["items"][number], { kind: "token" }>,
  env: ThemeEnv,
  visible: ThemeEnv,
  error: (c: string, m: string, s: Span) => void,
): void {
  const scale = item.scale!;
  const group = item.name;
  env.tokens[group] ??= {};
  env.tokenTypes[group] ??= {};
  visible.tokens[group] ??= {};
  visible.tokenTypes[group] ??= {};
  if (scale.kind === "linear") {
    const base = resolveValue(scale.base, visible);
    const parsed = base.match(/^([\d.]+)([a-z%]*)$/i);
    if (!parsed) {
      error("ARV230", `linear scale base must be a dimension`, scale.span);
      return;
    }
    const n = Number(parsed[1]);
    const u = parsed[2]!;
    for (let i = scale.from; i <= scale.to; i++) {
      const v = `${n * i}${u}`;
      env.tokens[group]![String(i)] = v;
      env.tokenTypes[group]![String(i)] = "length";
      visible.tokens[group]![String(i)] = v;
      visible.tokenTypes[group]![String(i)] = "length";
    }
  } else if (scale.kind === "enum") {
    scale.names.forEach((name, i) => {
      const v = resolveValue(scale.values[i]!, visible);
      env.tokens[group]![name] = v;
      env.tokenTypes[group]![name] = inferTypeFromRaw(v);
      visible.tokens[group]![name] = v;
      visible.tokenTypes[group]![name] = inferTypeFromRaw(v);
    });
  } else if (scale.kind === "oklch-scale") {
    const chroma = scale.chroma ?? 0.02;
    for (let i = 1; i <= scale.steps; i++) {
      const t = (i - 1) / Math.max(1, scale.steps - 1);
      const l = scale.fromL + (scale.toL - scale.fromL) * t;
      const v = `oklch(${l.toFixed(4)} ${chroma} ${scale.hue})`;
      env.tokens[group]![String(i)] = v;
      env.tokenTypes[group]![String(i)] = "color";
      visible.tokens[group]![String(i)] = v;
      visible.tokenTypes[group]![String(i)] = "color";
    }
  }
}

function mergeStyles(bases: StyleIR[], own: StyleIR): StyleIR {
  const out = emptyStyle();
  for (const b of [...bases, own]) {
    out.decls.push(...b.decls);
    out.states.push(...b.states);
    out.atRules.push(...b.atRules);
    if (b.contexts?.length) (out.contexts ??= []).push(...b.contexts);
    if (b.raw) (out.raw ??= []).push(...b.raw);
  }
  return out;
}

function lowerStyleBody(
  body: StyleBodyItem[],
  env: ThemeEnv,
  local: LocalTokens | null,
  error: (c: string, m: string, s: Span, hint?: string) => void,
  warning: (c: string, m: string, s: Span) => void,
  css: CheckOptions["css"],
  contextScope: ContextScope,
): StyleIR {
  const style = emptyStyle();
  for (const item of body) {
    switch (item.kind) {
      case "decl": {
        const value = resolveValue(item.value, env, local, (path, span) => {
          error("ARV240", `unknown reference '${path.join(".")}'`, span);
        });
        if (css !== false) warnCss(item.property, value, item.span, warning);
        style.decls.push({ property: item.property, value });
        break;
      }
      case "nest": {
        const decls: { property: string; value: string }[] = [];
        for (const nested of item.body) {
          if (nested.kind === "decl") {
            decls.push({
              property: nested.property,
              value: resolveValue(nested.value, env, local),
            });
          }
        }
        style.states.push({
          ...(item.prefix ? { prefix: item.prefix } : {}),
          selectors: [item.suffix],
          decls,
        });
        break;
      }
      case "raw":
        (style.raw ??= []).push(item.css);
        break;
      case "context": {
        checkContextBlock(item, env, local, error, warning, css, contextScope, style);
        break;
      }
      case "atrule": {
        style.atRules.push({
          name: item.name,
          prelude: `@${item.name}${item.prelude ? " " + item.prelude : ""}`,
          decls: (item.body?.decls ?? []).map((d) => ({
            property: d.property,
            value: resolveValue(d.value, env, local),
          })),
          rules: [],
          atRules: [],
          statement: item.body == null,
          anchor: item.nameSpan,
        });
        break;
      }
      default:
        break;
    }
  }
  return style;
}

function checkContextBlock(
  item: Extract<StyleBodyItem, { kind: "context" }>,
  env: ThemeEnv,
  local: LocalTokens | null,
  error: (c: string, m: string, s: Span, hint?: string) => void,
  warning: (c: string, m: string, s: Span) => void,
  css: CheckOptions["css"],
  contextScope: ContextScope,
  style: StyleIR,
): void {
  const middleErr = validateContextMiddle(item.middle);
  if (middleErr) {
    error(
      "ARV281",
      middleErr,
      item.middleSpan,
      "Use a pseudo-class, attribute selector, or combinator (e.g. `:hover `, `> `, `.active`)",
    );
  }

  let bodyOk = true;
  for (const nested of item.body) {
    if (nested.kind !== "decl") {
      bodyOk = false;
      error(
        "ARV282",
        "context blocks may only contain declarations",
        nested.span,
        "Move nests, at-rules, and slots out of the context block",
      );
    }
  }

  const resolved = resolveContextClass(item.refPath, contextScope);
  if (!resolved) {
    error(
      "ARV280",
      `unknown context reference '${item.refPath.join(".")}'`,
      item.refSpan,
      "Context refs must name a style or a component[.slot] declared in this file or explicitly imported",
    );
    return;
  }

  if (middleErr || !bodyOk) return;

  const decls: { property: string; value: string }[] = [];
  for (const nested of item.body) {
    if (nested.kind !== "decl") continue;
    const value = resolveValue(nested.value, env, local, (path, span) => {
      error("ARV240", `unknown reference '${path.join(".")}'`, span);
    });
    if (css !== false) warnCss(nested.property, value, nested.span, warning);
    decls.push({ property: nested.property, value });
  }
  (style.contexts ??= []).push({
    contextClass: resolved,
    middle: item.middle,
    decls,
  });
}

function checkSelfStyling(
  body: StyleBodyItem[],
  error: (c: string, m: string, s: Span) => void,
): void {
  for (const item of body) {
    if (item.kind === "nest") {
      if (/^\s*[>+~]/.test(item.suffix) || /^\s+/.test(item.suffix) || / [^:]/.test(item.suffix)) {
        error(
          "ARV250",
          "descendant/combinator selectors are not allowed in `style` (self-styling only)",
          item.suffixSpan,
        );
      }
      checkSelfStyling(item.body, error);
    }
    // Context bodies are declaration-only (ARV282); don't recurse for ARV250.
  }
}

function checkComponent(
  comp: ComponentDecl,
  env: ThemeEnv,
  error: (c: string, m: string, s: Span, hint?: string) => void,
  warning: (c: string, m: string, s: Span, hint?: string) => void,
  css: CheckOptions["css"],
  contextScope: ContextScope,
): void {
  const variantAxes = new Map<string, Set<string>>();

  for (const item of comp.items) {
    if (item.kind === "variant") {
      variantAxes.set(item.name, new Set(item.arms.map((a) => a.name)));
      if (item.defaultArm && !variantAxes.get(item.name)!.has(item.defaultArm)) {
        error(
          "ARV260",
          `default '${item.defaultArm}' is not an arm of variant '${item.name}'`,
          item.defaultSpan ?? item.nameSpan,
        );
      }
    }
  }

  for (const item of comp.items) {
    if (item.kind !== "when") continue;
    const assigned = new Map<string, string>();
    for (const c of item.conditions) {
      if (!variantAxes.has(c.variant)) {
        error("ARV261", `unknown variant '${c.variant}' in when`, c.variantSpan);
        continue;
      }
      if (!variantAxes.get(c.variant)!.has(c.value)) {
        error("ARV262", `'${c.value}' is not an arm of variant '${c.variant}'`, c.valueSpan);
      }
      if (assigned.has(c.variant) && assigned.get(c.variant) !== c.value) {
        error("ARV263", `contradictory when conditions for '${c.variant}'`, c.variantSpan);
      }
      assigned.set(c.variant, c.value);
    }
  }

  const local: LocalTokens = {};
  for (const item of comp.items) {
    if (item.kind !== "tokens") continue;
    for (const e of item.entries) {
      const parts = e.name.split(".");
      if (parts.length === 2) {
        (local[parts[0]!] ??= {})[parts[1]!] = resolveValue(e.value, env);
      } else {
        (local["local"] ??= {})[e.name] = resolveValue(e.value, env);
      }
    }
  }

  const walkBody = (body: ComponentBodyItem[]) => {
    for (const b of body) {
      if (b.kind === "decl") {
        resolveValue(b.value, env, local, (path, span) => {
          error("ARV240", `unknown reference '${path.join(".")}'`, span);
        });
        if (b.value.kind === "call" && b.value.callee) {
          const resolved = resolveValue(b.value.callee, env, local);
          if (resolved.startsWith("var(")) {
            error(
              "ARV270",
              `compile-time function '${b.value.name}' cannot apply to a runtime var`,
              b.value.span,
              "Use relative color syntax: oklch(from var(...) ...)",
            );
          }
        }
        if (css !== false) {
          warnCss(b.property, resolveValue(b.value, env, local), b.span, warning);
        }
      }
      if (b.kind === "context") {
        // Reuse style lowering for validation + IR fragment (decls only).
        const tmp = emptyStyle();
        checkContextBlock(b, env, local, error, warning, css, contextScope, tmp);
      }
      if (b.kind === "nest") walkBody(b.body as ComponentBodyItem[]);
      if (b.kind === "slotblock") walkBody(b.body as ComponentBodyItem[]);
    }
  };

  for (const item of comp.items) {
    if (item.kind === "base") {
      for (let i = 0; i < item.composes.length; i++) {
        const c = item.composes[i]!;
        if (!(env.styles[c] || env.recipes[c])) {
          error(
            "ARV220",
            `unknown compose target '${c}'`,
            item.composesSpans[i] ?? item.nameSpan,
            "Import the style from the file that declares it",
          );
        }
      }
      walkBody(item.body);
    }
    if (item.kind === "variant") for (const arm of item.arms) walkBody(arm.body);
    if (item.kind === "when") walkBody(item.body);
    if (item.kind === "decl") walkBody([item]);
  }
}
