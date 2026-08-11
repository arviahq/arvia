/** Normalized IR for Arvia v2 generators. */

import type { Span } from "../diagnostics.js";

export interface DeclIR {
  property: string;
  value: string;
}

export interface StateIR {
  /**
   * Optional selector text before the owning class (`[data-open=true] &` →
   * prefix `[data-open=true] `). Emitted as `${prefix}.${className}${suffix}`.
   */
  prefix?: string;
  /** Selector suffixes after the owning class (`&:hover` → `:hover`). */
  selectors: string[];
  decls: DeclIR[];
  slotDecls?: Record<string, DeclIR[]>;
}

/** `${Path} middle & { … }` — style this element when an ancestor matches. */
export interface ContextStateIR {
  /** Resolved class of the referenced style or component slot. */
  contextClass: string;
  /** Selector text after the context class, including the combinator before `&`. */
  middle: string;
  decls: DeclIR[];
}

export interface AtRuleIR {
  name: string;
  prelude: string;
  decls: DeclIR[];
  rules: RawRuleIR[];
  atRules: AtRuleIR[];
  statement?: boolean;
  anchor?: Span;
}

export interface RawRuleIR {
  selector: string;
  decls: DeclIR[];
  rules: RawRuleIR[];
  atRules: AtRuleIR[];
}

export interface StyleIR {
  decls: DeclIR[];
  states: StateIR[];
  /** Context-ref rules (`${Path} middle &`). */
  contexts?: ContextStateIR[];
  atRules: AtRuleIR[];
  raw?: string[];
}

export type RecipeIR = StyleIR;

export type TokenModes = Record<string, string>;

export interface ThemeEnv {
  /**
   * Mode names declared per token group. Groups absent from this map project
   * as foldable literals; listed groups project as `var(--arvia-…)`.
   */
  groupModes: Record<string, string[]>;
  /**
   * Union of all group mode lists (for CSS theme switching). Null when no
   * group declares modes.
   */
  modes: string[] | null;
  tokens: Record<string, Record<string, string | TokenModes>>;
  tokenDocs: Record<string, Record<string, string>>;
  tokenTypes: Record<string, Record<string, string>>;
  recipes: Record<string, RecipeIR>;
  contracts: Record<string, Record<string, string>>;
  themes: Record<string, { contract: string; className: string; slots: Record<string, string> }>;
  vars: Record<string, { cssVar: string; type: string; fallback: string | null }>;
  keyframes: Record<string, string>;
  /** Exported style compose targets (flattened). */
  styles: Record<string, StyleIR>;
  /**
   * Compiled class names keyed by absolute/source filename, then declaration
   * name. Context refs resolve through {@link buildContextScope}, which only
   * exposes same-file names and explicit imports — never the whole registry.
   */
  styleClassesByFile: Record<string, Record<string, string>>;
  /** Per-file component slot class names: file → Component → slot → class. */
  componentClassesByFile: Record<string, Record<string, Record<string, string>>>;
  /**
   * Declaration names exported by each file, used to project an import-scoped
   * view of the env (tokens/styles/… resolve only when explicitly imported).
   */
  exportsByFile: Record<
    string,
    {
      tokens: string[];
      styles: string[];
      keyframes: string[];
      contracts: string[];
      themes: string[];
      vars: string[];
    }
  >;
}

export function emptyEnv(): ThemeEnv {
  return {
    groupModes: {},
    modes: null,
    tokens: {},
    tokenDocs: {},
    tokenTypes: {},
    recipes: {},
    contracts: {},
    themes: {},
    vars: {},
    keyframes: {},
    styles: {},
    styleClassesByFile: {},
    componentClassesByFile: {},
    exportsByFile: {},
  };
}

export function emptyFileExports(): ThemeEnv["exportsByFile"][string] {
  return { tokens: [], styles: [], keyframes: [], contracts: [], themes: [], vars: [] };
}

/** True when this token group should project as CSS custom properties. */
export function groupIsModed(env: ThemeEnv, group: string): boolean {
  const modes = env.groupModes[group];
  return Boolean(modes && modes.length > 0);
}

export function cssVarName(group: string, name: string): string {
  return `--arvia-${group}-${name}`;
}

export function themeSlotVar(theme: string, slot: string): string {
  return `--arvia-theme-${theme}-${slot}`;
}

export function runtimeVarName(name: string): string {
  return `--arvia-var-${name}`;
}

export function isColorValue(value: string): boolean {
  const v = value.trim();
  if (/^#[0-9a-fA-F]{3,8}$/.test(v)) return true;
  if (/^(rgb|rgba|hsl|hsla|hwb|lab|lch|oklab|oklch|color)\([^()]*\)$/i.test(v)) return true;
  if (/^(transparent|currentColor)$/i.test(v)) return true;
  return false;
}

export interface ThemeVarIR {
  group: string;
  name: string;
  doc: string | null;
  byMode: Record<string, string>;
}

export function emptyStyle(): StyleIR {
  return { decls: [], states: [], atRules: [] };
}

export function isEmptyStyle(s: StyleIR): boolean {
  return (
    s.decls.length === 0 &&
    s.states.length === 0 &&
    s.atRules.length === 0 &&
    !(s.contexts && s.contexts.length) &&
    !(s.raw && s.raw.length)
  );
}

export interface VariantValueIR {
  name: string;
  slots: Record<string, StyleIR>;
}

export interface VariantIR {
  name: string;
  values: VariantValueIR[];
}

export interface CompoundIR {
  match: [string, string][];
  slots: Record<string, StyleIR>;
}

export interface ComponentIR {
  name: string;
  nameSpan: Span;
  hash: string;
  rel: string;
  minify: boolean;
  slotNames: string[];
  base: Record<string, StyleIR>;
  variants: VariantIR[];
  compounds: CompoundIR[];
  defaults: Record<string, string>;
  composeClassNames: string[];
  layers?: string[];
}

export interface StyleDeclIR {
  name: string;
  nameSpan: Span;
  hash: string;
  className: string;
  style: StyleIR;
  composeClassNames: string[];
  layers?: string[];
}

export interface ThemeInstanceIR {
  name: string;
  nameSpan: Span;
  contract: string;
  className: string;
  slots: { name: string; cssVar: string; value: string }[];
}

export interface VarIR {
  name: string;
  nameSpan: Span;
  cssVar: string;
  type: string;
  fallback: string | null;
}

export interface KeyframesIR {
  name: string;
  nameSpan: Span;
  animationName: string;
  steps: { offset: string; decls: DeclIR[] }[];
}

export interface GlobalRuleIR {
  selector: string;
  decls: DeclIR[];
}

export interface FileIR {
  globals: GlobalRuleIR[];
  globalAtRules: AtRuleIR[];
  components: ComponentIR[];
  styles: StyleDeclIR[];
  themeVars: ThemeVarIR[];
  /** Per-group mode lists copied from ThemeEnv at IR build time. */
  groupModes: Record<string, string[]>;
  themeModes: string[] | null;
  themes: ThemeInstanceIR[];
  vars: VarIR[];
  keyframes: KeyframesIR[];
  layer: string | null;
}
