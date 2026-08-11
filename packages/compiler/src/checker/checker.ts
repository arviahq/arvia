import type { ArviaFile, ComponentBodyItem, ComponentDecl, StyleBodyItem } from "../ast/nodes.js";
import { makeDiagnostic, type Diagnostic, type Span } from "../diagnostics.js";
import {
  buildContextScope,
  registerFileClasses,
  resolveContextClass,
  validateContextMiddle,
  type ContextScope,
} from "../ir/context.js";
import {
  emptyEnv,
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
  env: ThemeEnv;
}

export function check(ast: ArviaFile, options: CheckOptions): CheckResult {
  const diagnostics: Diagnostic[] = [];
  const env: ThemeEnv = options.env ? cloneEnv(options.env) : emptyEnv();
  const file = options.filename;

  const error = (code: string, message: string, span: Span, hint?: string) => {
    diagnostics.push(makeDiagnostic(code, "error", message, file, span, hint));
  };
  const warning = (code: string, message: string, span: Span, hint?: string) => {
    diagnostics.push(makeDiagnostic(code, "warning", message, file, span, hint));
  };

  // Class names for context-ref resolution (keyed by file; scope is same-file + imports).
  registerFileClasses(ast, env, file, undefined, options.minify ?? false);
  const contextScope = buildContextScope(ast, env, file);
  const emitsTokenCatalog = ast.items.some((item) => item.kind === "token");

  for (const item of ast.items) {
    switch (item.kind) {
      case "token": {
        if (item.modes) {
          env.groupModes[item.name] = [...item.modes];
          env.modes = env.modes ? [...new Set([...env.modes, ...item.modes])] : [...item.modes];
        }
        const group = item.name;
        env.tokens[group] ??= {};
        env.tokenDocs[group] ??= {};
        env.tokenTypes[group] ??= {};
        if (item.scale) expandScale(item, env, error);
        for (const e of item.entries) {
          const resolved = resolveValue(e.value, env);
          if (e.modeValues.length > 0 || item.modes) {
            const byMode: TokenModes = {};
            const modes = item.modes ?? env.groupModes[group] ?? ["default"];
            byMode[modes[0]!] = resolved;
            for (const mv of e.modeValues) {
              byMode[mv.mode] = resolveValue(mv.value, env);
            }
            env.tokens[group]![e.name] = byMode;
            if (item.modes) {
              env.groupModes[group] = [...item.modes];
              env.modes ??= [...item.modes];
            }
          } else {
            env.tokens[group]![e.name] = resolved;
          }
          env.tokenTypes[group]![e.name] = inferTypeFromRaw(
            typeof env.tokens[group]![e.name] === "string"
              ? (env.tokens[group]![e.name] as string)
              : resolved,
          );
          if (e.doc) env.tokenDocs[group]![e.name] = e.doc;
        }
        break;
      }
      case "contract": {
        env.contracts[item.name] = {};
        for (const s of item.slots) {
          env.contracts[item.name]![s.name] = s.type.kind === "css" ? s.type.name : "unknown";
        }
        break;
      }
      case "theme": {
        const contract = env.contracts[item.contract];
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
          const got = valueType(e.value, env);
          const want = contract[e.name]!;
          if (got !== "unknown" && want !== "unknown" && got !== want) {
            error("ARV212", `slot '${e.name}' expects <${want}>, got <${got}>`, e.span);
          }
          slots[e.name] = resolveValue(e.value, env);
        }
        for (const slot of Object.keys(contract)) {
          if (!seen.has(slot)) {
            error("ARV213", `theme '${item.name}' missing contract slot '${slot}'`, item.nameSpan);
          }
        }
        env.themes[item.name] = {
          contract: item.contract,
          className: `arvia-theme-${item.name}`,
          slots,
        };
        break;
      }
      case "var": {
        const typeName = item.type.kind === "css" ? item.type.name : "unknown";
        env.vars[item.name] = {
          cssVar: runtimeVarName(item.name),
          type: typeName,
          fallback: item.fallback ? resolveValue(item.fallback, env) : null,
        };
        break;
      }
      case "style": {
        if (item.name === "tokens" && emitsTokenCatalog) {
          error("ARV125", `name 'tokens' conflicts with the tokens export`, item.nameSpan);
        }
        const style = lowerStyleBody(
          item.body,
          env,
          null,
          error,
          warning,
          options.css,
          contextScope,
        );
        for (const c of item.composes) {
          const src = env.styles[c] ?? env.recipes[c];
          if (!src)
            error(
              "ARV220",
              `unknown compose target '${c}'`,
              item.composesSpans[0] ?? item.nameSpan,
            );
        }
        env.styles[item.name] = mergeStyles(
          item.composes.map((c) => env.styles[c] ?? env.recipes[c]).filter(Boolean) as StyleIR[],
          style,
        );
        env.recipes[item.name] = env.styles[item.name]!;
        break;
      }
      case "keyframes": {
        env.keyframes[item.name] = `arvia-kf-${item.name}`;
        break;
      }
      case "component": {
        if (item.name === "tokens" && emitsTokenCatalog) {
          error("ARV125", `name 'tokens' conflicts with the tokens export`, item.nameSpan);
        }
        checkComponent(item, env, error, warning, options.css, contextScope);
        break;
      }
      default:
        break;
    }
  }

  for (const item of ast.items) {
    if (item.kind === "style") checkSelfStyling(item.body, error);
  }

  return { diagnostics, env };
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
  };
}

function expandScale(
  item: Extract<ArviaFile["items"][number], { kind: "token" }>,
  env: ThemeEnv,
  error: (c: string, m: string, s: Span) => void,
): void {
  const scale = item.scale!;
  const group = item.name;
  env.tokens[group] ??= {};
  env.tokenTypes[group] ??= {};
  if (scale.kind === "linear") {
    const base = resolveValue(scale.base, env);
    const parsed = base.match(/^([\d.]+)([a-z%]*)$/i);
    if (!parsed) {
      error("ARV230", `linear scale base must be a dimension`, scale.span);
      return;
    }
    const n = Number(parsed[1]);
    const u = parsed[2]!;
    for (let i = scale.from; i <= scale.to; i++) {
      env.tokens[group]![String(i)] = `${n * i}${u}`;
      env.tokenTypes[group]![String(i)] = "length";
    }
  } else if (scale.kind === "enum") {
    scale.names.forEach((name, i) => {
      const v = resolveValue(scale.values[i]!, env);
      env.tokens[group]![name] = v;
      env.tokenTypes[group]![name] = inferTypeFromRaw(v);
    });
  } else if (scale.kind === "oklch-scale") {
    const chroma = scale.chroma ?? 0.02;
    for (let i = 1; i <= scale.steps; i++) {
      const t = (i - 1) / Math.max(1, scale.steps - 1);
      const l = scale.fromL + (scale.toL - scale.fromL) * t;
      env.tokens[group]![String(i)] = `oklch(${l.toFixed(4)} ${chroma} ${scale.hue})`;
      env.tokenTypes[group]![String(i)] = "color";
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
    if (item.kind === "base") walkBody(item.body);
    if (item.kind === "variant") for (const arm of item.arms) walkBody(arm.body);
    if (item.kind === "when") walkBody(item.body);
    if (item.kind === "decl") walkBody([item]);
  }
}
