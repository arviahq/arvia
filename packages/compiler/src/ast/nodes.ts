import type { Span } from "../diagnostics.js";

export interface ArviaFile {
  items: TopLevelItem[];
}

export type TopLevelItem =
  | ImportDecl
  | TokenDecl
  | ContractDecl
  | ThemeDecl
  | VarDecl
  | StyleDecl
  | ComponentDecl
  | KeyframesDecl
  | GlobalDecl
  | AtRule;

// --- import --------------------------------------------------------------

export interface ImportDecl {
  kind: "import";
  names: ImportName[];
  from: string;
  fromSpan: Span;
  span: Span;
}

export interface ImportName {
  name: string;
  nameSpan: Span;
  alias: string | null;
  aliasSpan: Span | null;
}

// --- token ---------------------------------------------------------------

export interface TokenDecl {
  kind: "token";
  name: string;
  nameSpan: Span;
  /** Flat scale: `token space = 4px * [0..12]` */
  scale: TokenScale | null;
  /** `modes: light | dark` sugar inside the group */
  modes: string[] | null;
  modesSpan: Span | null;
  entries: TokenEntry[];
  span: Span;
}

export interface TokenEntry {
  name: string;
  nameSpan: Span;
  value: ValueExpr;
  /** Inline mode overrides: `text = #111 @dark = #eee` */
  modeValues: { mode: string; modeSpan: Span; value: ValueExpr }[];
  doc: string | null;
  span: Span;
}

export type TokenScale =
  | { kind: "linear"; base: ValueExpr; from: number; to: number; span: Span }
  | { kind: "enum"; values: ValueExpr[]; names: string[]; span: Span }
  | {
      kind: "oklch-scale";
      fromL: number;
      toL: number;
      hue: number;
      steps: number;
      chroma?: number;
      span: Span;
    };

// --- contract / theme ----------------------------------------------------

export interface ContractDecl {
  kind: "contract";
  name: string;
  nameSpan: Span;
  slots: ContractSlot[];
  span: Span;
}

export interface ContractSlot {
  name: string;
  nameSpan: Span;
  type: TypeExpr;
  span: Span;
}

export interface ThemeDecl {
  kind: "theme";
  name: string;
  nameSpan: Span;
  contract: string;
  contractSpan: Span;
  entries: ThemeEntry[];
  span: Span;
}

export interface ThemeEntry {
  name: string;
  nameSpan: Span;
  value: ValueExpr;
  span: Span;
}

// --- var -----------------------------------------------------------------

export interface VarDecl {
  kind: "var";
  name: string;
  nameSpan: Span;
  type: TypeExpr;
  fallback: ValueExpr | null;
  span: Span;
}

// --- style ---------------------------------------------------------------

export interface StyleDecl {
  kind: "style";
  name: string;
  nameSpan: Span;
  composes: string[];
  composesSpans: Span[];
  body: StyleBodyItem[];
  span: Span;
}

export type StyleBodyItem = Declaration | NestBlock | ContextBlock | AtRule | RawBlock;

export interface Declaration {
  kind: "decl";
  property: string;
  propertySpan: Span;
  value: ValueExpr;
  span: Span;
}

export interface NestBlock {
  kind: "nest";
  /**
   * Selector text before `&` (Sass-style parent nest). Includes a trailing
   * space when written as `[data-open=true] &` (descendant), or none for
   * compound `[data-open=true]&`. Empty when the nest starts with `&`.
   */
  prefix: string;
  prefixSpan: Span;
  suffix: string;
  suffixSpan: Span;
  body: StyleBodyItem[];
  /** Cross-slot targets inside a nest (component only): `icon { ... }` */
  slots: SlotBlock[];
  span: Span;
}

export interface ContextBlock {
  kind: "context";
  /** e.g. `Card` or `Card.root` path segments */
  refPath: string[];
  refSpan: Span;
  middle: string;
  middleSpan: Span;
  body: StyleBodyItem[];
  span: Span;
}

