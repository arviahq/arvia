#!/usr/bin/env node
/**
 * Bundle-size + recipe microbench gate for output quality.
 *
 * Reports per fixture:
 *   - raw specialized body bytes
 *   - minified bundle bytes
 *   - min+gzip bytes
 *   - recipe-call ns/op (combo-table Button, tight loop)
 */
import { gzipSync } from "node:zlib";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { performance } from "node:perf_hooks";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");
const fixtures = join(root, "tests/fixtures/size-app");
const outDir = join(root, "tests/fixtures/size-app/.bundle");

const STATIC_BUDGET = 90;
const COMBINED_MIN_BUDGET = 1200;
const COMBINED_GZIP_BUDGET = 600;
/** Soft ceiling — combo tables should stay in the low hundreds of ns/op. */
const RECIPE_NS_BUDGET = 2000;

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

  const staticMin = await bundle(join(outDir, "entry-static.js"), join(outDir, "static.min.js"));
  const combinedMin = await bundle(
    join(outDir, "entry-combined.js"),
    join(outDir, "combined.min.js"),
  );
  const combinedGzip = gzipSync(combinedMin, { level: 9 });

  const rawBody = staticResult.js
    .split("\n")
    .filter((l) => !l.startsWith("//") && l.trim())
    .join("\n");
  const rawBodyBytes = Buffer.byteLength(rawBody);
  const buttonRawBytes = Buffer.byteLength(buttonResult.js);

  // Microbench: load the minified combined bundle and call Button in a tight loop.
  // Combo-table path should not import @arviahq/runtime.
  const benchMod = await import(
    `${pathToFileURL(join(outDir, "combined.min.js")).href}?t=${Date.now()}`
  );
  const Button = benchMod.Button;
  const props = { size: "md", tone: "accent" };
  // Warmup
  for (let i = 0; i < 10_000; i++) Button(props);
  const iters = 200_000;
  const t0 = performance.now();
  for (let i = 0; i < iters; i++) Button(props);
  const t1 = performance.now();
  const nsPerOp = ((t1 - t0) * 1e6) / iters;

  console.log("Arvia output-quality size gate");
  console.log(`  static specialized body:   ${rawBodyBytes} B  (budget ${STATIC_BUDGET} B)`);
  console.log(`  static bundled min:        ${staticMin.byteLength} B`);
  console.log(`  button raw emit:           ${buttonRawBytes} B`);
  console.log(
    `  combined min:              ${combinedMin.byteLength} B  (budget ${COMBINED_MIN_BUDGET} B)`,
  );
  console.log(
    `  combined min+gzip:         ${combinedGzip.byteLength} B  (budget ${COMBINED_GZIP_BUDGET} B)`,
  );
  console.log(
    `  Button() ns/op:            ${nsPerOp.toFixed(1)} ns  (budget ${RECIPE_NS_BUDGET} ns)`,
  );

  let failed = false;
  if (rawBodyBytes > STATIC_BUDGET) {
    console.error(`FAIL: static body ${rawBodyBytes} B exceeds ${STATIC_BUDGET} B`);
    failed = true;
  }
  if (combinedMin.byteLength > COMBINED_MIN_BUDGET) {
    console.error(
      `FAIL: combined min ${combinedMin.byteLength} B exceeds ${COMBINED_MIN_BUDGET} B`,
    );
    failed = true;
  }
  if (combinedGzip.byteLength > COMBINED_GZIP_BUDGET) {
    console.error(
      `FAIL: combined gzip ${combinedGzip.byteLength} B exceeds ${COMBINED_GZIP_BUDGET} B`,
    );
    failed = true;
  }
  if (nsPerOp > RECIPE_NS_BUDGET) {
    console.error(`FAIL: Button ns/op ${nsPerOp.toFixed(1)} exceeds ${RECIPE_NS_BUDGET}`);
    failed = true;
  }
  if (failed) process.exit(1);
  console.log("PASS");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
