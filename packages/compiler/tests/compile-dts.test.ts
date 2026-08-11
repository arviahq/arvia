import { describe, expect, it } from "vitest";
import { compile, compileDts } from "../src/index.js";

const SRC = `component Button {
  base { display: inline-flex }
  variant size: sm {
    sm { padding: 4px }
    md { padding: 8px }
  }
  variant tone {
    primary { color: red }
    danger { color: blue }
  }
}`;

describe("compileDts", () => {
  it("matches full compilation declarations", () => {
    const full = compile(SRC, { filename: "b.arv" });
    const fast = compileDts(SRC, { filename: "b.arv" });
    expect(fast.dts).toBe(full.dts);
  });

  it("requires variants without a default", () => {
    const { dts } = compile(SRC, { filename: "b.arv" });
    expect(dts).toContain("tone:");
    expect(dts).toMatch(/tone\??:/);
    expect(dts).toContain("size?");
  });

  it("returns anchors for components", () => {
    const { anchors } = compileDts(SRC, { filename: "b.arv" });
    expect(anchors.some((a) => a.name === "Button")).toBe(true);
  });
});
