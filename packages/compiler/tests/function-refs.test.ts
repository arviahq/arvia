import { describe, expect, it } from "vitest";
import { compile } from "../src/index.js";

describe("token refs inside functions", () => {
  it("resolves refs inside calc via raw substitution", () => {
    const { css, diagnostics } = compile(
      `token space { 2 = 8px }
style X { width: calc(space.2 * 2) }`,
      { filename: "c.arv" },
    );
    expect(diagnostics.filter((d) => d.severity === "error")).toEqual([]);
    expect(css).toContain("calc(8px * 2)");
  });
});
