import type { DiffChange } from "./diff.js";

/** Plain-text summary for CLI / PR comments. */
export function formatDiff(changes: DiffChange[]): string {
  if (changes.length === 0) return "No semantic style changes.";
  return changes.map((c) => `• ${c.message}`).join("\n");
}

/** GitHub-flavored markdown for CI comments. */
export function formatDiffMarkdown(changes: DiffChange[], title = "Arvia semantic diff"): string {
  if (changes.length === 0) {
    return `### ${title}\n\nNo semantic style changes.`;
  }
  const lines = changes.map((c) => `- ${c.message}`);
  return `### ${title}\n\n${lines.join("\n")}`;
}
