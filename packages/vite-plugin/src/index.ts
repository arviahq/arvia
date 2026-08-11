import fs from "node:fs";
import path from "node:path";
import { glob } from "tinyglobby";
import { normalizePath, type Logger, type Plugin, type ViteDevServer } from "vite";
import {
  compileWithImports,
  renderDiagnostic,
  arbitraryDtsPathFor,
  finalizeDtsContent,
  type CompileResult,
  type CssOutputMode,
  type CssParts,
  type CssSourceMap,
  type Diagnostic,
  type FileCss,
  type ThemeEnv,
} from "@arviahq/compiler";
import {
  removeDts,
  scheduleDtsWrite,
  sweepSiblingDts,
  writeDtsNow,
} from "@arviahq/compiler/dts-writer";
import { planCssOutput, writeCssOutput } from "./css-writer.js";

/** CSS output configuration. See {@link CssConfig.output}. */
export interface CssConfig {
  /**
   * How CSS is partitioned across outputs.
   *
   * - `'component'` (default) — global/shared CSS and per-component CSS are
   *   tracked as separate buckets (enables library publishing, manual import
   *   control, per-component caching and manifest-driven SSR in later phases).
   * - `'single'` — one combined CSS string per file; simplest for static sites
   *   and older bundlers.
   * - `'chunk'` — reserved for a future grouping mode; not yet implemented.
   *
   * Note: the dev/app bundling path is identical for `'single'` and
   * `'component'` — Vite still bundles the per-file CSS into one asset. The
   * mode governs the structured disk emission (`global.css` +
   * `components/*.css` + `manifest.json`) produced at build time and by the
   * `arvia gen --css` CLI, which `'single'` skips.
   */
  output?: CssOutputMode;
  /**
   * Directory for the structured CSS output (component mode), relative to the
   * Vite root. Default: `.arvia/css`. A self-ignoring `.gitignore` is dropped
   * in so the generated tree is never committed.
   */
  dir?: string;
  /**
   * Wrap the structured output in cascade layers (`@layer arvia.tokens,
   * arvia.reset, arvia.base, arvia.components, arvia.utilities`) so import order
   * can never change the result. Off by default — enabling it alters cascade
   * resolution. Does not affect the bundled app CSS.
   */
  layers?: boolean;
  /**
   * How a compiled `.arv` module pulls in its CSS.
   *
   * - `'side-effect'` (default for apps) — the generated JS auto-imports its
   *   phantom CSS module, so styles load just by importing the component.
   * - `'manual'` / `'manifest'` — no auto-import; the consumer brings the CSS
   *   in itself (via the structured files, the manifest, or SSR collection).
   *   Required when publishing a library whose JS must not hard-depend on a
   *   bundler-specific CSS import.
   *
   * Defaults to `'manual'` when {@link CssConfig.libraryMode} is on, else
   * `'side-effect'`.
   */
  importStrategy?: "side-effect" | "manual" | "manifest";
  /**
   * Library/publishing mode. Flips the default import strategy to `'manual'`
   * so the emitted JS carries no automatic CSS side-effect import — consumers
   * import the published `global.css` / `components/*.css` (or use the manifest)
   * themselves. Pair with `arvia gen --css` to emit the publishable tree.
   */
  libraryMode?: boolean;
}

type ImportStrategy = "side-effect" | "manual" | "manifest";

export interface ArviaOptions {
  /**
   * Path (relative to the Vite root) of the shared theme file used for
   * `virtual:arvia/tokens` and theme-file HMR. Defaults to `src/theme.arv`
   * when that file exists. Token resolution in other `.arv` files requires
   * an explicit `import { color } from "./theme.arv"` — this option does not
   * seed an ambient env.
   */
  theme?: string;
  /** CSS output configuration. Defaults to `{ output: 'component' }`. */
  css?: CssConfig;
  /**
   * Emit sibling `*.d.arv.ts` next to each `.arv` so plain `tsc` can typecheck
   * imports when `allowArbitraryExtensions` is on. Default: `true`. Set
   * `false` to skip files and use `@arviahq/typescript-plugin` / `arvia-tsc`
   * instead.
   */
  dts?: boolean;
}

