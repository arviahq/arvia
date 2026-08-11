#!/usr/bin/env node
/**
 * @deprecated Use plain `vue-tsc` with sibling `*.d.arv.ts` and
 * `allowArbitraryExtensions: true`. This entry forwards to `vue-tsc` when
 * available so existing scripts keep working during migration.
 */
const { spawnSync } = require("node:child_process");
const { createRequire } = require("node:module");

console.warn(
  "[arvia] Vue-aware arvia-tsc is retired. Prefer `vue-tsc --noEmit` with " +
    '"allowArbitraryExtensions": true and sibling *.d.arv.ts (see arvia.dev/docs/typecheck). ' +
    "Forwarding to vue-tsc…",
);

let vueTsc;
try {
  vueTsc = createRequire(__filename).resolve("vue-tsc/bin/vue-tsc.js");
} catch {
  try {
    vueTsc = createRequire(__filename).resolve("vue-tsc/cli.js");
  } catch {
    console.error(
      "[arvia] vue-tsc not found. Install it (`npm i -D vue-tsc`) and run `vue-tsc` directly.",
    );
    process.exit(1);
  }
}

const result = spawnSync(process.execPath, [vueTsc, ...process.argv.slice(2)], {
  stdio: "inherit",
});
process.exit(result.status ?? 1);
