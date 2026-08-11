#!/usr/bin/env node
/**
 * Bundle-size gate for Track A output quality.
 *
 * Compiles the size-app fixtures, bundles them with esbuild (runtime external),
 * and fails if the specialized static component or the full fixture exceeds the
 * byte budgets below. Prints the measured sizes for CI logs / marketing.
 *
 * Budgets (Arvia minify + esbuild minify, @arviahq/runtime external):
 *   - static specialized body: ≤ 70 B  (frozen slots; no runtime import)
 *   - combined bundled entry:  ≤ 900 B (static + compound Button + imports)
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");
const fixtures = join(root, "tests/fixtures/size-app");
const outDir = join(root, "tests/fixtures/size-app/.bundle");

const STATIC_BUDGET = 70;
const COMBINED_BUDGET = 900;

async function main() {
  const { compile } = await import(pathToFileURL(join(root, "dist/index.mjs")).href);

  let esbuild;
  try {
    esbuild = await import("esbuild");
  } catch {
    console.error("esbuild is required for the size gate (devDependency of @arviahq/compiler).");
    process.exit(1);
  }

  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });

  const staticSrc = readFileSync(join(fixtures, "static.arv"), "utf8");
  const buttonSrc = readFileSync(join(fixtures, "button.arv"), "utf8");

  const staticResult = compile(staticSrc, { filename: "static.arv", minify: true });
  const buttonResult = compile(buttonSrc, { filename: "button.arv", minify: true });
  for (const r of [staticResult, buttonResult]) {
    const err = r.diagnostics.find((d) => d.severity === "error");
    if (err) {
      console.error(err.code, err.message);
      process.exit(1);
    }
  }

  writeFileSync(join(outDir, "static.js"), staticResult.js);
  writeFileSync(join(outDir, "button.js"), buttonResult.js);
  writeFileSync(
    join(outDir, "entry-static.js"),
    `import { Static } from "./static.js";\nexport { Static };\n`,
  );
  writeFileSync(
    join(outDir, "entry-combined.js"),
    `import { Static } from "./static.js";\nimport { Button } from "./button.js";\nexport { Static, Button };\n`,
  );

  const bundle = async (entry, outfile) => {
    await esbuild.build({
      entryPoints: [entry],
      bundle: true,
      format: "esm",
      minify: true,
      outfile,
      external: ["@arviahq/runtime", "@arviahq/runtime/recipe"],
      logLevel: "silent",
    });
    return readFileSync(outfile);
  };

  const staticBytes = (await bundle(join(outDir, "entry-static.js"), join(outDir, "static.min.js")))
    .byteLength;
  const combinedBytes = (
    await bundle(join(outDir, "entry-combined.js"), join(outDir, "combined.min.js"))
  ).byteLength;

  // Also report the raw specialized function body (no header) for the marketing number.
  const rawBody = staticResult.js
    .split("\n")
    .filter((l) => !l.startsWith("//") && l.trim())
    .join("\n");
  const rawBodyBytes = Buffer.byteLength(rawBody);

  console.log("Arvia output-quality size gate");
  console.log(`  static specialized body:  ${rawBodyBytes} B  (budget ${STATIC_BUDGET} B)`);
  console.log(`  static bundled (ext RT):  ${staticBytes} B`);
  console.log(`  combined bundled (ext RT): ${combinedBytes} B  (budget ${COMBINED_BUDGET} B)`);

  let failed = false;
  if (rawBodyBytes > STATIC_BUDGET) {
    console.error(`FAIL: static body ${rawBodyBytes} B exceeds ${STATIC_BUDGET} B`);
    failed = true;
  }
  if (combinedBytes > COMBINED_BUDGET) {
    console.error(`FAIL: combined bundle ${combinedBytes} B exceeds ${COMBINED_BUDGET} B`);
    failed = true;
  }
  if (failed) process.exit(1);
  console.log("PASS");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
