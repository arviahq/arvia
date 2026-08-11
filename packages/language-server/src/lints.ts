import type { Diagnostic as LspDiagnostic } from "vscode-languageserver";
import type { DiagnosticFix, LineIndex, Span } from "@arviahq/compiler";
import type { DocumentAnalysis } from "./documents.js";
import { occurrencesInFile } from "./occurrences.js";

/** Quick-fix payload carried on a diagnostic's `data` (LSP round-trips it). */
export interface FixData {
  fix: DiagnosticFix;
  /** Lint fixes are suggestions, not corrections — never auto-applied. */
  preferred?: boolean;
}

/**
 * Editor-only hints (not compiler diagnostics): discoverability anchors for
 * the quick fixes in code-actions.ts. Suppressed while the file has errors —
 * a half-typed component should not sprout advice.
 */
export function lintDiagnostics(analysis: DocumentAnalysis): LspDiagnostic[] {
  if (analysis.diagnostics.some((d) => d.severity === "error")) return [];

  const lints: LspDiagnostic[] = [];
  for (const item of analysis.ast.items) {
    if (item.kind !== "component") continue;

    // A variant with no inline default (`variant size: sm { ... }`) makes the
    // prop required — flag it as a discoverability hint, not an error.
    for (const variant of item.items) {
      if (variant.kind !== "variant") continue;
      if (variant.defaultArm !== null || variant.arms.length === 0) continue;
      lints.push({
        severity: 4, // Hint
        range: lspRange(analysis.index, variant.nameSpan),
        message: `variant '${variant.name}' of '${item.name}' has no default — the prop is required`,
        source: "arvia",
        code: "missing-default",
        data: {
          preferred: false,
          fix: {
            title: `Add default ': ${variant.arms[0]!.name}'`,
            edits: [
              {
                span: emptySpanAt(analysis.index, variant.nameSpan.end),
                newText: `: ${variant.arms[0]!.name}`,
              },
            ],
          },
        } satisfies FixData,
      });
    }

    // Unused slots stay editor-only (Hint + Unnecessary): an unstyled slot
    // consumed as a TSX className hook is legitimate, so this must never
    // surface in builds — the compiler deliberately has no such warning.
    for (const slot of item.items) {
      if (slot.kind !== "slot" || slot.name === "root" || slot.body.length > 0) continue;
      const occurrences = occurrencesInFile(analysis.ast, {
        kind: "slot",
        component: item,
        name: slot.name,
      });
      if (occurrences.some((o) => o.role === "reference")) continue;
      const removeSpan = spanAt(
        analysis.index,
        slot.span.start,
        skipTrailingWs(analysis.source, slot.span.end),
      );
      lints.push({
        severity: 4, // Hint
        range: lspRange(analysis.index, slot.nameSpan),
        message: `slot '${slot.name}' has no styles and is never referenced in this file`,
        source: "arvia",
        code: "unused-slot",
        tags: [1], // Unnecessary
        data: {
          preferred: false,
          fix: {
            title: `Remove slot '${slot.name}' (may be used from TSX)`,
            edits: [{ span: removeSpan, newText: "" }],
          },
        } satisfies FixData,
      });
    }
  }
  return lints;
}

function skipTrailingWs(source: string, offset: number): number {
  let end = offset;
  while (end < source.length && /\s/.test(source[end]!)) {
    end++;
    if (source[end - 1] === "\n") break; // eat at most one line break
  }
  return end;
}

/** Builds a Span whose start line/col agree with its offsets. */
function spanAt(index: LineIndex, start: number, end: number): Span {
  const pos = index.positionAt(start);
  return { start, end, line: pos.line, col: pos.col };
}

function emptySpanAt(index: LineIndex, offset: number): Span {
  return spanAt(index, offset, offset);
}

export function lspRange(
  index: LineIndex,
  span: Span,
): { start: { line: number; character: number }; end: { line: number; character: number } } {
  const range = index.spanToRange(span);
  return {
    start: { line: range.start.line - 1, character: range.start.col - 1 },
    end: { line: range.end.line - 1, character: range.end.col - 1 },
  };
}
