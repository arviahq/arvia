import { mkdtempSync, mkdirSync, writeFileSync, symlinkSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { compile } from "../src/index.js";

const compilerRoot = fileURLToPath(new URL("..", import.meta.url));

async function loadGenerated(js: string): Promise<Record<string, unknown>> {
  const dir = mkdtempSync(join(tmpdir(), "arvia-spec-"));
  const file = join(dir, "gen.mjs");
  writeFileSync(file, js);
  const nm = join(dir, "node_modules", "@arviahq");
  mkdirSync(nm, { recursive: true });
  const runtimePkg = join(compilerRoot, "node_modules", "@arviahq", "runtime");
  const fallback = join(compilerRoot, "..", "runtime");
  const target = existsSync(runtimePkg) ? runtimePkg : fallback;
  try {
    symlinkSync(target, join(nm, "runtime"), "dir");
  } catch {
    // ignore
  }
  return import(`${pathToFileURL(file).href}?t=${Date.now()}`) as Promise<Record<string, unknown>>;
}

describe("JS specialization ladder", () => {
  it("rung 0: zero-variant components emit a frozen static return (no runtime import)", () => {
    const { js, diagnostics } = compile(`component Badge { base { display: inline-flex } }`, {
      filename: "badge.arv",
    });
    expect(diagnostics.filter((d) => d.severity === "error")).toEqual([]);
    expect(js).not.toContain("@arviahq/runtime");
    expect(js).toContain("/*#__PURE__*/Object.freeze");
    expect(js).toMatch(/export function Badge\(\)\{return/);
    expect(js).not.toContain("Badge_base");
    expect(js).not.toContain("Badge_variants");
    const body = js!
      .split("\n")
      .filter((l) => !l.startsWith("//"))
      .join("\n")
      .trim();
    expect(body.length).toBeLessThanOrEqual(120);
  });

  it("rung 1: small variant sets emit a precomputed combo table (no runtime import)", async () => {
    const { js, diagnostics } = compile(
      `component Button {
  base { display: flex }
  variant size: sm {
    sm { padding: 4px }
    lg { padding: 12px }
  }
}`,
      { filename: "button.arv" },
    );
    expect(diagnostics.filter((d) => d.severity === "error")).toEqual([]);
    expect(js).not.toContain("@arviahq/runtime");
    expect(js).toContain("Button_T");
    expect(js).toContain("Button_axes");
    expect(js).not.toContain("_compounds");
    const mod = await loadGenerated(js!);
    const Button = mod.Button as (p?: { size?: string }) => { root: string };
    expect(Button().root).toBeTruthy();
    expect(Button({ size: "lg" }).root).not.toBe(Button().root);
    expect(Button({ size: "lg" }).root).toContain("lg");
  });

  it("rung 1b: compounds bake into the combo table when under the limit", async () => {
    const { js, diagnostics } = compile(
      `component Tag {
  base { display: inline-flex }
  variant size: sm { sm {} md {} }
  variant tone: info { info {} danger {} }
  when size == sm && tone == danger { font-weight: 700 }
}`,
      { filename: "tag.arv" },
    );
    expect(diagnostics.filter((d) => d.severity === "error")).toEqual([]);
    expect(js).not.toContain("@arviahq/runtime");
    expect(js).toContain("Tag_T");
    expect(js).not.toContain("Tag_compounds");
    const mod = await loadGenerated(js!);
    const Tag = mod.Tag as (p?: { size?: string; tone?: string }) => { root: string };
    const hit = Tag({ size: "sm", tone: "danger" });
    const miss = Tag({ size: "md", tone: "danger" });
    expect(hit.root.split(" ").length).toBeGreaterThan(miss.root.split(" ").length);
  });

  it("rung 2: large variant cartesian products keep the runtime recipe", () => {
    // 5 axes × 3 values = 243 > 64 → per-axis / full recipe path.
    const arms = ["a", "b", "c"].map((v) => `${v} {}`).join("\n    ");
    const axes = ["v0", "v1", "v2", "v3", "v4"]
      .map((name) => `  variant ${name}: a {\n    ${arms}\n  }`)
      .join("\n");
    const { js, diagnostics } = compile(`component Huge {\n  base { display: block }\n${axes}\n}`, {
      filename: "huge.arv",
    });
    expect(diagnostics.filter((d) => d.severity === "error")).toEqual([]);
    expect(js).toContain('import { v } from "@arviahq/runtime/recipe"');
    expect(js).not.toContain("Huge_T");
  });

  it("minify mode compresses combo-table keys to indices", async () => {
    const { js, diagnostics } = compile(
      `component Button {
  base { display: flex }
  variant size: sm { sm { padding: 4px } lg { padding: 12px } }
}`,
      { filename: "button.arv", minify: true },
    );
    expect(diagnostics.filter((d) => d.severity === "error")).toEqual([]);
    expect(js).toContain("Button_idx");
    expect(js).toContain('"0"');
    expect(js).not.toMatch(/Button_T =[^{]*"sm\|/);
    const mod = await loadGenerated(js!);
    const Button = mod.Button as (p?: { size?: string }) => { root: string };
    expect(Button({ size: "lg" }).root).not.toBe(Button({ size: "sm" }).root);
    expect(Button().root).toBe(Button({ size: "sm" }).root);
  });

  it("compose-only styles omit JS exports (CSS still emitted)", () => {
    const { js, dts, css, diagnostics } = compile(
      `style FocusRing { outline: 2px solid blue }
component Button {
  base composes FocusRing { display: flex }
}`,
      { filename: "b.arv" },
    );
    expect(diagnostics.filter((d) => d.severity === "error")).toEqual([]);
    expect(js).toContain("function Button");
    expect(js).not.toContain("export const FocusRing");
    expect(dts).not.toContain("FocusRing");
    expect(css).toContain("outline");
  });
});
