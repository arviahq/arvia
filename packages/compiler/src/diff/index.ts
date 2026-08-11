import { parse } from "../parser/parser.js";
import type { Diagnostic } from "../diagnostics.js";
import { buildFileSnapshot, type FileSnapshot } from "./snapshot.js";
import { diffSnapshots, type DiffChange } from "./diff.js";
import { formatDiff, formatDiffMarkdown } from "./format.js";

export type { FileSnapshot, StyleSnap, ComponentSnap, DeclSnap } from "./snapshot.js";
export { buildFileSnapshot, countUnreachableDecls } from "./snapshot.js";
export type { DiffChange, DiffKind } from "./diff.js";
export { diffSnapshots } from "./diff.js";
export { formatDiff, formatDiffMarkdown } from "./format.js";
export { formatValueExpr } from "./value.js";

export interface DiffArviaOptions {
  /** Label for the before source (defaults to `before`). */
  beforeFile?: string;
  /** Label for the after source (defaults to `after`). */
  afterFile?: string;
}

export interface DiffArviaResult {
  changes: DiffChange[];
  before: FileSnapshot;
  after: FileSnapshot;
  diagnostics: Diagnostic[];
  text: string;
  markdown: string;
}

/**
 * Parse two `.arv` sources and produce a semantic style diff.
 * Does not run the checker — structure and source values are enough for
 * review bots; invalid files still yield a recovered AST when possible.
 */
export function diffArvia(
  beforeSource: string,
  afterSource: string,
  options: DiffArviaOptions = {},
): DiffArviaResult {
  const beforeFile = options.beforeFile ?? "before.arv";
  const afterFile = options.afterFile ?? "after.arv";
  const beforeParse = parse(beforeSource, beforeFile);
  const afterParse = parse(afterSource, afterFile);
  const diagnostics = [...beforeParse.diagnostics, ...afterParse.diagnostics];

  const before = buildFileSnapshot(beforeParse.ast);
  const after = buildFileSnapshot(afterParse.ast);
  const changes = diffSnapshots(before, after);

  return {
    changes,
    before,
    after,
    diagnostics,
    text: formatDiff(changes),
    markdown: formatDiffMarkdown(changes),
  };
}
