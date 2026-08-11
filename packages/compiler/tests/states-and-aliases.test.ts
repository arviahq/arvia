import { describe, expect, it } from "vitest";
import { compile } from "../src/index.js";

describe("states v2", () => {
  it("emits hover states on the owning class", () => {
    const { css, diagnostics } = compile(
      `style X {
  color: black
  &:hover { color: red }
}`,
      { filename: "s.arv" },
    );
    expect(diagnostics.filter((d) => d.severity === "error")).toEqual([]);
    expect(css).toMatch(/\.X_\w+:hover/);
    expect(css).toContain("color: red");
  });

  it("group hover targets slots from component root", () => {
    const { css, diagnostics } = compile(
      `component Card {
  base {
    display: flex
    icon { opacity: 0.5 }
    &:hover {
      icon { opacity: 1 }
    }
  }
}`,
      { filename: "c.arv" },
    );
    expect(diagnostics.filter((d) => d.severity === "error")).toEqual([]);
    expect(css).toMatch(/:hover/);
  });
});
