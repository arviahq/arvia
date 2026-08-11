#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { glob } from "tinyglobby";
import {
  compileWithImports,
  renderDiagnostic,
  arbitraryDtsPathFor,
  finalizeDtsContent,
  type FileCss,
} from "@arviahq/compiler";
import { dtsMatchesDisk, sweepSiblingDts, writeDtsNow } from "@arviahq/compiler/dts-writer";
import { writeCssOutput } from "./css-writer.js";

const USAGE = `Usage:
  arvia gen [dir] [options]
  arvia migrate [dir]

arvia gen — compile every .arv under [dir] (default: .) and write sibling
*.d.arv.ts declarations (button.arv → button.d.arv.ts) so TypeScript can
typecheck with "allowArbitraryExtensions": true — no Vite required.

  --check   Exit non-zero if any declaration is missing or would change (CI).
  --watch   Re-run when .arv files change.

Pass --theme to name the shared theme file for tooling; token resolution still
requires explicit \`import { color } from "./theme.arv"\` in each file.

With --css, also writes the structured CSS output (global.css + components/*.css
+ manifest.json) into --css-dir (default .arvia/css); --layers wraps it in
cascade layers.

With --storybook, generates Storybook CSF stories into --out (default: stories/generated/).
With --docs, generates design token documentation (default: docs/tokens/).

arvia migrate — remove .arvia/types and legacy *.arv.d.ts, add
allowArbitraryExtensions to tsconfig, then print next steps (run arvia gen).`;

function migrateProject(cwd: string): number {
  console.log(`arvia migrate — sibling *.d.arv.ts cutover (${cwd})\n`);

  const typesDir = path.join(cwd, ".arvia", "types");
  if (fs.existsSync(typesDir)) {
    fs.rmSync(typesDir, { recursive: true, force: true });
    console.log("removed .arvia/types/");
  } else {
    console.log("no .arvia/types/ to remove");
  }

  const legacySiblings: string[] = [];
  const walk = (dir: string) => {
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (entry.name === "node_modules" || entry.name === "dist" || entry.name === ".git") continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile() && entry.name.endsWith(".arv.d.ts")) legacySiblings.push(full);
    }
  };
  walk(cwd);
  for (const full of legacySiblings) {
    fs.rmSync(full, { force: true });
    console.log(`removed ${path.relative(cwd, full)}`);
  }

  const tsconfigPath = path.join(cwd, "tsconfig.json");
  if (fs.existsSync(tsconfigPath)) {
    const raw = fs.readFileSync(tsconfigPath, "utf8");
    let next = raw;
    // Drop rootDirs lines that mention .arvia/types (common Phase-1 central setup).
    next = next.replace(/,?\s*"rootDirs"\s*:\s*\[[^\]]*\]/g, "");
    if (!/"allowArbitraryExtensions"\s*:\s*true/.test(next)) {
      next = next.replace(
        /("compilerOptions"\s*:\s*\{)/,
        `$1\n    "allowArbitraryExtensions": true,`,
      );
    }
    // Clean trailing commas before } that JSON5-ish editors tolerate but parse may not.
    if (next !== raw) {
      fs.writeFileSync(tsconfigPath, next);
      console.log("updated tsconfig.json (allowArbitraryExtensions; removed rootDirs if present)");
    } else {
      console.log("tsconfig.json already looks migrated");
    }
  } else {
    console.log("no tsconfig.json — add \"allowArbitraryExtensions\": true manually");
  }

  console.log(`
Also check:
  - Delete leftover *.arv.d.ts siblings if any remain
  - Replace arvia-tsc (Vue) scripts with vue-tsc
  - Run: arvia gen ${path.relative(process.cwd(), cwd) || "."}

Language construct renames (older Loom/v1 → current) are documented at arvia.dev/docs/from-arvia-0.
`);
  return 0;
}

