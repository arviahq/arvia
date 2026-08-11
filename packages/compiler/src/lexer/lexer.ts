import { ArviaError, makeDiagnostic, type Span } from "../diagnostics.js";
import type { Token, TokenKind } from "./tokens.js";

export interface LexerState {
  pos: number;
  line: number;
  col: number;
}

const isIdentStart = (c: string) => /[A-Za-z_]/.test(c);
const isIdentPart = (c: string) => /[A-Za-z0-9_-]/.test(c);
const isDigit = (c: string) => c >= "0" && c <= "9";

/**
 * Pull lexer with parser-driven modes. The parser decides whether to pull a
 * normal token (`next`), a raw declaration value (`rawValue`), a raw selector
 * (`rawSelector`), or an at-rule prelude (`rawPrelude`).
 */
export class Lexer {
  private pos = 0;
  private line = 1;
  private col = 1;

  constructor(
    private readonly src: string,
    readonly file: string,
  ) {}

  mark(): LexerState {
    return { pos: this.pos, line: this.line, col: this.col };
  }

  reset(state: LexerState): void {
    this.pos = state.pos;
    this.line = state.line;
    this.col = state.col;
  }

  private here(): Span {
    return { start: this.pos, end: this.pos, line: this.line, col: this.col };
  }

  private fail(code: string, message: string, span: Span, hint?: string): never {
    throw new ArviaError(makeDiagnostic(code, "error", message, this.file, span, hint));
  }

  private bump(): string {
    const c = this.src[this.pos]!;
    this.pos++;
    if (c === "\n") {
      this.line++;
      this.col = 1;
    } else {
      this.col++;
    }
    return c;
  }

  private skipTrivia(): void {
    for (;;) {
      const c = this.src[this.pos];
      if (c === undefined) return;
      if (c === " " || c === "\t" || c === "\r" || c === "\n") {
        this.bump();
        continue;
      }
      if (c === "/" && this.src[this.pos + 1] === "/") {
        while (this.pos < this.src.length && this.src[this.pos] !== "\n") this.bump();
        continue;
      }
      if (c === "/" && this.src[this.pos + 1] === "*") {
        const start = this.here();
        this.bump();
        this.bump();
        while (
          this.pos < this.src.length &&
          !(this.src[this.pos] === "*" && this.src[this.pos + 1] === "/")
        ) {
          this.bump();
        }
        if (this.pos >= this.src.length) {
          this.fail("ARV002", "unterminated block comment", start);
        }
        this.bump();
        this.bump();
        continue;
      }
      return;
    }
  }

  peekChar(): string | null {
    this.skipTrivia();
    return this.src[this.pos] ?? null;
  }

  peekBlockDelimiter(): "{" | ";" | "}" | null {
    let i = this.pos;
    let depth = 0;
    let quote: string | null = null;
    while (i < this.src.length) {
      const c = this.src[i]!;
      if (quote) {
        if (c === "\\") {
          i += 2;
          continue;
        }
        if (c === quote) quote = null;
        i++;
        continue;
      }
      if (c === '"' || c === "'") {
        quote = c;
        i++;
        continue;
      }
      if (c === "/" && this.src[i + 1] === "/") {
        while (i < this.src.length && this.src[i] !== "\n") i++;
        continue;
      }
      if (c === "/" && this.src[i + 1] === "*") {
        i += 2;
        while (i < this.src.length && !(this.src[i] === "*" && this.src[i + 1] === "/")) i++;
        i += 2;
        continue;
      }
      if (c === "(") depth++;
      else if (c === ")") depth = Math.max(0, depth - 1);
      else if (depth === 0 && (c === "{" || c === ";" || c === "}")) return c;
      i++;
    }
    return null;
  }

  skipChar(): void {
    try {
      this.skipTrivia();
    } catch {
      // swallow
    }
    if (this.pos < this.src.length) this.bump();
    else this.pos = this.src.length;
  }

