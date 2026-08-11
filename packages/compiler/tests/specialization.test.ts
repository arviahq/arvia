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
    expect(js).toContain("Object.freeze");
    expect(js).toMatch(/export function Badge\(\)\{return Object\.freeze/);
    expect(js).not.toContain("Badge_base");
    expect(js).not.toContain("Badge_variants");
    // Body budget excluding the generated header comment.
    const body = js!
      .split("\n")
      .filter((l) => !l.startsWith("//"))
      .join("\n")
      .trim();
    expect(body.length).toBeLessThanOrEqual(90);
  });

  it("rung 1: variants without compounds import v from runtime", async () => {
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
    expect(js).toContain('import { v } from "@arviahq/runtime/recipe"');
    expect(js).not.toContain("import { h");
    expect(js).not.toContain("_compounds");
    const mod = await loadGenerated(js!);
    const Button = mod.Button as (p?: { size?: string }) => { root: string };
    expect(Button().root).toBeTruthy();
    expect(Button({ size: "lg" }).root).not.toBe(Button().root);
    expect(Button({ size: "lg" }).root).toContain("lg");
  });

  it("rung 2: compounds import h from runtime", async () => {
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
    expect(js).toContain('import { h } from "@arviahq/runtime/recipe"');
    expect(js).toContain("Tag_compounds");
    const mod = await loadGenerated(js!);
    const Tag = mod.Tag as (p?: { size?: string; tone?: string }) => { root: string };
    const hit = Tag({ size: "sm", tone: "danger" });
    const miss = Tag({ size: "md", tone: "danger" });
    expect(hit.root.split(" ").length).toBeGreaterThan(miss.root.split(" ").length);
  });
});
