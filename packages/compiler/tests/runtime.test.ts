import { describe, expect, it } from "vitest";
import { compile } from "../src/index.js";

async function load(js: string) {
  const url = `data:text/javascript;base64,${Buffer.from(js).toString("base64")}`;
  return import(url) as Promise<Record<string, unknown>>;
}

describe("generated JS behaves per spec", () => {
  it("applies defaults and variants", async () => {
    const { js, diagnostics } = compile(
      `component Button {
  base { display: flex }
  variant size: sm {
    sm { padding: 4px }
    lg { padding: 12px }
  }
}`,
      { filename: "b.arv" },
    );
    expect(diagnostics.filter((d) => d.severity === "error")).toEqual([]);
    const mod = await load(js!);
    const Button = mod.Button as (p?: { size?: string }) => { root: string };
    const def = Button();
    const lg = Button({ size: "lg" });
    expect(def.root).toBeTruthy();
    expect(lg.root.split(" ").length).toBeGreaterThanOrEqual(def.root.split(" ").length);
  });

  it("applies when compounds", async () => {
    const { js, diagnostics } = compile(
      `component Tag {
  base { display: inline-flex }
  variant size: sm { sm {} md {} }
  variant tone: info { info {} danger {} }
  when size == sm && tone == danger { font-weight: 700 }
}`,
      { filename: "t.arv" },
    );
    expect(diagnostics.filter((d) => d.severity === "error")).toEqual([]);
    const mod = await load(js!);
    const Tag = mod.Tag as (p?: { size?: string; tone?: string }) => { root: string };
    const hit = Tag({ size: "sm", tone: "danger" });
    const miss = Tag({ size: "md", tone: "danger" });
    expect(hit.root.split(" ").length).toBeGreaterThan(miss.root.split(" ").length);
  });
});