  next(): Token {
    this.skipTrivia();
    const span = this.here();
    const c = this.src[this.pos];
    if (c === undefined) {
      return { kind: "eof", text: "", span };
    }

    // Multi-char operators
    if (c === "=" && this.src[this.pos + 1] === "=") {
      this.bump();
      this.bump();
      span.end = this.pos;
      return { kind: "eqeq", text: "==", span };
    }
    if (c === "&" && this.src[this.pos + 1] === "&") {
      this.bump();
      this.bump();
      span.end = this.pos;
      return { kind: "andand", text: "&&", span };
    }
    // Unicode arrow → (U+2192) used in oklch-scale
    if (c === "→" || (c === "-" && this.src[this.pos + 1] === ">")) {
      if (c === "→") {
        this.bump();
        span.end = this.pos;
        return { kind: "arrow", text: "→", span };
      }
      this.bump();
      this.bump();
      span.end = this.pos;
      return { kind: "arrow", text: "->", span };
    }

    if (c === '"' || c === "'") {
      return this.lexString(c);
    }

    // Hex colors / idents starting with #
    if (c === "#") {
      let text = this.bump();
      while (this.pos < this.src.length && /[0-9A-Fa-f]/.test(this.src[this.pos]!)) {
        text += this.bump();
      }
      span.end = this.pos;
      return { kind: "ident", text, span };
    }

    const punct: Record<string, TokenKind> = {
      "{": "lbrace",
      "}": "rbrace",
      "(": "lparen",
      ")": "rparen",
      "[": "lbracket",
      "]": "rbracket",
      ";": "semicolon",
      ":": "colon",
      ",": "comma",
      ".": "dot",
      "=": "eq",
      "&": "amp",
      "@": "at",
      "|": "pipe",
      "+": "plus",
      "*": "star",
      "/": "slash",
      "<": "lt",
      ">": "gt",
      $: "dollar",
    };

    if (c === "-" && !/[A-Za-z_-]/.test(this.src[this.pos + 1] ?? "")) {
      this.bump();
      span.end = this.pos;
      return { kind: "minus", text: "-", span };
    }

    if (punct[c]) {
      this.bump();
      span.end = this.pos;
      return { kind: punct[c], text: c, span };
    }

    const dashIdent = c === "-" && /[A-Za-z_-]/.test(this.src[this.pos + 1] ?? "");
    if (isIdentStart(c) || isDigit(c) || dashIdent) {
      const kind: TokenKind = isDigit(c) ? "number" : "ident";
      let text = "";
      while (this.pos < this.src.length && isIdentPart(this.src[this.pos]!)) {
        text += this.bump();
      }
      // Decimal: 0.5 / 12.25 — only when kind is number and next is .digit
      if (
        kind === "number" &&
        this.src[this.pos] === "." &&
        isDigit(this.src[this.pos + 1] ?? "")
      ) {
        text += this.bump(); // .
        while (this.pos < this.src.length && isDigit(this.src[this.pos]!)) {
          text += this.bump();
        }
      }
      if (kind === "number" && this.src[this.pos] === "%") {
        text += this.bump();
      }
      span.end = this.pos;
      return { kind, text, span };
    }

    this.fail("ARV001", `unexpected character ${JSON.stringify(c)}`, span);
  }

  private lexString(quote: string): Token {
    const span = this.here();
    this.bump(); // opening quote
    let text = "";
    while (this.pos < this.src.length) {
      const c = this.src[this.pos]!;
      if (c === "\\") {
        this.bump();
        if (this.pos < this.src.length) text += this.bump();
        continue;
      }
      if (c === quote) {
        this.bump();
        span.end = this.pos;
        return { kind: "string", text, span };
      }
      if (c === "\n") {
        this.fail("ARV003", "unterminated string", span);
      }
      text += this.bump();
    }
    this.fail("ARV003", "unterminated string", span);
  }

