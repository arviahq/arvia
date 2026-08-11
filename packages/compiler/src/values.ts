import type { ValueExpr } from "./ast/nodes.js";
import { cssVarName, groupIsModed, runtimeVarName, themeSlotVar, type ThemeEnv } from "./ir/ir.js";

export type LocalTokens = Record<string, Record<string, string>>;

function inferTypeFromRaw(text: string): string {
  const v = text.trim();
  if (/^#[0-9a-fA-F]{3,8}$/.test(v) || /^(oklch|oklab|rgb|hsl|lab|lch|color|hwb)\(/i.test(v))
    return "color";
  if (/^-?[\d.]+(%)$/.test(v)) return "percentage";
  if (/^-?[\d.]+(px|rem|em|vh|vw|ch|ex|cm|mm|in|pt|pc|vmin|vmax|Q)$/i.test(v)) return "length";
  if (/^-?[\d.]+(deg|rad|grad|turn)$/i.test(v)) return "angle";
  if (/^-?[\d.]+(s|ms)$/i.test(v)) return "time";
  if (/^-?\d+$/.test(v)) return "integer";
  if (/^-?[\d.]+$/.test(v)) return "number";
  return "unknown";
}

/** Resolve a ValueExpr against the theme env to a CSS string. */
export function resolveValue(
  value: ValueExpr,
  env: ThemeEnv,
  localTokens?: LocalTokens | null,
  onUnknown?: (path: string[], span: ValueExpr["span"]) => void,
): string {
  switch (value.kind) {
    case "raw": {
      let text = value.text;
      for (const [name, hashed] of Object.entries(env.keyframes)) {
        text = text.replace(new RegExp(`\\b${name}\\b`, "g"), hashed);
      }
      // Also substitute token refs inside raw multi-value strings
      text = text.replace(
        /\b([A-Za-z_][\w-]*)\.([\w-]+)\b/g,
        (full, group: string, name: string) => {
          const local = localTokens?.[group]?.[name];
          if (local !== undefined) return local;
          const entry = env.tokens[group]?.[name];
          if (entry === undefined) return full;
          if (groupIsModed(env, group)) return `var(${cssVarName(group, name)})`;
          if (typeof entry === "string") return entry;
          return Object.values(entry)[0] ?? full;
        },
      );
      return text;
    }
    case "ref": {
      const path = value.path;
      if (path.length === 1) {
        const theme = env.themes[path[0]!];
        if (theme) return theme.className; // rare
      }
      if (path.length >= 2) {
        const [a, b] = path;
        // Theme.slot → var(--arvia-theme-…)
        if (env.themes[a!]) {
          const theme = env.themes[a!]!;
          if (theme.slots[b!] !== undefined) {
            return `var(${themeSlotVar(a!, b!)})`;
          }
        }
        // var name
        if (env.vars[a!]) {
          const v = env.vars[a!]!;
          return v.fallback != null ? `var(${v.cssVar}, ${v.fallback})` : `var(${v.cssVar})`;
        }
        // token group.name
        const local = localTokens?.[a!]?.[b!];
        if (local !== undefined) return local;
        // local flattened "group.name"
        const flat = localTokens?.["."]?.[`${a}.${b}`];
        if (flat !== undefined) return flat;

        const bucket = env.tokens[a!];
        if (bucket && bucket[b!] !== undefined) {
          if (groupIsModed(env, a!)) return `var(${cssVarName(a!, b!)})`;
          const entry = bucket[b!]!;
          if (typeof entry === "string") return entry;
          const first = env.groupModes[a!]?.[0] ?? Object.keys(entry)[0];
          return (first && entry[first]) || Object.values(entry)[0] || "";
        }
        // keyframes ref
        if (env.keyframes[a!]) return env.keyframes[a!]!;
        onUnknown?.(path, value.span);
        return path.join(".");
      }
      // single segment: runtime var or keyframes
      if (env.vars[path[0]!]) {
        const v = env.vars[path[0]!]!;
        return v.fallback != null ? `var(${v.cssVar}, ${v.fallback})` : `var(${v.cssVar})`;
      }
      if (env.keyframes[path[0]!]) return env.keyframes[path[0]!]!;
      onUnknown?.(path, value.span);
      return path.join(".");
    }
    case "or": {
      // accent or color.primary → var(--a, <resolved>)
      if (
        value.left.kind === "ref" &&
        value.left.path.length === 1 &&
        env.vars[value.left.path[0]!]
      ) {
        const v = env.vars[value.left.path[0]!]!;
        const right = resolveValue(value.right, env, localTokens, onUnknown);
        return `var(${v.cssVar}, ${right})`;
      }
      const l = resolveValue(value.left, env, localTokens, onUnknown);
      const r = resolveValue(value.right, env, localTokens, onUnknown);
      // if left already var(, nest
      if (l.startsWith("var(")) {
        return l.replace(/\)$/, `, ${r})`);
      }
      return r;
    }
    case "binary": {
      const l = resolveValue(value.left, env, localTokens, onUnknown);
      const r = resolveValue(value.right, env, localTokens, onUnknown);
      const fold = tryFoldArithmetic(l, value.op, r);
      if (fold != null) return fold;
      return `calc(${l} ${value.op} ${r})`;
    }
    case "call": {
      // color.primary.darken(10%) — compile-time on static tokens only
      if (value.callee?.kind === "ref") {
        const base = resolveValue(value.callee, env, localTokens, onUnknown);
        if (base.startsWith("var(")) {
          // runtime — leave as relative color hint in checker; emit as-is raw
          return `${value.name}(${base}${value.args.length ? ", " + value.args.map((a) => resolveValue(a, env, localTokens, onUnknown)).join(", ") : ""})`;
        }
        if (value.name === "darken" || value.name === "lighten") {
          // MVP: emit relative color syntax
          const amount = value.args[0]
            ? resolveValue(value.args[0], env, localTokens, onUnknown)
            : "10%";
          const sign = value.name === "darken" ? "-" : "+";
          return `oklch(from ${base} calc(l ${sign} ${amount}) c h)`;
        }
      }
      const args = value.args.map((a) => resolveValue(a, env, localTokens, onUnknown));
      return `${value.name}(${args.join(", ")})`;
    }
  }
}

