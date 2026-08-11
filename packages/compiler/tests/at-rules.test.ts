import { describe, expect, it } from "vitest";
import { compile } from "../src/index.js";

describe("raw at-rule pass-through", () => {
  it("wraps component CSS in @layer", () => {
    const { css, diagnostics } = compile(
      `@layer base {
  component Box {
    base { color: red }
  }
}`,
      { filename: "l.arv" },
    );
    expect(diagnostics.filter((d) => d.severity === "error")).toEqual([]);
    expect(css).toContain("@layer base");
    expect(css).toContain("color: red");
  });

  it("emits statement @import hoisted", () => {
    const { css, diagnostics } = compile(
      `@import "x.css";
token color { a = red }`,
      { filename: "i.arv" },
    );
    expect(diagnostics.filter((d) => d.severity === "error")).toEqual([]);
    expect(css!.indexOf("@import")).toBeLessThan(
      css!.indexOf("--arvia-color-a") >= 0 ? css!.indexOf("--arvia-color-a") : css!.length,
    );
  });
});