/** `false` opts out; anything else (including omitted) emits sibling declarations. */
function resolveDtsEnabled(dts: ArviaOptions["dts"]): boolean {
  if (dts === false) return false;
  if (dts === undefined || dts === true) return true;
  throw new Error(
    `[arvia] dts: expected boolean (default true → sibling *.d.arv.ts). ` +
      `Central mode and dts: "sibling" / { mode, dir, … } were removed — ` +
      `use dts: true (or omit) with "allowArbitraryExtensions": true in tsconfig, ` +
      `or dts: false for the TypeScript plugin.`,
  );
}

const ARV_RE = /\.arv$/;
const ARV_CSS_RE = /\.arv\.css$/;

/** Importable manifest of the structured CSS output, for SSR / preloading /
 *  tooling. Resolves to a module whose default export is a {@link CssManifest}. */
const VIRTUAL_MANIFEST_ID = "virtual:arvia/css-manifest";
const RESOLVED_MANIFEST_ID = `\0${VIRTUAL_MANIFEST_ID}`;

/** Shared theme token catalog. Re-exports the theme file's token bindings so
 *  app code can `import { tokens, color } from "virtual:arvia/tokens"` without
 *  depending on the theme file path. Per-group: `virtual:arvia/tokens/color`. */
const VIRTUAL_TOKENS_ID = "virtual:arvia/tokens";
const RESOLVED_TOKENS_ID = `\0${VIRTUAL_TOKENS_ID}`;
const VIRTUAL_TOKENS_GROUP_RE = /^virtual:arvia\/tokens\/(.+)$/;
const RESOLVED_TOKENS_GROUP_PREFIX = "\0virtual:arvia/tokens/";

/** Validates and defaults the CSS output mode. `'chunk'` is reserved. */
function resolveCssOutput(css: ArviaOptions["css"]): CssOutputMode {
  const output = css?.output ?? "component";
  if (output !== "single" && output !== "component") {
    throw new Error(
      `[arvia] css.output: "${output}" is not supported — use "single" or "component".`,
    );
  }
  return output;
}

const firstError = (diagnostics: Diagnostic[]) => diagnostics.find((d) => d.severity === "error");

