import type { CompileResult } from "@arviahq/compiler";
import type { SnippetLabels } from "./app-snippets";
import type { FrameworkId } from "./frameworks";

export interface BuildRequest {
  id: number;
  framework: FrameworkId;
  arvSource: string;
  /** null → the worker generates the default snippet from the compiled meta. */
  appSource: string | null;
  labels: SnippetLabels;
  /** Virtual `./theme.arv` beside App.arv — demos import tokens from it.
   *  When omitted, App.arv is compiled with no theme module. */
  themeSource?: string;
}

export interface BuildResponse {
  id: number;
  /** Raw compile artifacts — null when the .arv source has errors. */
  css: string | null;
  dts: string | null;
  designJs: string | null;
  meta: CompileResult["meta"];
  diagnostics: CompileResult["diagnostics"];
  /** Effective app source: the user's edit, or the generated default snippet. */
  appSource: string;
  /** Transpiled app module — null when transpilation failed. */
  appJs: string | null;
  /** Extra CSS from Vue <style> blocks. */
  appCss: string;
  appError: string | null;
  /** Compiled theme CSS (keyframes, mode blocks) when `themeSource` was sent;
   *  the preview prefixes it ahead of the component CSS. */
  themeCss: string;
  /** Diagnostics from compiling `themeSource` — surfaced when editing theme.arv. */
  themeDiagnostics: CompileResult["diagnostics"];
}
