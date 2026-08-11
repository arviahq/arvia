import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { formatArv } from "../src/format/format.js";
import { compile } from "../src/index.js";

const fixturesDir = fileURLToPath(new URL("./fixtures", import.meta.url));

describe("formatArv", () => {
  it("returns source unchanged when parse fails", () => {
    const bad = "component {";
    expect(formatArv(bad)).toBe(bad);
  });

  it("is idempotent on fixtures", () => {
    for (const file of readdirSync(fixturesDir).filter((f) => f.endsWith(".arv"))) {
      const source = readFileSync(join(fixturesDir, file), "utf8");
      const once = formatArv(source);
      const twice = formatArv(once);
      expect(twice).toBe(once);
      const result = compile(once, { filename: file });
      expect(result.diagnostics.filter((d) => d.severity === "error")).toEqual([]);
    }
  });
});
