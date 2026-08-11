// Pure tokenizer for Arvia source snippets. Kept free of DOM, framework and
// highlighter dependencies so it can drive both the in-page HTML highlighter
// and the static OG image generator (scripts/generate-og.mjs).

export type ArvTokenKind =
  | "comment"
  | "keyword"
  | "token"
  | "hex"
  | "string"
  | "property"
  | "name"
  | "text";

export type ArvRun = {
  text: string;
  kind: ArvTokenKind;
};

export const ARV_COLORS = {
  light: {
    keyword: "#cf222e",
    token: "#953800",
    property: "#116329",
    name: "#8250df",
    hex: "#0550ae",
    string: "#0a3069",
    comment: "#6e7781",
    text: "#24292e",
    bg: "#f6f8fa",
  },
  dark: {
    keyword: "#ff7b72",
    token: "#ffa657",
    property: "#7ee787",
    name: "#d2a8ff",
    hex: "#79c0ff",
    string: "#a5d6ff",
    comment: "#8b949e",
    text: "#e6edf3",
    bg: "#0d1117",
  },
} as const;

const PATTERNS: { re: RegExp; kind: Exclude<ArvTokenKind, "text"> }[] = [
  { re: /\/\/.*$/gm, kind: "comment" },
  {
    re: /\b(component|recipe|theme|global|style|base|slots|variants|defaults|compound|tokens|modes|use|doc)\b|@[a-zA-Z][\w-]*|&::?[a-z-]+(?:\([^)]*\))?/g,
    kind: "keyword",
  },
  { re: /\b[A-Za-z_][\w-]*\.[\w-]+\b/g, kind: "token" },
  { re: /#[0-9a-fA-F]{3,8}\b/g, kind: "hex" },
  { re: /"(?:[^"\\]|\\.)*"/g, kind: "string" },
  { re: /\b[a-zA-Z-]+(?=\s*:)/g, kind: "property" },
  // Declaration heads: token group / component / slot / variant names (before
  // `{`) and token-entry names (before `=`). Kebab-case names stay whole.
  { re: /\b[A-Za-z_][\w-]*(?=\s*\{)/g, kind: "name" },
  { re: /\b[A-Za-z0-9_][\w-]*(?=\s*=)/g, kind: "name" },
];

/**
 * Splits `code` into a flat, gap-free list of coloured runs. Earlier patterns
 * win over later ones on overlap, so `component` stays a keyword even though it
 * also matches a declaration head.
 */
export function tokenizeArv(code: string): ArvRun[] {
  type Span = { start: number; end: number; kind: Exclude<ArvTokenKind, "text"> };
  const spans: Span[] = [];
  for (const { re, kind } of PATTERNS) {
    for (const match of code.matchAll(re)) {
      if (match.index === undefined) continue;
      spans.push({ start: match.index, end: match.index + match[0].length, kind });
    }
  }
  spans.sort((a, b) => a.start - b.start || b.end - a.end);

  const runs: ArvRun[] = [];
  let pos = 0;
  for (const span of spans) {
    if (span.start < pos) continue;
    if (span.start > pos) runs.push({ text: code.slice(pos, span.start), kind: "text" });
    runs.push({ text: code.slice(span.start, span.end), kind: span.kind });
    pos = span.end;
  }
  if (pos < code.length) runs.push({ text: code.slice(pos), kind: "text" });
  return runs;
}
