import type { CompletionItem } from "vscode-languageserver";
import { CompletionItemKind } from "vscode-languageserver-types";
import type { ComponentDecl, ThemeEnv, VariantBlock } from "@arviahq/compiler";
import { allCssProperties, propertyDescription } from "./cssdata.js";
import type { DocumentAnalysis } from "./documents.js";
import { stringifyValueExpr } from "./value-expr.js";

const SECTION_KEYWORDS = ["base", "slot", "variant", "when", "tokens"];
const TOP_KEYWORDS = [
  "import",
  "token",
  "contract",
  "theme",
  "var",
  "style",
  "component",
  "keyframes",
  "global",
];
const DEFAULT_GROUPS = [
  "color",
  "space",
  "radius",
  "font",
  "breakpoint",
  "container-size",
  "duration",
  "easing",
];

function item(label: string, kind: CompletionItemKind, detail?: string): CompletionItem {
  return { label, kind, detail };
}

function tokenKind(group: string, value: string): CompletionItemKind {
  return group === "color" || /^#|rgb|hsl|oklch/.test(value)
    ? CompletionItemKind.Color
    : CompletionItemKind.Constant;
}

/** Returns the component whose span contains the offset, if any. */
function enclosingComponent(analysis: DocumentAnalysis, offset: number): ComponentDecl | null {
  for (const top of analysis.ast.items) {
    if (top.kind === "component" && offset >= top.span.start && offset <= top.span.end) {
      return top;
    }
  }
  return null;
}

function localTokenGroups(component: ComponentDecl | null): Map<string, Map<string, string>> {
  const groups = new Map<string, Map<string, string>>();
  if (!component) return groups;
  for (const part of component.items) {
    if (part.kind !== "tokens") continue;
    for (const entry of part.entries) {
      const dot = entry.name.indexOf(".");
      const groupName = dot === -1 ? "local" : entry.name.slice(0, dot);
      const bareName = dot === -1 ? entry.name : entry.name.slice(dot + 1);
      const bucket = groups.get(groupName) ?? new Map<string, string>();
      bucket.set(bareName, stringifyValueExpr(entry.value));
      groups.set(groupName, bucket);
    }
  }
  return groups;
}

function tokenValueOf(env: ThemeEnv, group: string, name: string): string {
  const entry = env.tokens[group]?.[name];
  if (entry === undefined) return "";
  if (typeof entry === "string") return entry;
  return Object.entries(entry)
    .map(([mode, value]) => `${mode}: ${value}`)
    .join(", ");
}

export function getCompletions(analysis: DocumentAnalysis, offset: number): CompletionItem[] {
  const source = analysis.source;
  const env = analysis.env;
  const before = source.slice(0, offset);
  const lineStart = before.lastIndexOf("\n") + 1;
  const linePrefix = before.slice(lineStart);
  const component = enclosingComponent(analysis, offset);
  const locals = localTokenGroups(component);

  const items: CompletionItem[] = [];

  // `<group>.` → token names with values.
  const groupDot = linePrefix.match(/([A-Za-z_][A-Za-z0-9_-]*)\.$/);
  if (groupDot) {
    const group = groupDot[1]!;
    const localBucket = locals.get(group);
    if (localBucket) {
      for (const [name, value] of localBucket) {
        items.push({
          label: name,
          kind: tokenKind(group, value),
          detail: `${value} — local to ${component!.name}`,
        });
      }
    }
    const bucket = env.tokens[group];
    if (bucket) {
      for (const name of Object.keys(bucket)) {
        if (localBucket?.has(name)) continue;
        const value = tokenValueOf(env, group, name);
        const doc = env.tokenDocs[group]?.[name];
        items.push({
          label: name,
          kind: tokenKind(group, value),
          detail: value,
          documentation: doc,
        });
      }
    }
    if (items.length > 0) return items;
  }

  // `composes ` / `composes Foo, ` → style names from the merged env.
  if (/\bcomposes\s+(?:[\w$]+\s*,\s*)*[\w$]*$/.test(linePrefix)) {
    for (const [name, style] of Object.entries(env.styles)) {
      items.push(item(name, CompletionItemKind.Reference, `style — ${style.decls.length} decls`));
    }
    return items;
  }

  // `@` inside token groups → declared mode names.
  if (linePrefix.endsWith("@")) {
    for (const mode of env.modes ?? []) {
      items.push(item(mode, CompletionItemKind.EnumMember, "theme mode"));
    }
    return items;
  }

  const atBlockStart = /^\s*$/.test(linePrefix) && before.trimEnd().endsWith("{");
  if (atBlockStart) {
    if (/\btoken\s+[\w$-]+\s*\{\s*$/.test(before.slice(-60))) {
      items.push(item("modes:", CompletionItemKind.Keyword, "light | dark;"));
    }
    if (/\btokens\s*\{\s*$/.test(before.slice(-40))) {
      const groups = new Set([...DEFAULT_GROUPS, ...Object.keys(env.tokens)]);
      for (const group of groups) {
        items.push(item(group, CompletionItemKind.Module, "token group"));
      }
    }
    if (/\bcomponent\s+[\w$]+\s*\{\s*$/.test(before)) {
      for (const kw of SECTION_KEYWORDS) {
        items.push(item(kw, CompletionItemKind.Keyword));
      }
    }
    if (items.length > 0) return items;
  }

  // `when ` at component scope → variant names; `when size == ` → arm names.
  if (component) {
    const whenValue = linePrefix.match(
      /\bwhen\s+(?:[\w$]+\s*==\s*[\w$]+\s*&&\s*)*([\w$]+)\s*==\s*$/,
    );
    if (whenValue) {
      const variant = variantsOf(component).find((v) => v.name === whenValue[1]);
      if (variant) {
        for (const value of variant.arms) {
          items.push(item(value, CompletionItemKind.EnumMember, `arm of ${variant.name}`));
        }
        return items;
      }
    }
    const whenVariant = linePrefix.match(/\bwhen\s+(?:[\w$]+\s*==\s*[\w$]+\s*&&\s*)*([\w$]*)$/);
    if (whenVariant) {
      for (const variant of variantsOf(component)) {
        items.push(item(variant.name, CompletionItemKind.Enum, variant.arms.join(" | ")));
      }
      if (items.length > 0) return items;
    }
  }

  // Value position: token groups + CSS keywords.
  if (/:\s*[^;]*$/.test(linePrefix)) {
    const groups = new Set([...Object.keys(env.tokens), ...locals.keys()]);
    for (const group of groups) {
      items.push(item(group, CompletionItemKind.Module, "token group"));
    }
    return items;
  }

  // Property/keyword position: the full MDN-sourced property list.
  for (const prop of allCssProperties()) {
    items.push({
      label: prop.name,
      kind: CompletionItemKind.Property,
      detail: prop.syntax,
      documentation: propertyDescription(prop) || undefined,
    });
  }
  if (items.length > 0 && component) return items;

  for (const kw of [...TOP_KEYWORDS, ...SECTION_KEYWORDS, "composes"]) {
    items.push(item(kw, CompletionItemKind.Keyword));
  }
  return items;
}

function variantsOf(component: ComponentDecl): { name: string; arms: string[] }[] {
  const out: { name: string; arms: string[] }[] = [];
  for (const part of component.items) {
    if (part.kind !== "variant") continue;
    const v = part as VariantBlock;
    out.push({ name: v.name, arms: v.arms.map((a) => a.name) });
  }
  return out;
}
