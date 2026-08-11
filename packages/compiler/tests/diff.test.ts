import { describe, expect, it } from "vitest";
import { diffArvia, formatDiff } from "../src/diff/index.js";

describe("arvia semantic diff", () => {
  it("reports property changes with source token paths", () => {
    const before = `
component Button {
  variant tone: danger {
    danger { background: #e5484d }
  }
}
`;
    const after = `
component Button {
  variant tone: danger {
    danger { background: color.danger }
  }
}
`;
    const { changes, text } = diffArvia(before, after);
    expect(changes.some((c) => c.kind === "changed" && c.property === "background")).toBe(
      true,
    );
    expect(text).toMatch(/Button\[tone=danger\]\.root background changed `#e5484d` → `color\.danger`/);
  });

  it("reports gained hover state", () => {
    const before = `style Card { padding: 8px }`;
    const after = `style Card {
  padding: 8px
  &:hover { opacity: 0.9 }
}`;
    const { text } = diffArvia(before, after);
    expect(text).toMatch(/Card gained state :hover/);
  });

  it("reports newly unreachable declarations", () => {
    const before = `style X {
  color: red
}`;
    const after = `style X {
  color: red
  color: blue
}`;
    const { text } = diffArvia(before, after);
    expect(text).toMatch(/1 declaration now unreachable/);
    expect(text).toMatch(/color changed `red` → `blue`/);
  });

  it("is empty for identical sources", () => {
    const src = `style card { padding: 8px }
component Box {
  base { color: black }
}`;
    const { changes, text } = diffArvia(src, src);
    expect(changes).toHaveLength(0);
    expect(text).toBe("No semantic style changes.");
  });

  it("ignores hash noise — only semantic content", () => {
    // Same AST shape; filenames differ but snapshot has no hashes.
    const src = `style title { color: color.text }`;
    const a = diffArvia(src, src, { beforeFile: "a.arv", afterFile: "b.arv" });
    expect(a.changes).toHaveLength(0);
  });

  it("diffs tokens", () => {
    const { text } = diffArvia(
      `token color { primary = #111 }`,
      `token color { primary = #222 }`,
    );
    expect(text).toMatch(/token color\.primary changed `#111` → `#222`/);
  });

  it("formatDiff joins bullets", () => {
    expect(formatDiff([])).toBe("No semantic style changes.");
  });
});
