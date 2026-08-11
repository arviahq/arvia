import { createHighlighterCore, type HighlighterCore } from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";
import bash from "shiki/langs/bash.mjs";
import css from "shiki/langs/css.mjs";
import js from "shiki/langs/javascript.mjs";
import json from "shiki/langs/json.mjs";
import ts from "shiki/langs/typescript.mjs";
import tsx from "shiki/langs/tsx.mjs";
import githubDark from "shiki/themes/github-dark.mjs";
import githubLight from "shiki/themes/github-light.mjs";
import { ARV_COLORS, tokenizeArv } from "./arv-tokens";

let highlighter: Promise<HighlighterCore> | null = null;

function getHighlighter(): Promise<HighlighterCore> {
  if (!highlighter) {
    highlighter = createHighlighterCore({
      themes: [githubDark, githubLight],
      langs: [ts, tsx, js, css, json, bash],
      engine: createJavaScriptRegexEngine(),
    });
  }
  return highlighter;
}

export function langFromLabel(label?: string, code?: string): string {
  if (!label) {
    if (code && /^\s*(@[a-z]|theme|component|recipe|global|style)\b/m.test(code)) {
      return "arv";
    }
    return "typescript";
  }
  const lower = label.toLowerCase();
  if (lower === "terminal" || lower === "shell") return "bash";
  if (lower === "js" || lower === "javascript") return "javascript";
  if (lower === "css") return "css";
  if (lower === ".d.ts" || lower === "types" || lower.endsWith(".d.ts")) return "typescript";
  if (lower.endsWith(".tsx")) return "tsx";
  if (lower.endsWith(".ts")) return "typescript";
  if (lower.endsWith(".json")) return "json";
  if (lower.endsWith(".arv") || lower.includes(".arv")) return "arv";
  if (lower.endsWith(".css")) return "css";
  return "typescript";
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function highlightArv(code: string, theme: "light" | "dark"): string {
  const c = ARV_COLORS[theme];
  let html = "";
  for (const run of tokenizeArv(code)) {
    html +=
      run.kind === "text"
        ? escapeHtml(run.text)
        : `<span style="color:${c[run.kind]}">${escapeHtml(run.text)}</span>`;
  }

  return `<pre class="shiki" style="background:${c.bg};color:${c.text}"><code>${html}</code></pre>`;
}

export async function highlightCode(
  code: string,
  lang: string,
  theme: "light" | "dark",
): Promise<string> {
  if (lang === "arv") {
    return highlightArv(code.trimEnd(), theme);
  }

  const h = await getHighlighter();
  const loaded = h.getLoadedLanguages().includes(lang as never) ? lang : "typescript";
  return h.codeToHtml(code.trimEnd(), {
    lang: loaded,
    theme: theme === "dark" ? "github-dark" : "github-light",
  });
}
