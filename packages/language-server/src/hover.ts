import type { Hover, Range } from "vscode-languageserver";
import { MarkupKind } from "vscode-languageserver-types";
import type { ComponentDecl, Span, ThemeEnv } from "@arviahq/compiler";
import { nodeAtOffset, type AstTarget } from "./ast-query.js";
import { cssPreviewFor } from "./css-preview.js";
import { cssPropertyHover } from "./cssdata.js";
import type { DocumentAnalysis } from "./documents.js";
import type { ThemeHost } from "./theme-host.js";
import { stringifyValueExpr } from "./value-expr.js";
import { findStyle } from "./walk.js";

export function getHover(
  analysis: DocumentAnalysis,
  offset: number,
  _workspace: ThemeHost,
): Hover | null {
  const target = nodeAtOffset(analysis.ast, offset);
  if (!target) return null;
  const markdown = renderHover(target, analysis);
  const preview = cssPreviewFor(analysis, target);
  if (!markdown && !preview) return null;
  const value = [markdown, preview ? "```css\n" + preview + "```" : null]
    .filter(Boolean)
    .join("\n\n");
  return {
    contents: { kind: MarkupKind.Markdown, value },
    range: rangeOf(analysis, targetSpan(target)),
  };
}

function targetSpan(target: AstTarget): Span {
  switch (target.kind) {
    case "token-ref":
    case "compose-ref":
    case "slot-name":
    case "token-entry":
    case "css-property":
      return target.span;
    case "component-name":
      return target.component.nameSpan;
    case "style-name":
      return target.style.nameSpan;
    case "variant-name":
      return target.variant.nameSpan;
    case "variant-arm-name":
      return target.arm.nameSpan;
  }
}

export function rangeOf(analysis: DocumentAnalysis, span: Span): Range {
  const range = analysis.index.spanToRange(span);
  return {
    start: { line: range.start.line - 1, character: range.start.col - 1 },
    end: { line: range.end.line - 1, character: range.end.col - 1 },
  };
}

function renderHover(target: AstTarget, analysis: DocumentAnalysis): string | null {
  const env = analysis.env;
  switch (target.kind) {
    case "token-ref":
      return tokenRefHover(target.path, target.component, env);
    case "compose-ref":
      return styleHover(target.name, analysis);
    case "token-entry": {
      const heading =
        target.owner === "component"
          ? `**${target.groupName}.${target.entry.name.split(".").pop()}** — local to \`${target.component?.name}\``
          : `**${target.groupName}.${target.entry.name}**`;
      const doc = target.entry.doc ? `\n\n${target.entry.doc}` : "";
      return `${heading}\n\n\`\`\`css\n${stringifyValueExpr(target.entry.value)}\n\`\`\`${doc}`;
    }
    case "component-name":
      return componentHover(target.component);
    case "style-name":
      return `**style ${target.style.name}** — exported class\n\n\`\`\`ts\nexport const ${target.style.name}: string;\n\`\`\``;
    case "variant-name": {
      const values = target.variant.arms.map((a) => a.name).join(" | ");
      return `**variant ${target.variant.name}** of \`${target.component.name}\`\n\n\`\`\`ts\n${target.variant.name}?: ${values || "never"}\n\`\`\``;
    }
    case "variant-arm-name":
      return `**${target.variant.name}: ${target.arm.name}** — variant arm of \`${target.component.name}\``;
    case "slot-name":
      return `**slot ${target.name}** of \`${target.component.name}\``;
    case "css-property":
      return cssPropertyHover(target.name);
  }
}

function tokenRefHover(
  path: string[],
  component: ComponentDecl | null,
  env: ThemeEnv,
): string | null {
  const [group, name] = path;
  if (!group || !name) return null;
  // Component-local tokens shadow the theme.
  const local = component ? findLocalToken(component, group, name) : null;
  if (local) {
    const doc = local.doc ? `\n\n${local.doc}` : "";
    return `**${group}.${name}** — local to \`${component!.name}\`\n\n\`\`\`css\n${local.value}\n\`\`\`${doc}`;
  }

  const entry = env.tokens[group]?.[name];
  if (entry === undefined) return null;

  let body: string;
  if (typeof entry === "string") {
    body = `\`\`\`css\n${entry}\n\`\`\``;
  } else {
    const rows = Object.entries(entry)
      .map(([mode, value]) => `| ${mode} | \`${value}\` |`)
      .join("\n");
    body = `| mode | value |\n| --- | --- |\n${rows}`;
  }

  const doc = env.tokenDocs[group]?.[name];
  const docLine = doc ? `\n\n${doc}` : "";
  const cssVar = env.modes ? `\n\n\`var(--arvia-${group}-${name})\`` : "";
  return `**${group}.${name}**\n\n${body}${docLine}${cssVar}`;
}

function styleHover(name: string, analysis: DocumentAnalysis): string | null {
  const style = findStyle(analysis.ast, name);
  const recipe = analysis.env.recipes[name] ?? analysis.env.styles[name];
  if (!recipe) return style ? `**style ${name}**` : null;
  const shown = recipe.decls.slice(0, 8);
  const lines = shown.map((d) => `${d.property}: ${d.value};`);
  if (recipe.decls.length > shown.length) {
    lines.push(`/* +${recipe.decls.length - shown.length} more */`);
  }
  const selectorList = recipe.states
    .flatMap((s) => s.selectors)
    .map((sel) => `\`&${sel.trim()}\``)
    .join(", ");
  const states =
    recipe.states.length > 0
      ? `\n\n${recipe.states.length} state${recipe.states.length === 1 ? "" : "s"}: ${selectorList}`
      : "";
  return `**style ${name}**\n\n\`\`\`css\n${lines.join("\n")}\n\`\`\`${states}`;
}

function componentHover(component: ComponentDecl): string {
  const slots = new Set<string>(["root"]);
  const variants: string[] = [];
  for (const item of component.items) {
    if (item.kind === "slot" || item.kind === "slotblock") slots.add(item.name);
    if (item.kind === "variant") {
      variants.push(`${item.name}: ${item.arms.map((a) => a.name).join(" | ")}`);
    }
  }
  const lines = [
    `slots: ${[...slots].join(", ")}`,
    ...(variants.length > 0 ? variants : ["(no variants)"]),
  ];
  return `**component ${component.name}**\n\n\`\`\`\n${lines.join("\n")}\n\`\`\``;
}

export function findLocalToken(
  component: ComponentDecl,
  group: string,
  name: string,
): { value: string; doc: string | null; span: Span } | null {
  for (const item of component.items) {
    if (item.kind !== "tokens") continue;
    for (const entry of item.entries) {
      const dot = entry.name.indexOf(".");
      const entryGroup = dot === -1 ? "local" : entry.name.slice(0, dot);
      const entryName = dot === -1 ? entry.name : entry.name.slice(dot + 1);
      if (entryGroup === group && entryName === name) {
        return { value: stringifyValueExpr(entry.value), doc: entry.doc, span: entry.nameSpan };
      }
    }
  }
  return null;
}
