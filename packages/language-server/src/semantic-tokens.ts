import type { SemanticTokens, SemanticTokensLegend } from "vscode-languageserver";
import type { ArviaFile, ComponentBodyItem, Span, StyleBodyItem } from "@arviahq/compiler";
import type { DocumentAnalysis } from "./documents.js";
import { refsInValue } from "./value-expr.js";
import { walkComposes, walkTokenEntries, walkValues } from "./walk.js";

/**
 * Semantic highlighting for what TextMate cannot resolve contextually:
 * slot vs variant vs token identifiers. CSS properties, states, strings and
 * keywords stay with the TextMate grammar (faster first paint, no benefit
 * from re-emitting them here).
 */
export const semanticTokensLegend: SemanticTokensLegend = {
  tokenTypes: [
    "class", // component names
    "property", // slot names
    "enum", // variant names
    "enumMember", // variant arm names
    "variable", // token entries/refs, style names
    "function", // composed style targets
    "namespace", // token group names
  ],
  tokenModifiers: ["declaration", "readonly"],
};

const CLASS = 0;
const PROPERTY = 1;
const ENUM = 2;
const ENUM_MEMBER = 3;
const VARIABLE = 4;
const FUNCTION = 5;
const NAMESPACE = 6;

const DECLARATION = 1 << 0;
const READONLY = 1 << 1;

interface Tok {
  span: Span;
  type: number;
  mods: number;
}

export function getSemanticTokens(
  analysis: DocumentAnalysis,
  range?: { start: number; end: number },
): SemanticTokens {
  let tokens = collect(analysis.ast);
  if (range) {
    tokens = tokens.filter((t) => t.span.end >= range.start && t.span.start <= range.end);
  }
  tokens.sort((a, b) => a.span.start - b.span.start);

  const data: number[] = [];
  let prevLine = 0;
  let prevChar = 0;
  for (const token of tokens) {
    const pos = analysis.index.positionAt(token.span.start);
    const line = pos.line - 1;
    const char = pos.col - 1;
    data.push(
      line - prevLine,
      line === prevLine ? char - prevChar : char,
      token.span.end - token.span.start,
      token.type,
      token.mods,
    );
    prevLine = line;
    prevChar = char;
  }
  return { data };
}

function collect(ast: ArviaFile): Tok[] {
  const out: Tok[] = [];
  const push = (span: Span, type: number, mods = 0) => {
    out.push({ span, type, mods });
  };

  const styleBody = (items: StyleBodyItem[]) => {
    for (const item of items) {
      if (item.kind === "nest") {
        for (const slot of item.slots) {
          push(slot.nameSpan, PROPERTY);
          styleBody(slot.body);
        }
        styleBody(item.body);
      } else if (item.kind === "context") {
        styleBody(item.body);
      } else if (item.kind === "atrule" && item.body) {
        styleBody(item.body.styleItems);
      }
    }
  };
  const componentBody = (items: ComponentBodyItem[]) => {
    for (const item of items) {
      if (item.kind === "slotblock") {
        push(item.nameSpan, PROPERTY);
        styleBody(item.body);
      } else if (item.kind === "nest") {
        for (const slot of item.slots) {
          push(slot.nameSpan, PROPERTY);
          styleBody(slot.body);
        }
        styleBody(item.body);
      } else if (item.kind === "context") {
        styleBody(item.body);
      }
    }
  };

  for (const top of ast.items) {
    switch (top.kind) {
      case "component":
        push(top.nameSpan, CLASS, DECLARATION);
        for (const item of top.items) {
          switch (item.kind) {
            case "base":
              componentBody(item.body);
              break;
            case "slot":
              push(item.nameSpan, PROPERTY, DECLARATION);
              styleBody(item.body);
              break;
            case "slotblock":
              push(item.nameSpan, PROPERTY);
              styleBody(item.body);
              break;
            case "variant":
              push(item.nameSpan, ENUM, DECLARATION);
              for (const arm of item.arms) {
                push(arm.nameSpan, ENUM_MEMBER, DECLARATION);
                componentBody(arm.body);
              }
              break;
            case "when":
              componentBody(item.body);
              break;
            case "tokens":
              push(item.span, NAMESPACE);
              break;
          }
        }
        break;
      case "style":
        push(top.nameSpan, VARIABLE, DECLARATION | READONLY);
        styleBody(top.body);
        break;
      case "token":
        push(top.nameSpan, NAMESPACE, DECLARATION);
        break;
      case "theme":
        push(top.nameSpan, VARIABLE, DECLARATION | READONLY);
        break;
      case "keyframes":
        push(top.nameSpan, FUNCTION, DECLARATION);
        break;
    }
  }

  for (const { entry } of walkTokenEntries(ast)) {
    push(entry.nameSpan, VARIABLE, DECLARATION | READONLY);
  }
  for (const compose of walkComposes(ast)) {
    push(compose.span, FUNCTION);
  }
  for (const { value } of walkValues(ast)) {
    for (const ref of refsInValue(value)) push(ref.span, VARIABLE, READONLY);
  }

  return out;
}
