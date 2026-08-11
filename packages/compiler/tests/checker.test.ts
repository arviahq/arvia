import { describe, expect, it } from "vitest";
import { compile } from "../src/index.js";

describe("checker v2", () => {
  it("ARV240: unknown token ref", () => {
    const { diagnostics } = compile(
      `token color { primary = #fff }
style X { color: color.primry }`,
      { filename: "t.arv" },
    );
    expect(diagnostics.some((d) => d.code === "ARV240")).toBe(true);
  });

  it("ARV210: unknown contract", () => {
    const { diagnostics } = compile(
      `theme light implements Missing { text = #111 }`,
      { filename: "t.arv" },
    );
    expect(diagnostics.some((d) => d.code === "ARV210")).toBe(true);
  });

  it("ARV213: missing contract slot", () => {
    const { diagnostics } = compile(
      `contract Mode { text = <color>; background = <color> }
theme light implements Mode { text = #111 }`,
      { filename: "t.arv" },
    );
    expect(diagnostics.some((d) => d.code === "ARV213")).toBe(true);
  });

  it("ARV220: unknown compose target", () => {
    const { diagnostics } = compile(`style X composes Missing { color: red }`, {
      filename: "t.arv",
    });
    expect(diagnostics.some((d) => d.code === "ARV220")).toBe(true);
  });

  it("ARV250: descendant selectors rejected in style", () => {
    const { diagnostics } = compile(
      `style X {
  & .child { color: red }
}`,
      { filename: "t.arv" },
    );
    expect(diagnostics.some((d) => d.code === "ARV250")).toBe(true);
  });

  it("ARV263: contradictory when", () => {
    const { diagnostics } = compile(
      `component Tag {
  variant size: sm { sm {} md {} }
  when size == sm && size == md { color: red }
}`,
      { filename: "t.arv" },
    );
    expect(diagnostics.some((d) => d.code === "ARV263")).toBe(true);
  });

  it("ARV125: tokens name clash", () => {
    const { diagnostics } = compile(
      `token color { a = red }
component tokens {}`,
      { filename: "t.arv" },
    );
    expect(diagnostics.some((d) => d.code === "ARV125")).toBe(true);
  });

  it("merges env from prior compile", () => {
    const theme = compile(`token color { primary = #635bff }`, { filename: "theme.arv" });
    const { diagnostics, css } = compile(`style X { color: color.primary }`, {
      filename: "x.arv",
      env: theme.env,
    });
    expect(diagnostics.filter((d) => d.severity === "error")).toEqual([]);
    expect(css).toContain("#635bff");
  });
});
