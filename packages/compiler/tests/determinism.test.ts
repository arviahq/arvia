import { describe, expect, it } from "vitest";
import { compile } from "../src/index.js";

describe("determinism", () => {
  it("keeps js byte-identical across pure style edits", () => {
    const a = compile(
      `component Box { base { padding: 4px } }`,
      { filename: "b.arv" },
    );
    const b = compile(
      `component Box { base { padding: 8px } }`,
      { filename: "b.arv" },
    );
    expect(a.js).toBe(b.js);
    expect(a.dts).toBe(b.dts);
    expect(a.css).not.toBe(b.css);
  });

  it("minify emits short class names", () => {
    const { css, js, diagnostics } = compile(
      `component Box { base { color: red } }`,
      { filename: "b.arv", minify: true },
    );
    expect(diagnostics.filter((d) => d.severity === "error")).toEqual([]);
    expect(css).not.toContain("Box_root_");
    expect(js).toBeTruthy();
  });
});
