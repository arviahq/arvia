import { describe, expect, it } from "vitest";
import { analyze } from "../src/index.js";

describe("analyze", () => {
  it("returns checker diagnostics and env without codegen", () => {
    const result = analyze(
      `token color { primary = #fff }
style X { color: color.primary }`,
      { filename: "a.arv" },
    );
    expect(result.ast.items.length).toBeGreaterThan(0);
    expect(result.env.tokens.color?.primary).toBe("#fff");
    expect(result.diagnostics.filter((d) => d.severity === "error")).toEqual([]);
  });
});
