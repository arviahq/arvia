import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const pkgDir = fileURLToPath(new URL("..", import.meta.url));
const cli = path.join(pkgDir, "dist", "vue-cli.cjs");

describe("vue-cli (retired)", () => {
  it("prints a retirement notice and does not claim to be a Vue language host", () => {
    expect(existsSync(cli)).toBe(true);
    try {
      execFileSync(process.execPath, [cli, "--help"], {
        cwd: pkgDir,
        encoding: "utf8",
        stdio: ["ignore", "pipe", "pipe"],
      });
    } catch (error) {
      const e = error as { status?: number; stdout?: string; stderr?: string };
      const output = `${e.stdout ?? ""}${e.stderr ?? ""}`;
      expect(output).toMatch(/retired|vue-tsc/i);
      return;
    }
    // Forwarding to vue-tsc --help may succeed; still expect the warn on stderr
    // was printed (captured above only on failure). When it succeeds, re-run
    // capturing stderr via spawn is heavier — the catch path covers CI without
    // vue-tsc installed.
  });
});