export interface RawBlock {
  kind: "raw";
  css: string;
  span: Span;
}

// --- component -----------------------------------------------------------

export interface ComponentDecl {
  kind: "component";
  name: string;
  nameSpan: Span;
  items: ComponentItem[];
  span: Span;
}

export type ComponentItem =
  | BaseBlock
  | SlotDeclBlock
  | VariantBlock
  | WhenBlock
  | LocalTokensBlock
  | Declaration
  | NestBlock
  | ContextBlock
  | AtRule
  | RawBlock
  | SlotBlock;

export interface BaseBlock {
  kind: "base";
  composes: string[];
  composesSpans: Span[];
  body: ComponentBodyItem[];
  span: Span;
}

export type ComponentBodyItem =
  | Declaration
  | NestBlock
  | ContextBlock
  | SlotBlock
  | AtRule
  | RawBlock;

/** Inline slot styling: `icon { ... }` inside base/variant */
export interface SlotBlock {
  kind: "slotblock";
  name: string;
  nameSpan: Span;
  body: StyleBodyItem[];
  span: Span;
}

/** Explicit slot: `slot icon { ... }` */
export interface SlotDeclBlock {
  kind: "slot";
  name: string;
  nameSpan: Span;
  body: StyleBodyItem[];
  span: Span;
}

export interface VariantBlock {
  kind: "variant";
  name: string;
  nameSpan: Span;
  /** Inline default (`variant size: sm`); null ⇒ required */
  defaultArm: string | null;
  defaultSpan: Span | null;
  arms: VariantArm[];
  span: Span;
}

export interface VariantArm {
  name: string;
  nameSpan: Span;
  body: ComponentBodyItem[];
  span: Span;
}

export interface WhenBlock {
  kind: "when";
  conditions: WhenCondition[];
  body: ComponentBodyItem[];
  span: Span;
}

export interface WhenCondition {
  variant: string;
  variantSpan: Span;
  value: string;
  valueSpan: Span;
}

export interface LocalTokensBlock {
  kind: "tokens";
  entries: TokenEntry[];
  span: Span;
}

// --- keyframes / global --------------------------------------------------

export interface KeyframesDecl {
  kind: "keyframes";
  name: string;
  nameSpan: Span;
  steps: KeyframeStep[];
  span: Span;
}

export interface KeyframeStep {
  offset: string;
  offsetSpan: Span;
  decls: Declaration[];
  span: Span;
}

export interface GlobalDecl {
  kind: "global";
  /** `global "html, body" { }` */
  selector: string;
  selectorSpan: Span;
  body: StyleBodyItem[];
  span: Span;
}

// --- at-rules ------------------------------------------------------------

export interface AtRule {
  kind: "atrule";
  name: string;
  nameSpan: Span;
  prelude: string;
  preludeSpan: Span | null;
  body: AtRuleBody | null;
  span: Span;
}

export interface AtRuleBody {
  decls: Declaration[];
  rules: RawRule[];
  atRules: AtRule[];
  items: (ComponentDecl | StyleDecl)[];
  styleItems: StyleBodyItem[];
}

export interface RawRule {
  selector: string;
  selectorSpan: Span;
  body: AtRuleBody;
  span: Span;
}

// --- values & types ------------------------------------------------------

export type ValueExpr =
  | { kind: "raw"; text: string; span: Span }
  | { kind: "ref"; path: string[]; span: Span }
  | { kind: "or"; left: ValueExpr; right: ValueExpr; span: Span }
  | { kind: "binary"; op: "+" | "-" | "*" | "/"; left: ValueExpr; right: ValueExpr; span: Span }
  | { kind: "call"; name: string; args: ValueExpr[]; callee?: ValueExpr; span: Span };

export type TypeExpr =
  | { kind: "css"; name: string; span: Span }
  | { kind: "union"; types: TypeExpr[]; span: Span }
  | { kind: "seq"; types: TypeExpr[]; span: Span };
