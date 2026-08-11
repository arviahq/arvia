import { compile, compileWithImports, type CompileResult } from "@arviahq/compiler";
import { transform } from "sucrase";
import { defaultAppSource } from "./app-snippets";
import type { BuildRequest, BuildResponse } from "./protocol";
import { DESIGN_URL_PLACEHOLDER } from "./srcdoc";

/** Snippet generation stays anchored to the last successful compile so the
 *  app file doesn't flip to the empty fallback while typing through errors. */
let lastGood: { meta: CompileResult["meta"]; css: string } = {
  meta: { components: [], tokens: [], styles: [] },
  css: "",
};

/** Last successfully-compiled theme, so a transient error while editing
 *  theme.arv doesn't blank imports (and thus the whole preview). */
let lastGoodTheme: { source: string; css: string } = { source: "", css: "" };

const PLAY_APP = "/play/App.arv";
const PLAY_THEME = "/play/theme.arv";

function themeReader(themeSource: string): (absolutePath: string) => string | null {
  return (absolutePath) => {
    const norm = absolutePath.replace(/\\/g, "/");
    if (norm === PLAY_THEME || /(^|\/)theme\.arv$/.test(norm)) return themeSource;
    return null;
  };
}

/** Point `.arv` imports at the placeholder the iframe swaps for a blob URL. */
function rewriteArvImports(js: string): string {
  return js.replace(
    /(\bfrom\s*|\bimport\s*\(?\s*)(["'])([^"']*\.arv)\2/g,
    (_, lead: string, quote: string) => `${lead}${quote}${DESIGN_URL_PLACEHOLDER}${quote}`,
  );
}

function transpileTsx(source: string, jsxImportSource: "react" | "preact"): string {
  return transform(source, {
    transforms: ["typescript", "jsx"],
    jsxRuntime: "automatic",
    jsxImportSource,
    production: true,
  }).code;
}

type Sfc = typeof import("@vue/compiler-sfc");
let sfcPromise: Promise<Sfc> | null = null;

/** Same recipe as @vue/repl: compileScript with an inline template, sucrase
 *  TS-strip on the output, compileStyle per <style> block. */
async function transpileVue(source: string): Promise<{ js: string; css: string }> {
  const sfc = await (sfcPromise ??= import("@vue/compiler-sfc"));
  const { descriptor, errors } = sfc.parse(source, { filename: "App.vue" });
  if (errors.length > 0) throw errors[0];

  const id = "play";
  const scoped = descriptor.styles.some((s) => s.scoped);
  const scopeId = `data-v-${id}`;

  let js: string;
  if (descriptor.script || descriptor.scriptSetup) {
    const compiled = sfc.compileScript(descriptor, {
      id,
      inlineTemplate: descriptor.template != null,
      genDefaultAs: "__App",
    });
    const scopeTag = scoped ? `\n__App.__scopeId = ${JSON.stringify(scopeId)};` : "";
    js = `${compiled.content}${scopeTag}\nexport default __App;`;
  } else if (descriptor.template) {
    const template = sfc.compileTemplate({
      source: descriptor.template.content,
      filename: "App.vue",
      id,
      scoped,
    });
    if (template.errors.length > 0) throw template.errors[0];
    const scopeTag = scoped ? `, __scopeId: ${JSON.stringify(scopeId)}` : "";
    js = `${template.code}\nexport default { render${scopeTag} };`;
  } else {
    throw new Error("App.vue needs a <template> or <script> block");
  }

  js = transform(js, { transforms: ["typescript"], production: true }).code;

  let css = "";
  for (const style of descriptor.styles) {
    const compiled = sfc.compileStyle({
      source: style.content,
      filename: "App.vue",
      id: scopeId,
      scoped: style.scoped,
    });
    if (compiled.errors.length > 0) throw compiled.errors[0];
    css += `${compiled.code}\n`;
  }

  return { js, css };
}

function errorMessage(error: unknown): string {
  if (error instanceof Error) {
    // Vue compiler errors carry a position; surface the line for the overlay.
    const loc = (error as { loc?: { start?: { line: number; column: number } } }).loc;
    return loc?.start
      ? `${error.message} (App.vue:${loc.start.line}:${loc.start.column})`
      : error.message;
  }
  return String(error);
}

self.addEventListener("message", async (event: MessageEvent<BuildRequest>) => {
  const request = event.data;
  try {
    await handleBuild(request);
  } catch (error) {
    const message: BuildResponse = {
      id: request.id,
      css: null,
      dts: null,
      designJs: null,
      meta: { components: [], tokens: [], styles: [] },
      diagnostics: [
        {
          code: "ARV000",
          severity: "error",
          message: errorMessage(error),
          file: PLAY_APP,
          line: 1,
          col: 1,
          span: { start: 0, end: 0, line: 1, col: 1 },
        },
      ],
      appSource: request.appSource ?? "",
      appJs: null,
      appCss: "",
      appError: errorMessage(error),
      themeCss: "",
      themeDiagnostics: [],
    };
    // oxlint-disable-next-line unicorn/require-post-message-target-origin
    self.postMessage(message);
  }
});

async function handleBuild(request: BuildRequest): Promise<void> {
  // Editable theme: compile theme.arv for its CSS (injected into the preview).
  // App files resolve tokens via `import { … } from "./theme.arv"` against a
  // virtual FS — no ambient ThemeEnv.
  let themeCss = "";
  let themeDiagnostics: CompileResult["diagnostics"] = [];
  let themeForImports = lastGoodTheme.source;

  if (request.themeSource !== undefined) {
    const themeResult = compile(request.themeSource, {
      filename: PLAY_THEME,
      sharedEnvFile: true,
    });
    themeDiagnostics = themeResult.diagnostics;
    if (!themeResult.diagnostics.some((d) => d.severity === "error")) {
      lastGoodTheme = { source: request.themeSource, css: themeResult.css ?? "" };
    }
    themeForImports = lastGoodTheme.source || request.themeSource;
    themeCss = lastGoodTheme.css;
  }

  const result =
    themeForImports.length > 0
      ? compileWithImports(request.arvSource, {
          filename: PLAY_APP,
          readFile: themeReader(themeForImports),
        })
      : compile(request.arvSource, { filename: PLAY_APP });

  // Surface only App.arv diagnostics in the component pane; theme errors stay
  // on themeDiagnostics (from the dedicated theme compile above).
  const appDiagnostics = result.diagnostics.filter((d) => {
    const file = (d.file ?? "").replace(/\\/g, "/");
    return !file.endsWith("/theme.arv") && file !== "theme.arv";
  });

  if (result.css !== null) {
    lastGood = { meta: result.meta, css: result.css };
  }

  const appSource =
    request.appSource ??
    defaultAppSource(request.framework, lastGood.meta, lastGood.css, request.labels);

  let appJs: string | null = null;
  let appCss = "";
  let appError: string | null = null;
  try {
    if (request.framework === "vue") {
      const app = await transpileVue(appSource);
      appJs = rewriteArvImports(app.js);
      appCss = app.css;
    } else {
      appJs = rewriteArvImports(transpileTsx(appSource, request.framework));
    }
  } catch (error) {
    appError = errorMessage(error);
  }

  const response: BuildResponse = {
    id: request.id,
    css: result.css,
    dts: result.dts,
    designJs: result.js,
    meta: result.meta,
    diagnostics: appDiagnostics,
    appSource,
    appJs,
    appCss,
    appError,
    themeCss,
    themeDiagnostics,
  };
  // Worker.postMessage has no targetOrigin (unlike window.postMessage).
  // oxlint-disable-next-line unicorn/require-post-message-target-origin
  self.postMessage(response);
}
