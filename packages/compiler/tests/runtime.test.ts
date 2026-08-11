import { mkdtempSync, mkdirSync, writeFileSync, symlinkSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { compile } from "../src/index.js";

const compilerRoot = fileURLToPath(new URL("..", import.meta.url));

async function load(js: string) {
  const dir = mkdtempSync(join(tmpdir(), "arvia-rt-"));
  const file = join(dir, "gen.mjs");
  writeFileSync(file, js);

  // Link @arviahq/runtime so `import … from "@arviahq/runtime/recipe"` resolves.
  const nm = join(dir, "node_modules", "@arviahq");
  mkdirSync(nm, { recursive: true });
  const runtimePkg = join(compilerRoot, "node_modules", "@arviahq", "runtime");
  const fallback = join(compilerRoot, "..", "runtime");
  const target = existsSync(runtimePkg) ? runtimePkg : fallback;
  try {
    symlinkSync(target, join(nm, "runtime"), "dir");
  } catch {
    // Already linked or unsupported — rely on workspace resolution.
  }

  return import(`${pathToFileURL(file).href}?t=${Date.now()}`) as Promise<Record<string, unknown>>;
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

  it("static components need no props", async () => {
    const { js, diagnostics } = compile(`component Icon { base { display: block } }`, {
      filename: "i.arv",
    });
    expect(diagnostics.filter((d) => d.severity === "error")).toEqual([]);
    const mod = await load(js!);
    const Icon = mod.Icon as () => { root: string };
    expect(Icon().root).toBeTruthy();
  });
});