  /**
   * Lexes a raw declaration value up to `;`, `}`, or newline at depth 0
   * (newline terminates when `stopOnNewline` is true — Stylo-style).
   */
  rawValue(options?: {
    stopBeforeDoc?: boolean;
    stopOnNewline?: boolean;
    stopOnComma?: boolean;
  }): Token {
    this.skipTrivia();
    const span = this.here();
    const start = this.pos;
    let depth = 0;
    let quote: string | null = null;
    while (this.pos < this.src.length) {
      const c = this.src[this.pos]!;
      if (quote) {
        if (c === "\\") {
          this.bump();
          if (this.pos < this.src.length) this.bump();
          continue;
        }
        if (c === quote) quote = null;
        this.bump();
        continue;
      }
      if (c === '"' || c === "'") {
        quote = c;
        this.bump();
        continue;
      }
      if (c === "(" || c === "[") depth++;
      if ((c === ")" || c === "]") && depth > 0) depth--;
      if (options?.stopBeforeDoc && depth === 0 && this.atDocSuffix()) break;
      if (options?.stopBeforeDoc && depth === 0 && this.atModeOverride()) break;
      if (depth === 0 && (c === ";" || c === "}")) break;
      if (options?.stopOnNewline && depth === 0 && c === "\n") break;
      if (options?.stopOnComma && depth === 0 && c === ",") break;
      if (depth === 0 && c === "{") break;
      // Stop before enum/scale closers, but never before function-call `)`
      // (those are handled by depth tracking above).
      if (depth === 0 && c === "]") break;
      this.bump();
    }
    if (quote) {
      this.fail("ARV003", "unterminated string in value", span);
    }
    const text = this.src.slice(start, this.pos).trim();
    if (text.length === 0) {
      this.fail("ARV003", "expected a value", span);
    }
    span.end = start + this.src.slice(start, this.pos).trimEnd().length;
    return { kind: "raw", text, span };
  }

