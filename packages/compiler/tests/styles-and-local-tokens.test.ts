import { describe, expect, it } from "vitest";
import { compile } from "../src/index.js";

describe("styles and local tokens v2", () => {
  it("emits a hashed class and exported const", () => {
    const { js, dts, css, diagnostics } = compile(
      `style truncate {
  overflow: hidden
  text-overflow: ellipsis
}`,
      { filename: "u.arv" },
    );
    expect(diagnostics.filter((d) => d.severity === "error")).toEqual([]);
    expect(js).toMatch(/export const truncate = "/);
    expect(dts).toContain("export declare const truncate: string");
    expect(css).toContain("overflow: hidden");
  });

  it("locals shadow theme tokens", () => {
    const { css, diagnostics } = compile(
      `token space { 2 = 8px }
component Chip {
  tokens {
    space { pad = 6px }
  }
  base { padding: space.pad space.2 }
}`,
      { filename: "c.arv" },
    );
    expect(diagnostics.filter((d) => d.severity === "error")).toEqual([]);
    expect(css).toContain("padding: 6px 8px");
  });

  it("style composes another style", () => {
    const { css, diagnostics } = compile(
      `style Focus {
  outline: 2px solid red
}
style Panel composes Focus {
  padding: 8px
}`,
      { filename: "s.arv" },
    );
    expect(diagnostics.filter((d) => d.severity === "error")).toEqual([]);
    expect(css).toContain("outline: 2px solid red");
    expect(css).toContain("padding: 8px");
  });
});