async function main(): Promise<number> {
  const args = process.argv.slice(2);
  const command = args.shift();
  if (command === "migrate") {
    const cwd = path.resolve(args[0] ?? ".");
    return migrateProject(cwd);
  }

  if (command !== "gen") {
    console.error(USAGE);
    return command === "--help" || command === "-h" ? 0 : 1;
  }

  let dir = ".";
  let themeArg: string | undefined;
  let storybook = false;
  let docs = false;
  let outDir = "stories";
  let includeDirs: string[] | undefined;
  let docsFormat: "md" | "json" = "md";
  let check = false;
  let watch = false;
  let css = false;
  let cssDir = ".arvia/css";
  let layers = false;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--theme") {
      themeArg = args[++i];
      if (!themeArg) {
        console.error("error: --theme requires a path");
        return 1;
      }
    } else if (args[i] === "--dts-mode" || args[i] === "--dts-dir" || args[i] === "--src-root") {
      console.error(
        `error: ${args[i]} was removed — declarations are always sibling *.d.arv.ts. ` +
          `Add "allowArbitraryExtensions": true to tsconfig (see arvia gen --help).`,
      );
      return 1;
    } else if (args[i] === "--clean") {
      console.error(
        "error: --clean was removed — orphaned *.d.arv.ts files are swept automatically.",
      );
      return 1;
    } else if (args[i] === "--check") {
      check = true;
    } else if (args[i] === "--watch") {
      watch = true;
    } else if (args[i] === "--css") {
      css = true;
    } else if (args[i] === "--css-dir") {
      cssDir = args[++i] ?? "";
      css = true;
      if (!cssDir) {
        console.error("error: --css-dir requires a path");
        return 1;
      }
    } else if (args[i] === "--layers") {
      layers = true;
      css = true;
    } else if (args[i] === "--storybook") {
      storybook = true;
      outDir = "stories/generated";
    } else if (args[i] === "--docs") {
      docs = true;
    } else if (args[i] === "--include") {
      const raw = args[++i];
      if (!raw) {
        console.error("error: --include requires a comma-separated list");
        return 1;
      }
      includeDirs = raw
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    } else if (args[i] === "--format") {
      const fmt = args[++i];
      if (fmt !== "md" && fmt !== "json") {
        console.error("error: --format must be md or json");
        return 1;
      }
      docsFormat = fmt;
    } else if (args[i] === "--out") {
      outDir = args[++i] ?? "";
      if (!outDir) {
        console.error("error: --out requires a path");
        return 1;
      }
    } else {
      dir = args[i]!;
    }
  }

  if (docs) {
    const theme = themeArg ?? path.resolve(dir, "src/theme.arv");
    const { generateDocs } = await import("@arviahq/docs");
    const result = generateDocs({
      theme,
      outDir: outDir === "stories" ? "docs/tokens" : outDir,
      format: docsFormat,
    });
    for (const error of result.errors) console.error(error);
    for (const file of result.files) {
      console.log(`generated ${path.relative(process.cwd(), file)}`);
    }
    return result.errors.length > 0 ? 1 : 0;
  }

  if (storybook) {
    const { generateStorybook } = await import("@arviahq/storybook");
    const result = await generateStorybook({
      cwd: path.resolve(dir),
      outDir,
      theme: themeArg,
      includeDirs,
    });
    for (const error of result.errors) console.error(error);
    for (const file of result.files) {
      console.log(`generated ${path.relative(process.cwd(), file)}`);
    }
    return result.errors.length > 0 ? 1 : 0;
  }

  if (check && watch) {
    console.error("error: --check and --watch cannot be combined");
    return 1;
  }

  const runOnce = async (): Promise<number> => {
    const cwd = path.resolve(dir);
    const files = (
      await glob("**/*.arv", { cwd, absolute: true, ignore: ["**/node_modules/**"] })
    ).toSorted();
    if (files.length === 0) {
      console.error(`no .arv files found under ${cwd}`);
      return 1;
    }

    const themePath = themeArg
      ? path.resolve(themeArg)
      : files.find((f) => path.basename(f) === "theme.arv");

    let failed = false;
    let drifted = false;
    const written = new Set<string>();
    const cssParts: FileCss[] = [];

    const readFile = (absolutePath: string): string | null => {
      try {
        return fs.readFileSync(absolutePath, "utf8");
      } catch {
        return null;
      }
    };

    const generate = (file: string): void => {
      const result = compileWithImports(fs.readFileSync(file, "utf8"), {
        filename: file,
        sharedEnvFile: themePath === file,
        readFile,
      });
      for (const diagnostic of result.diagnostics) {
        console.error(renderDiagnostic(diagnostic));
        if (diagnostic.severity === "error") failed = true;
      }
      if (result.dts !== null) {
        const target = arbitraryDtsPathFor(file);
        const content = finalizeDtsContent(file, result.dts);
        written.add(path.resolve(target));
        if (check) {
          if (!dtsMatchesDisk(target, content)) {
            drifted = true;
            console.error(`out of date: ${path.relative(process.cwd(), target)}`);
          }
        } else {
          writeDtsNow(target, content);
          console.log(`generated ${path.relative(process.cwd(), target)}`);
        }
      }
      if (css && result.cssParts) cssParts.push({ parts: result.cssParts });
    };

    if (themePath) generate(themePath);
    for (const file of files) {
      if (file === themePath) continue;
      generate(file);
    }

    if (!check) sweepSiblingDts([cwd], written);

    if (css && !failed && !check) {
      const cssOutDir = path.resolve(process.cwd(), cssDir);
      const { manifest } = writeCssOutput(cssOutDir, cssParts, { layers });
      const rel = (p: string) => path.relative(process.cwd(), path.join(cssOutDir, p));
      console.log(`generated ${rel("global.css")}`);
      for (const componentPath of Object.values(manifest.components)) {
        console.log(`generated ${rel(componentPath)}`);
      }
      console.log(`generated ${rel("manifest.json")}`);
    }

    if (failed) return 1;
    if (check && drifted) return 1;
    return 0;
  };

  if (!watch) return runOnce();

  const cwd = path.resolve(dir);
  let code = await runOnce();
  console.log(`watching ${cwd} for .arv changes…`);

  await new Promise<void>((resolve) => {
    let running = false;
    let queued = false;
    const kick = async () => {
      if (running) {
        queued = true;
        return;
      }
      running = true;
      try {
        do {
          queued = false;
          code = await runOnce();
        } while (queued);
      } finally {
        running = false;
      }
    };
    const watcher = fs.watch(cwd, { recursive: true }, (_event, filename) => {
      if (!filename || !filename.endsWith(".arv") || filename.endsWith(".d.arv.ts")) return;
      void kick();
    });
    const stop = () => {
      watcher.close();
      resolve();
    };
    process.on("SIGINT", stop);
    process.on("SIGTERM", stop);
  });

  return code;
}

main().then(
  (code) => process.exit(code),
  (error) => {
    console.error(error);
    process.exit(1);
  },
);
