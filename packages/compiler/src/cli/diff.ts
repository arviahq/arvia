#!/usr/bin/env node
/**
 * Minimal `arvia diff` CLI (spike).
 *
 *   arvia-diff before.arv after.arv
 *   arvia-diff --markdown before.arv after.arv
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { diffArvia } from "../diff/index.js";

function usage(): never {
  console.error(`Usage: arvia-diff [--markdown] <before.arv> <after.arv>`);
  process.exit(2);
}

function main(argv: string[]): void {
  const args = argv.slice(2);
  let markdown = false;
  const files: string[] = [];
  for (const a of args) {
    if (a === "--markdown" || a === "-m") markdown = true;
    else if (a === "--help" || a === "-h") usage();
    else if (a.startsWith("-")) {
      console.error(`Unknown flag: ${a}`);
      usage();
    } else files.push(a);
  }
  if (files.length !== 2) usage();

  const [beforePath, afterPath] = files.map((f) => resolve(f));
  const beforeSource = readFileSync(beforePath!, "utf8");
  const afterSource = readFileSync(afterPath!, "utf8");
  const result = diffArvia(beforeSource, afterSource, {
    beforeFile: beforePath,
    afterFile: afterPath,
  });

  if (result.diagnostics.some((d) => d.severity === "error")) {
    for (const d of result.diagnostics) {
      if (d.severity === "error") {
        console.error(`${d.file}:${d.line}:${d.col} ${d.code} ${d.message}`);
      }
    }
  }

  console.log(markdown ? result.markdown : result.text);
  process.exit(result.changes.length > 0 ? 1 : 0);
}

main(process.argv);
