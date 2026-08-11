import type { Span } from "../diagnostics.js";

export type TokenKind =
  | "ident"
  | "number"
  | "string"
  | "lbrace"
  | "rbrace"
  | "lparen"
  | "rparen"
  | "lbracket"
  | "rbracket"
  | "semicolon"
  | "colon"
  | "comma"
  | "dot"
  | "eq"
  | "eqeq"
  | "andand"
  | "amp"
  | "at"
  | "pipe"
  | "plus"
  | "minus"
  | "star"
  | "slash"
  | "lt"
  | "gt"
  | "dollar"
  | "arrow" // → used in oklch-scale
  | "raw" // opaque value / selector / prelude text
  | "eof";

export interface Token {
  kind: TokenKind;
  text: string;
  span: Span;
}