  private atDocSuffix(): boolean {
    const rest = this.src.slice(this.pos);
    return /^\s+doc\s+["']/.test(rest);
  }

  private atModeOverride(): boolean {
    const rest = this.src.slice(this.pos);
    return /^\s+@[A-Za-z_][\w-]*\s*=/.test(rest);
  }

  /**
   * Selector text between a context `${Path}` and `&`. Preserves trailing
   * whitespace so `${card}:hover &` keeps the descendant combinator before `&`.
   */
  rawContextMiddle(): Token {
    const span = this.here();
    const start = this.pos;
    while (this.pos < this.src.length) {
      const c = this.src[this.pos]!;
      if (c === "&") break;
      if (c === "{" || c === "}" || c === ";") {
        this.fail(
          "ARV004",
          `expected '&' in context reference, found ${JSON.stringify(c)}`,
          this.here(),
        );
      }
      this.bump();
    }
    if (this.pos >= this.src.length) {
      this.fail("ARV004", "unexpected end of file while reading context reference", span);
    }
    const text = this.src.slice(start, this.pos);
    span.end = this.pos;
    return { kind: "raw", text, span };
  }

  /**
   * Selector text before a prefixed nest's `&` (`[data-open=true] &`). Preserves
   * trailing whitespace so the descendant combinator is kept.
   */
  rawNestPrefix(): Token {
    const span = this.here();
    const start = this.pos;
    while (this.pos < this.src.length) {
      const c = this.src[this.pos]!;
      if (c === "&") break;
      if (c === "{" || c === "}" || c === ";") {
        this.fail(
          "ARV004",
          `expected '&' in nested selector, found ${JSON.stringify(c)}`,
          this.here(),
        );
      }
      this.bump();
    }
    if (this.pos >= this.src.length) {
      this.fail("ARV004", "unexpected end of file while reading nested selector", span);
    }
    const text = this.src.slice(start, this.pos);
    if (/^\s*$/.test(text)) {
      this.fail("ARV004", "expected a selector before '&'", span);
    }
    span.end = this.pos;
    return { kind: "raw", text, span };
  }

  /**
   * Nesting suffix after `&`. Unlike rawSelector, does NOT skip leading trivia
   * so a space after `&` is preserved (`& .child` vs `&.child`).
   */
  rawNestSuffix(): Token {
    const span = this.here();
    const start = this.pos;
    while (this.pos < this.src.length) {
      const c = this.src[this.pos]!;
      if (c === "{") break;
      if (c === "}" || c === ";") {
        this.fail("ARV004", `expected '{' after selector, found ${JSON.stringify(c)}`, this.here());
      }
      this.bump();
    }
    if (this.pos >= this.src.length) {
      this.fail("ARV004", "unexpected end of file while reading selector", span);
    }
    const text = this.src.slice(start, this.pos).replace(/\s+$/, "");
    if (text.length === 0) {
      this.fail("ARV004", "expected a selector before '{'", span);
    }
    span.end = start + text.length;
    return { kind: "raw", text, span };
  }

  rawSelector(): Token {
    this.skipTrivia();
    const span = this.here();
    const start = this.pos;
    while (this.pos < this.src.length) {
      const c = this.src[this.pos]!;
      if (c === "{") break;
      if (c === "}" || c === ";") {
        this.fail("ARV004", `expected '{' after selector, found ${JSON.stringify(c)}`, this.here());
      }
      this.bump();
    }
    if (this.pos >= this.src.length) {
      this.fail("ARV004", "unexpected end of file while reading selector", span);
    }
    const text = this.src.slice(start, this.pos).trim().replace(/\s+/g, " ");
    if (text.length === 0) {
      this.fail("ARV004", "expected a selector before '{'", span);
    }
    span.end = start + this.src.slice(start, this.pos).trimEnd().length;
    return { kind: "raw", text, span };
  }

  /**
   * Reads the body of a `raw { ... }` block (opening `{` already consumed).
   * Stops before the matching closing `}` without consuming it.
   */
  rawBlockBody(): Token {
    const span = this.here();
    const start = this.pos;
    let depth = 1;
    let quote: string | null = null;
    while (this.pos < this.src.length && depth > 0) {
      const c = this.src[this.pos]!;
      if (quote) {
        if (c === "\\") {
          this.bump();
          if (this.pos < this.src.length) this.bump();
          continue;
        }
        if (c === quote) quote = null;
        this.bump();
        continue;
      }
      if (c === '"' || c === "'") {
        quote = c;
        this.bump();
        continue;
      }
      if (c === "{") {
        depth++;
        this.bump();
        continue;
      }
      if (c === "}") {
        depth--;
        if (depth === 0) break;
        this.bump();
        continue;
      }
      this.bump();
    }
    if (depth !== 0) {
      this.fail("ARV003", "unterminated raw block", span);
    }
    const text = this.src.slice(start, this.pos);
    span.end = this.pos;
    return { kind: "raw", text, span };
  }

  /** At-rule prelude up to `{` or `;`. */
  rawPrelude(): Token {
    this.skipTrivia();
    const span = this.here();
    const start = this.pos;
    let depth = 0;
    let quote: string | null = null;
    while (this.pos < this.src.length) {
      const c = this.src[this.pos]!;
      if (quote) {
        if (c === "\\") {
          this.bump();
          if (this.pos < this.src.length) this.bump();
          continue;
        }
        if (c === quote) quote = null;
        this.bump();
        continue;
      }
      if (c === '"' || c === "'") {
        quote = c;
        this.bump();
        continue;
      }
      if (c === "(") depth++;
      if (c === ")" && depth > 0) depth--;
      if (depth === 0 && (c === "{" || c === ";")) break;
      this.bump();
    }
    const text = this.src.slice(start, this.pos).trim().replace(/\s+/g, " ");
    span.end = text.length === 0 ? start : start + this.src.slice(start, this.pos).trimEnd().length;
    return { kind: "raw", text, span };
  }
}