function tryFoldArithmetic(left: string, op: string, right: string): string | null {
  const a = parseNumberUnit(left);
  const b = parseNumberUnit(right);
  if (!a || !b) return null;
  if (op === "+" || op === "-") {
    if (a.u !== b.u) return null;
    const n = op === "+" ? a.n + b.n : a.n - b.n;
    return `${n}${a.u}`;
  }
  if (op === "*") {
    if (a.u && b.u) return null; // px * px error — caller should check
    const n = a.n * b.n;
    return `${n}${a.u || b.u}`;
  }
  if (op === "/") {
    if (!b.u && a.u) return `${a.n / b.n}${a.u}`;
    if (a.u === b.u) return `${a.n / b.n}`;
    return null;
  }
  return null;
}

function parseNumberUnit(s: string): { n: number; u: string } | null {
  const m = s.trim().match(/^(-?[\d.]+)([a-z%]*)$/i);
  if (!m) return null;
  return { n: Number(m[1]), u: m[2] || "" };
}

export function valueType(value: ValueExpr, env: ThemeEnv, local?: LocalTokens | null): string {
  if (value.kind === "raw") return inferTypeFromRaw(value.text);
  if (value.kind === "ref") {
    const [g, n] = value.path;
    if (g && n && env.tokenTypes[g]?.[n]) return env.tokenTypes[g]![n]!;
    if (g && env.vars[g]) return env.vars[g]!.type;
    if (g && n && env.themes[g]?.slots[n] !== undefined) {
      const contract = env.contracts[env.themes[g]!.contract];
      return contract?.[n] ?? "unknown";
    }
    if (local?.[g!]?.[n!]) return inferTypeFromRaw(local[g!]![n!]!);
  }
  if (value.kind === "or") return valueType(value.left, env, local);
  return "unknown";
}

export { inferTypeFromRaw, runtimeVarName };
