import { describe, expect, it } from "vitest";
import { compile } from "../src/index.js";

describe("@media / @container preludes inline token refs", () => {
  it("inlines a breakpoint ref to its literal value", () => {
    const { css, diagnostics } = compile(
      `token breakpoint { md = 768px }
component Box {
  base {
    @media (min-width: breakpoint.md) { padding: 16px }
  }
}`,
      { filename: "r.arv" },
    );
    expect(diagnostics.filter((d) => d.severity === "error")).toEqual([]);
    expect(css).toContain("@media (min-width: 768px)");
    expect(css).toContain("padding: 16px");
  });

  it("inlines a container-size ref", () => {
    const { css, diagnostics } = compile(
      `token container-size { wide = 400px }
component Card {
  base {
    @container (min-width: container-size.wide) { gap: 8px }
  }
}`,
      { filename: "c.arv" },
    );
    expect(diagnostics.filter((d) => d.severity === "error")).toEqual([]);
    expect(css).toContain("@container (min-width: 400px)");
  });
});
