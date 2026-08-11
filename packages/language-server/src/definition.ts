import { pathToFileURL } from "node:url";
import type { Location } from "vscode-languageserver";
import type { ArviaFile, LineIndex, Span } from "@arviahq/compiler";
import { nodeAtOffset } from "./ast-query.js";
import type { DocumentAnalysis } from "./documents.js";
import { findLocalToken } from "./hover.js";
import type { WorkspaceState } from "./workspace.js";

export function getDefinition(
  analysis: DocumentAnalysis,
  offset: number,
  workspace: WorkspaceState,
): Location | null {
  const target = nodeAtOffset(analysis.ast, offset);
  if (!target) return null;

  const theme = workspace.themeFor(analysis.file);
  const isThemeDoc = theme !== null && theme.path === analysis.file;

  const local = (span: Span): Location => locationFor(analysis.file, analysis.index, span);
  const inTheme = (span: Span): Location | null =>
    theme && !isThemeDoc ? locationFor(theme.path, theme.index, span) : null;

  switch (target.kind) {
    case "token-ref": {
      if (target.path.length < 2) return null;
      const [group, name] = target.path as [string, string];
      // Component-local tokens shadow the theme.
      if (target.component) {
        const localToken = findLocalToken(target.component, group, name);
        if (localToken) return local(localToken.span);
      }
      const own = findTokenEntry(analysis.ast, group, name);
      if (own) return local(own);
      const themed = theme && findTokenEntry(theme.ast, group, name);
      return themed ? inTheme(themed) : null;
    }
    case "compose-ref": {
      const own = findStyleSpan(analysis.ast, target.name);
      if (own) return local(own);
      const themed = theme && findStyleSpan(theme.ast, target.name);
      return themed ? inTheme(themed) : null;
    }
    case "variant-name":
      return local(target.variant.nameSpan);
    case "variant-arm-name":
      return local(target.arm.nameSpan);
    default:
      return null;
  }
}

function locationFor(file: string, index: LineIndex, span: Span): Location {
  const range = index.spanToRange(span);
  return {
    uri: pathToFileURL(file).toString(),
    range: {
      start: { line: range.start.line - 1, character: range.start.col - 1 },
      end: { line: range.end.line - 1, character: range.end.col - 1 },
    },
  };
}

function findTokenEntry(ast: ArviaFile, group: string, name: string): Span | null {
  for (const item of ast.items) {
    if (item.kind !== "token" || item.name !== group) continue;
    for (const entry of item.entries) {
      if (entry.name === name) return entry.nameSpan;
    }
  }
  return null;
}

function findStyleSpan(ast: ArviaFile, name: string): Span | null {
  for (const item of ast.items) {
    if (item.kind === "style" && item.name === name) return item.nameSpan;
  }
  return null;
}