export function arvia(options: ArviaOptions = {}): Plugin {
  let root = process.cwd();
  let isBuild = false;
  let cssOutput: CssOutputMode = "component";
  let cssDir = ".arvia/css";
  let cssLayers = false;
  let importStrategy: ImportStrategy = "side-effect";
  /** Memoized `virtual:arvia/css-manifest` module body; invalidated on any
   *  `.arv` change so the manifest tracks added/removed components. */
  let manifestModule: string | null = null;
  /** Memoized `virtual:arvia/tokens` module body; invalidated when the theme
   *  file changes. */
  let tokensModule: string | null = null;
  /** Per-group token modules (`virtual:arvia/tokens/<group>`). */
  const tokensGroupModules = new Map<string, string>();
  let dtsEnabled = true;
  let logger: Logger | undefined;
  let hintedArbitraryExtensions = false;
  let themePath: string | null = null;
  let explicitThemePath: string | null = null;
  let conventionalThemePath = "";
  let themeEnv: ThemeEnv | undefined;
  /** Compiled CSS per .arv file, served through the phantom `<file>.arv.css`
   *  module. `parts` feeds the structured component-mode output at build time. */
  const cssCache = new Map<
    string,
    { css: string; map: CssSourceMap | null; parts: CssParts | null }
  >();
  /** Last generated JS per .arv file, used to detect style-only edits in HMR. */
  const jsCache = new Map<string, string>();
  /** Component name → defining files, to warn about cross-file name clashes. */
  const componentOwners = new Map<string, Set<string>>();
  const fileComponents = new Map<string, string[]>();
  const warnedCollisions = new Set<string>();

  /** Records a file's component names and reports names defined in more than
   *  one file — importing both into one module forces aliasing, and it is
   *  usually an accidental copy-paste. */
  const trackComponents = (id: string, names: string[], warn: (message: string) => void) => {
    for (const name of fileComponents.get(id) ?? []) {
      componentOwners.get(name)?.delete(id);
    }
    fileComponents.set(id, names);
    for (const name of names) {
      const owners = componentOwners.get(name) ?? new Set<string>();
      owners.add(id);
      componentOwners.set(name, owners);
      if (owners.size > 1) {
        const files = [...owners].map((f) => path.relative(root, f)).toSorted();
        const key = `${name}:${files.join(",")}`;
        if (warnedCollisions.has(key)) continue;
        warnedCollisions.add(key);
        warn(
          `'${name}' is defined in multiple files: ${files.join(", ")} — ` +
            `importing both into one module will require aliasing`,
        );
      }
    }
  };

  const untrackComponents = (id: string) => {
    for (const name of fileComponents.get(id) ?? []) {
      componentOwners.get(name)?.delete(id);
    }
    fileComponents.delete(id);
  };

  const compileFile = (id: string, code: string): CompileResult => {
    const isTheme = id === themePath;
    const result = compileWithImports(code, {
      filename: id,
      root,
      sharedEnvFile: isTheme,
      minify: isBuild,
      cssOutput,
      readFile: (absolutePath) => {
        try {
          return fs.readFileSync(absolutePath, "utf8");
        } catch {
          return null;
        }
      },
    });
    if (isTheme && !firstError(result.diagnostics)) {
      themeEnv = result.env;
    }
    return result;
  };

  /** Compiles every `.arv` file in the project (theme first) into the parts the
   *  whole-project CSS aggregation needs, reusing cached parts where possible. */
  const collectProjectFileCss = async (): Promise<FileCss[]> => {
    const files = (
      await glob("**/*.arv", { cwd: root, absolute: true, ignore: ["**/node_modules/**"] })
    )
      .map(normalizePath)
      .toSorted((a, b) => (a === themePath ? -1 : b === themePath ? 1 : a < b ? -1 : 1));
    const out: FileCss[] = [];
    for (const file of files) {
      let parts = cssCache.get(file)?.parts ?? null;
      if (!parts) {
        try {
          const result = compileFile(file, fs.readFileSync(file, "utf8"));
          if (firstError(result.diagnostics)) continue;
          parts = result.cssParts;
        } catch {
          continue;
        }
      }
      if (parts) out.push({ parts });
    }
    return out;
  };

  const dtsPathFor = (id: string): string | null =>
    dtsEnabled ? arbitraryDtsPathFor(id) : null;

  const emitDts = (arvId: string, content: string, immediate: boolean) => {
    const target = dtsPathFor(arvId);
    if (!target) return;
    const finalized = finalizeDtsContent(arvId, content);
    if (immediate) writeDtsNow(target, finalized);
    else scheduleDtsWrite(target, finalized);
  };

  /** One-time nudge: sibling `*.d.arv.ts` needs `allowArbitraryExtensions`. */
  const hintArbitraryExtensions = () => {
    if (hintedArbitraryExtensions || !dtsEnabled) return;
    hintedArbitraryExtensions = true;
    try {
      const tsconfig = fs.readFileSync(path.join(root, "tsconfig.json"), "utf8");
      if (
        tsconfig.includes("allowArbitraryExtensions") ||
        tsconfig.includes("@arviahq/typescript-plugin")
      ) {
        return;
      }
    } catch {
      // No tsconfig (or unreadable): hint anyway.
    }
    logger?.warn(
      `[arvia] writing sibling *.d.arv.ts — add "allowArbitraryExtensions": true to your ` +
        `tsconfig so tsc resolves .arv imports (or set dts: false to use the TS plugin).`,
    );
  };

  return {
    name: "arvia",
    enforce: "pre",

    configResolved(config) {
      root = config.root;
      isBuild = config.command === "build";
      logger = config.logger;
      cssOutput = resolveCssOutput(options.css);
      cssDir = normalizePath(path.resolve(root, options.css?.dir ?? ".arvia/css"));
      cssLayers = options.css?.layers ?? false;
      importStrategy =
        options.css?.importStrategy ?? (options.css?.libraryMode ? "manual" : "side-effect");
      dtsEnabled = resolveDtsEnabled(options.dts);
      explicitThemePath = options.theme ? normalizePath(path.resolve(root, options.theme)) : null;
      conventionalThemePath = normalizePath(path.resolve(root, "src/theme.arv"));
      themePath =
        explicitThemePath ?? (fs.existsSync(conventionalThemePath) ? conventionalThemePath : null);
      hintArbitraryExtensions();
    },

    buildStart() {
      themeEnv = undefined;
      cssCache.clear();
      jsCache.clear();
      componentOwners.clear();
      fileComponents.clear();
      warnedCollisions.clear();
      manifestModule = null;
      tokensModule = null;
      tokensGroupModules.clear();
    },

    async buildEnd() {
      if (!isBuild) return;
      const needCss = cssOutput === "component";
      const needDtsSweep = dtsEnabled;
      if (!needCss && !needDtsSweep) return;

      const files = (
        await glob("**/*.arv", { cwd: root, absolute: true, ignore: ["**/node_modules/**"] })
      ).map(normalizePath);

      if (needDtsSweep) {
        const keep = new Set<string>();
        const roots = new Set<string>();
        for (const file of files) {
          const target = dtsPathFor(file);
          if (target) {
            keep.add(path.resolve(target));
            roots.add(path.dirname(file));
          }
        }
        // Sweep from project root so nested orphans are found even if their
        // parent dir no longer has an .arv this build.
        sweepSiblingDts([root, ...roots], keep);
      }

      if (needCss) {
        writeCssOutput(cssDir, await collectProjectFileCss(), { layers: cssLayers });
      }
    },

    configureServer(server: ViteDevServer) {
      const resetAll = () => {
        themeEnv = undefined;
        cssCache.clear();
        jsCache.clear();
        manifestModule = null;
        tokensModule = null;
        tokensGroupModules.clear();
        server.moduleGraph.invalidateAll();
        server.ws.send({ type: "full-reload" });
      };

      const invalidateManifest = () => {
        manifestModule = null;
        const mod = server.moduleGraph.getModuleById(RESOLVED_MANIFEST_ID);
        if (mod) server.moduleGraph.invalidateModule(mod);
      };

      server.watcher.on("add", (rawFile) => {
        const file = normalizePath(rawFile);
        if (!ARV_RE.test(file)) return;

        if (file === themePath || (!themePath && file === conventionalThemePath)) {
          themePath = file;
          resetAll();
          return;
        }

        if (dtsEnabled) {
          try {
            const result = compileFile(file, fs.readFileSync(file, "utf8"));
            if (!firstError(result.diagnostics)) {
              cssCache.set(file, { css: result.css!, map: result.cssMap, parts: result.cssParts });
              jsCache.set(file, result.js!);
              emitDts(file, result.dts!, false);
            }
          } catch {
            // Unreadable or theme broken — transform surfaces it on import.
          }
        }
        invalidateManifest();
      });

      server.watcher.on("unlink", (rawFile) => {
        const file = normalizePath(rawFile);
        if (!ARV_RE.test(file)) return;
        cssCache.delete(file);
        jsCache.delete(file);
        untrackComponents(file);
        invalidateManifest();

        if (dtsEnabled) {
          const target = dtsPathFor(file);
          if (target) removeDts(target);
        }

        if (file === themePath) {
          if (!explicitThemePath) themePath = null;
          resetAll();
        }
      });
    },

    resolveId(source, importer) {
      if (source === VIRTUAL_MANIFEST_ID) return RESOLVED_MANIFEST_ID;
      if (source === VIRTUAL_TOKENS_ID) return RESOLVED_TOKENS_ID;
      const groupMatch = VIRTUAL_TOKENS_GROUP_RE.exec(source);
      if (groupMatch) return `${RESOLVED_TOKENS_GROUP_PREFIX}${groupMatch[1]}`;
      if (!ARV_CSS_RE.test(source)) return;
      if (path.isAbsolute(source)) {
        if (!fs.existsSync(source.slice(0, -".css".length))) {
          const rooted = path.join(root, source);
          if (fs.existsSync(rooted.slice(0, -".css".length))) return normalizePath(rooted);
        }
        return source;
      }
      if (importer) return path.resolve(path.dirname(importer), source);
      return source;
    },

    async load(id) {
      if (id === RESOLVED_MANIFEST_ID) {
        if (manifestModule === null) {
          const { manifest } = planCssOutput(await collectProjectFileCss(), { layers: cssLayers });
          manifestModule = `export default ${JSON.stringify(manifest)};\n`;
        }
        return manifestModule;
      }
      if (id === RESOLVED_TOKENS_ID) {
        if (tokensModule === null) {
          if (!themePath || !fs.existsSync(themePath)) {
            tokensModule = "export const tokens = {};\n";
          } else {
            const result = compileFile(themePath, fs.readFileSync(themePath, "utf8"));
            const error = firstError(result.diagnostics);
            if (error) this.error(renderDiagnostic(error));
            tokensModule = result.js ?? "export const tokens = {};\n";
          }
        }
        return tokensModule;
      }
      if (id.startsWith(RESOLVED_TOKENS_GROUP_PREFIX)) {
        const group = id.slice(RESOLVED_TOKENS_GROUP_PREFIX.length);
        let mod = tokensGroupModules.get(group);
        if (mod === undefined) {
          if (!themePath || !fs.existsSync(themePath)) {
            mod = `export const ${JSON.stringify(group)} = {};\nexport default {};\n`;
          } else {
            const ident = /^[A-Za-z_][\w]*$/.test(group);
            if (ident) {
              mod =
                `export { ${group} } from "${VIRTUAL_TOKENS_ID}";\n` +
                `export { ${group} as default } from "${VIRTUAL_TOKENS_ID}";\n`;
            } else {
              mod = `import { tokens } from "${VIRTUAL_TOKENS_ID}";\nconst g = tokens[${JSON.stringify(group)}] ?? {};\nexport default g;\n`;
            }
          }
          tokensGroupModules.set(group, mod);
        }
        return mod;
      }
      if (!ARV_CSS_RE.test(id)) return;
      const arviaPath = id.slice(0, -".css".length);
      const cached = cssCache.get(arviaPath);
      if (cached !== undefined) return { code: cached.css, map: cached.map };
      const code = fs.readFileSync(arviaPath, "utf8");
      const result = compileFile(arviaPath, code);
      const error = firstError(result.diagnostics);
      if (error) this.error(renderDiagnostic(error));
      cssCache.set(arviaPath, { css: result.css!, map: result.cssMap, parts: result.cssParts });
      return { code: result.css!, map: result.cssMap };
    },

    transform(code, id) {
      if (!ARV_RE.test(id)) return;
      const result = compileFile(id, code);

      const error = firstError(result.diagnostics);
      if (error) {
        this.error({
          message: `${error.code}: ${error.message}${error.hint ? ` (hint: ${error.hint})` : ""}`,
          loc: { file: error.file, line: error.line, column: error.col },
        });
      }
      for (const warning of result.diagnostics) {
        if (warning.severity === "warning") this.warn(renderDiagnostic(warning));
      }

      cssCache.set(id, { css: result.css!, map: result.cssMap, parts: result.cssParts });
      jsCache.set(id, result.js!);
      trackComponents(
        id,
        [...result.meta.components.map((c) => c.name), ...result.meta.styles.map((s) => s.name)],
        (message) => this.warn(message),
      );
      if (result.dts) emitDts(id, result.dts, isBuild);

      const js =
        importStrategy === "side-effect"
          ? `import ${JSON.stringify(`${id}.css`)};\n${result.js!}`
          : result.js!;
      return {
        code: js,
        map: null,
        moduleSideEffects: importStrategy === "side-effect",
      };
    },

    handleHotUpdate(ctx) {
      if (!ARV_RE.test(ctx.file)) return;
      manifestModule = null;

      if (ctx.file === themePath) {
        themeEnv = undefined;
        cssCache.clear();
        jsCache.clear();
        tokensModule = null;
        tokensGroupModules.clear();
        ctx.server.moduleGraph.invalidateAll();
        ctx.server.ws.send({ type: "full-reload" });
        return [];
      }

      const cssModule = ctx.server.moduleGraph.getModuleById(`${ctx.file}.css`);
      const jsModules = [...(ctx.server.moduleGraph.getModulesByFile(ctx.file) ?? [])];

      let result: CompileResult | undefined;
      try {
        result = compileFile(ctx.file, fs.readFileSync(ctx.file, "utf8"));
      } catch {
        // Theme failed to compile: let transform surface the error overlay.
      }

      if (result && !firstError(result.diagnostics)) {
        cssCache.set(ctx.file, { css: result.css!, map: result.cssMap, parts: result.cssParts });
        if (result.dts) emitDts(ctx.file, result.dts, false);

        if (result.js === jsCache.get(ctx.file) && cssModule) {
          return [cssModule];
        }
        jsCache.set(ctx.file, result.js!);
      } else {
        cssCache.delete(ctx.file);
      }

      return cssModule ? [...jsModules, cssModule] : jsModules;
    },
  };
}

export default arvia;
