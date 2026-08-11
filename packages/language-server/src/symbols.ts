import type { DocumentSymbol } from "vscode-languageserver";
import { SymbolKind } from "vscode-languageserver-types";
import type { Span } from "@arviahq/compiler";
import type { DocumentAnalysis } from "./documents.js";
import { stringifyValueExpr } from "./value-expr.js";

export function getDocumentSymbols(analysis: DocumentAnalysis): DocumentSymbol[] {
  const symbol = (
    name: string,
    kind: SymbolKind,
    span: Span,
    nameSpan: Span,
    children?: DocumentSymbol[],
    detail?: string,
  ): DocumentSymbol => {
    const full = analysis.index.spanToRange(span);
    const sel = analysis.index.spanToRange(nameSpan);
    return {
      name,
      kind,
      detail,
      range: {
        start: { line: full.start.line - 1, character: full.start.col - 1 },
        end: { line: full.end.line - 1, character: full.end.col - 1 },
      },
      selectionRange: {
        start: { line: sel.start.line - 1, character: sel.start.col - 1 },
        end: { line: sel.end.line - 1, character: sel.end.col - 1 },
      },
      children,
    };
  };

  const out: DocumentSymbol[] = [];
  for (const item of analysis.ast.items) {
    switch (item.kind) {
      case "token": {
        const children = item.entries.map((entry) =>
          symbol(
            entry.name,
            SymbolKind.Constant,
            entry.span,
            entry.nameSpan,
            undefined,
            stringifyValueExpr(entry.value),
          ),
        );
        out.push(
          symbol(item.name, SymbolKind.Namespace, item.span, item.nameSpan, children, "token"),
        );
        break;
      }
      case "theme":
        out.push(
          symbol(item.name, SymbolKind.Module, item.span, item.nameSpan, undefined, "theme"),
        );
        break;
      case "global":
        out.push(symbol("global", SymbolKind.Module, item.span, item.span));
        break;
      case "style":
        out.push(
          symbol(item.name, SymbolKind.Constant, item.span, item.nameSpan, undefined, "style"),
        );
        break;
      case "keyframes":
        out.push(
          symbol(item.name, SymbolKind.Function, item.span, item.nameSpan, undefined, "keyframes"),
        );
        break;
      case "component": {
        const children: DocumentSymbol[] = [];
        for (const part of item.items) {
          if (part.kind === "slot") {
            children.push(
              symbol(part.name, SymbolKind.Field, part.span, part.nameSpan, undefined, "slot"),
            );
          }
          if (part.kind === "variant") {
            children.push(
              symbol(
                part.name,
                SymbolKind.Enum,
                part.span,
                part.nameSpan,
                part.arms.map((arm) =>
                  symbol(arm.name, SymbolKind.EnumMember, arm.span, arm.nameSpan),
                ),
                "variant",
              ),
            );
          }
          if (part.kind === "tokens") {
            children.push(
              symbol(
                "tokens",
                SymbolKind.Namespace,
                part.span,
                part.span,
                part.entries.map((entry) =>
                  symbol(
                    entry.name,
                    SymbolKind.Constant,
                    entry.span,
                    entry.nameSpan,
                    undefined,
                    stringifyValueExpr(entry.value),
                  ),
                ),
                "local tokens",
              ),
            );
          }
        }
        out.push(
          symbol(item.name, SymbolKind.Class, item.span, item.nameSpan, children, "component"),
        );
        break;
      }
    }
  }
  return out;
}
