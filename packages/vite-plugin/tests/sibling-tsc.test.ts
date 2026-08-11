import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { compile, finalizeDtsContent, arbitraryDtsPathFor } from "@arviahq/compiler";
import { afterEach, describe, expect, it } from "vitest";

/**
 * End-to-end: sibling `*.d.arv.ts` + `allowArbitraryExtensions` lets plain
 * `tsc` typecheck `.arv` imports — including under `nodenext`.
 */

const tscPath = createRequire(import.meta.url).resolve("typescript/lib/tsc.js");

const STACK = `component Stack {
  base { display: flex }
  variant gap {
    sm { gap: 4px }
    lg { gap: 8px }
  }
}
`;

const CONSUMER = `import { Stack } from "./components/stack.arv";
export const cls: string = Stack({ gap: "sm" }).root;
`;

const cleanups: (() => void)[] = [];
afterEach(() => {
  while (cleanups.length > 0) cleanups.pop()!();
});

function scaffold(tsconfig: {
  compilerOptions: Record<string, unknown>;
  include: string[];
}): string {
  const root = mkdtempSync(path.join(os.tmpdir(), "arvia-tsc-"));
  cleanups.push(() => rmSync(root, { recursive: true, force: true }));

  const arvPath = path.join(root, "src/components/stack.arv");
  mkdirSync(path.dirname(arvPath), { recursive: true });
  writeFileSync(arvPath, STACK);
  writeFileSync(path.join(root, "src/consumer.ts"), CONSUMER);

  const result = compile(STACK, { filename: arvPath, root });
  const dtsPath = arbitraryDtsPathFor(arvPath);
  writeFileSync(dtsPath, finalizeDtsContent(arvPath, result.dts!));

  writeFileSync(path.join(root, "package.json"), JSON.stringify({ type: "module" }));
  writeFileSync(path.join(root, "tsconfig.json"), JSON.stringify(tsconfig));
  return root;
}

function runTsc(root: string): { code: number; output: string } {
  try {
    const output = execFileSync(process.execPath, [tscPath, "-p", "tsconfig.json"], {
      cwd: root,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
    return { code: 0, output };
  } catch (error) {
    const e = error as { status?: number; stdout?: string; stderr?: string };
    return { code: e.status ?? 1, output: `${e.stdout ?? ""}${e.stderr ?? ""}` };
  }
}

const base = {
  strict: true,
  noEmit: true,
  skipLibCheck: true,
  lib: ["ES2023"],
  allowArbitraryExtensions: true,
};

describe("sibling *.d.arv.ts resolves under plain tsc", () => {
  it.each([
    ["bundler", { module: "ESNext", moduleResolution: "bundler" }],
    ["nodenext", { module: "NodeNext", moduleResolution: "NodeNext" }],
  ])("typechecks a .arv import (%s)", (_name, resolution) => {
    const root = scaffold({
      compilerOptions: { ...base, ...resolution },
      include: ["src"],
    });
    const { code, output } = runTsc(root);
    expect(output).toBe("");
    expect(code).toBe(0);
  });

  it("fails to resolve without allowArbitraryExtensions (control)", () => {
    const root = scaffold({
      compilerOptions: {
        ...base,
        allowArbitraryExtensions: false,
        module: "ESNext",
        moduleResolution: "bundler",
      },
      include: ["src"],
    });
    const { code, output } = runTsc(root);
    expect(code).not.toBe(0);
    expect(output).toContain("stack.arv");
  });
});
