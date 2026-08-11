import { ArviaError, makeDiagnostic, type Diagnostic, type Span } from "../diagnostics.js";
import { Lexer } from "../lexer/lexer.js";
import type { Token, TokenKind } from "../lexer/tokens.js";
import type {
  ArviaFile,
  AtRule,
  AtRuleBody,
  BaseBlock,
  ComponentBodyItem,
  ComponentDecl,
  ComponentItem,
  ContextBlock,
  ContractDecl,
  ContractSlot,
  Declaration,
  GlobalDecl,
  ImportDecl,
  ImportName,
  KeyframeStep,
  KeyframesDecl,
  LocalTokensBlock,
  NestBlock,
  RawBlock,
  RawRule,
  SlotBlock,
  SlotDeclBlock,
  StyleBodyItem,
  StyleDecl,
  ThemeDecl,
  ThemeEntry,
  TokenDecl,
  TokenEntry,
  TokenScale,
  TopLevelItem,
  TypeExpr,
  ValueExpr,
  VarDecl,
  VariantArm,
  VariantBlock,
  WhenBlock,
  WhenCondition,
} from "../ast/nodes.js";

const TOP_KEYWORDS = new Set([
  "import",
  "token",
  "contract",
  "theme",
  "var",
  "style",
  "component",
  "keyframes",
  "global",
]);

const MAX_ERRORS = 100;

export interface ParseResult {
  ast: ArviaFile;
  diagnostics: Diagnostic[];
}

export function parse(source: string, file: string): ParseResult {
  return new Parser(source, file).parseFile();
}

class SyncRequest extends Error {}

class Parser {
  private lx: Lexer;
  private file: string;
  private diagnostics: Diagnostic[] = [];

  constructor(source: string, file: string) {
    this.lx = new Lexer(source, file);
    this.file = file;
  }

  private fail(message: string, span: Span, hint?: string): never {
    if (this.diagnostics.length < MAX_ERRORS) {
      this.diagnostics.push(makeDiagnostic("ARV010", "error", message, this.file, span, hint));
    }
    throw new SyncRequest();
  }

  private recoverable<T>(production: () => T, sync: () => void): T | undefined {
    try {
      return production();
    } catch (error) {
      if (error instanceof SyncRequest) {
        sync();
        return undefined;
      }
      if (error instanceof ArviaError) {
        if (this.diagnostics.length < MAX_ERRORS) this.diagnostics.push(error.diagnostic);
        sync();
        return undefined;
      }
      throw error;
    }
  }

  private syncToTop(): void {
    for (;;) {
      const t = this.peek();
      if (t.kind === "eof") return;
      if (t.kind === "ident" && TOP_KEYWORDS.has(t.text)) return;
      if (t.kind === "at") return;
      this.lx.skipChar();
    }
  }

  private peek(): Token {
    const mark = this.lx.mark();
    const t = this.lx.next();
    this.lx.reset(mark);
    return t;
  }

  private bump(): Token {
    return this.lx.next();
  }

  private expect(kind: TokenKind, message?: string): Token {
    const t = this.bump();
    if (t.kind !== kind) this.fail(message ?? `expected ${kind}, found ${t.kind}`, t.span);
    return t;
  }

  private expectIdent(message?: string): Token {
    const t = this.bump();
    if (t.kind !== "ident" && t.kind !== "number") {
      this.fail(message ?? `expected identifier, found ${t.kind}`, t.span);
    }
    return t;
  }

  private optionalSemi(): void {
    if (this.peek().kind === "semicolon") this.bump();
  }

  private spanMerge(a: Span, b: Span): Span {
    return { start: a.start, end: b.end, line: a.line, col: a.col };
  }

  parseFile(): ParseResult {
    const items: TopLevelItem[] = [];
    while (this.peek().kind !== "eof") {
      const item = this.recoverable(
        () => this.parseTopLevel(),
        () => this.syncToTop(),
      );
      if (item) items.push(item);
    }
    return { ast: { items }, diagnostics: this.diagnostics };
  }

  private parseTopLevel(): TopLevelItem {
    const t = this.peek();
    if (t.kind === "at") return this.parseAtRule();
    if (t.kind !== "ident") this.fail(`expected top-level declaration`, t.span);
    switch (t.text) {
      case "import":
        return this.parseImport();
      case "token":
        return this.parseToken();
      case "contract":
        return this.parseContract();
      case "theme":
        return this.parseTheme();
      case "var":
        return this.parseVar();
      case "style":
        return this.parseStyle();
      case "component":
        return this.parseComponent();
      case "keyframes":
        return this.parseKeyframes();
      case "global":
        return this.parseGlobal();
      default:
        this.fail(
          `unknown top-level keyword '${t.text}'`,
          t.span,
          "expected import, token, contract, theme, var, style, component, keyframes, or global",
        );
    }
  }

  private parseImport(): ImportDecl {
    const start = this.expectIdent();
    this.expect("lbrace");
    const names: ImportName[] = [];
    while (this.peek().kind !== "rbrace") {
      const nameTok = this.expectIdent();
      let alias: string | null = null;
      let aliasSpan: Span | null = null;
      if (this.peek().kind === "ident" && this.peek().text === "as") {
        this.bump();
        const a = this.expectIdent();
        alias = a.text;
        aliasSpan = a.span;
      }
      names.push({ name: nameTok.text, nameSpan: nameTok.span, alias, aliasSpan });
      if (this.peek().kind === "comma") this.bump();
      else break;
    }
    this.expect("rbrace");
    const fromKw = this.expectIdent();
    if (fromKw.text !== "from") this.fail(`expected 'from'`, fromKw.span);
    const path = this.expect("string");
    this.optionalSemi();
    return {
      kind: "import",
      names,
      from: path.text,
      fromSpan: path.span,
      span: this.spanMerge(start.span, path.span),
    };
  }

  private parseToken(): TokenDecl {
    const start = this.expectIdent();
    const name = this.expectIdent();
    let scale: TokenScale | null = null;
    let modes: string[] | null = null;
    let modesSpan: Span | null = null;
    const entries: TokenEntry[] = [];

    let end: Span;
    if (this.peek().kind === "eq") {
      this.bump();
      scale = this.parseTokenScale();
      end = scale.span;
      this.optionalSemi();
    } else {
      this.expect("lbrace");
      while (this.peek().kind !== "rbrace") {
        if (this.peek().kind === "ident" && this.peek().text === "modes") {
          const m = this.parseModesSugar();
          modes = m.modes;
          modesSpan = m.span;
          continue;
        }
        entries.push(this.parseTokenEntry());
      }
      end = this.expect("rbrace").span;
    }

    return {
      kind: "token",
      name: name.text,
      nameSpan: name.span,
      scale,
      modes,
      modesSpan,
      entries,
      span: this.spanMerge(start.span, end),
    };
  }

  private parseModesSugar(): { modes: string[]; span: Span } {
    const start = this.expectIdent();
    this.expect("colon");
    const modes: string[] = [];
    for (;;) {
      modes.push(this.expectIdent().text);
      if (this.peek().kind === "pipe") {
        this.bump();
        continue;
      }
      break;
    }
    this.optionalSemi();
    return { modes, span: start.span };
  }

  private parseTokenEntry(): TokenEntry {
    const name = this.expectIdent();
    this.expect("eq");
    const value = this.parseValueExpr({ stopOnNewline: true });
    const modeValues: TokenEntry["modeValues"] = [];
    while (this.peek().kind === "at") {
      this.bump();
      const mode = this.expectIdent();
      this.expect("eq");
      const mv = this.parseValueExpr({ stopOnNewline: true });
      modeValues.push({ mode: mode.text, modeSpan: mode.span, value: mv });
    }
    let doc: string | null = null;
    if (this.peek().kind === "ident" && this.peek().text === "doc") {
      this.bump();
      doc = this.expect("string").text;
    }
    this.optionalSemi();
    return {
      name: name.text,
      nameSpan: name.span,
      value,
      modeValues,
      doc,
      span: this.spanMerge(name.span, value.span),
    };
  }

  private parseTokenScale(): TokenScale {
    if (this.peek().kind === "ident" && this.peek().text === "oklch-scale") {
      const start = this.bump();
      this.expect("lparen");
      const fromL = Number(this.expect("number").text);
      this.expect("arrow");
      const toL = Number(this.expect("number").text);
      let hue = 0;
      let steps = 10;
      let chroma: number | undefined;
      while (this.peek().kind === "comma") {
        this.bump();
        if (this.peek().kind === "rparen") break;
        const key = this.expectIdent();
        this.expect("colon");
        const num = Number(this.expect("number").text);
        if (key.text === "hue") hue = num;
        else if (key.text === "steps") steps = num;
        else if (key.text === "chroma") chroma = num;
      }
      const end = this.expect("rparen");
      return {
        kind: "oklch-scale",
        fromL,
        toL,
        hue,
        steps,
        chroma,
        span: this.spanMerge(start.span, end.span),
      };
    }
    if (this.peek().kind === "lbracket") {
      this.bump();
      const values: ValueExpr[] = [];
      while (this.peek().kind !== "rbracket") {
        values.push(this.parseValueExpr({ stopOnNewline: false, stopOnComma: true }));
        if (this.peek().kind === "comma") this.bump();
        else break;
      }
      this.expect("rbracket");
      const asKw = this.expectIdent();
      if (asKw.text !== "as") this.fail(`expected 'as'`, asKw.span);
      this.expect("lbracket");
      const names: string[] = [];
      while (this.peek().kind !== "rbracket") {
        names.push(this.expectIdent().text);
        if (this.peek().kind === "comma") this.bump();
        else break;
      }
      const end = this.expect("rbracket");
      return {
        kind: "enum",
        values,
        names,
        span: this.spanMerge(values[0]?.span ?? asKw.span, end.span),
      };
    }
    // linear: base * [from..to]
    const baseStart = this.peek();
    // Dimension / number only — stop before `*`
    let baseText = "";
    let baseSpan = baseStart.span;
    if (baseStart.kind === "number" || baseStart.kind === "ident") {
      const t = this.bump();
      baseText = t.text;
      baseSpan = t.span;
    } else {
      this.fail(`expected scale base`, baseStart.span);
    }
    const base: ValueExpr = { kind: "raw", text: baseText, span: baseSpan };
    this.expect("star");
    this.expect("lbracket");
    const from = Number(this.expect("number").text);
    if (this.peek().kind === "dot") {
      this.bump();
      if (this.peek().kind === "dot") this.bump();
    }
    const to = Number(this.expect("number").text);
    const end = this.expect("rbracket");
    return { kind: "linear", base, from, to, span: this.spanMerge(base.span, end.span) };
  }

  private parseContract(): ContractDecl {
    const start = this.expectIdent();
    const name = this.expectIdent();
    this.expect("lbrace");
    const slots: ContractSlot[] = [];
    while (this.peek().kind !== "rbrace") {
      const slotName = this.expectIdent();
      this.expect("eq");
      const type = this.parseTypeExpr();
      this.optionalSemi();
      slots.push({
        name: slotName.text,
        nameSpan: slotName.span,
        type,
        span: this.spanMerge(slotName.span, type.span),
      });
    }
    const end = this.expect("rbrace");
    return {
      kind: "contract",
      name: name.text,
      nameSpan: name.span,
      slots,
      span: this.spanMerge(start.span, end.span),
    };
  }

  private parseTheme(): ThemeDecl {
    const start = this.expectIdent();
    const name = this.expectIdent();
    const impl = this.expectIdent();
    if (impl.text !== "implements") this.fail(`expected 'implements'`, impl.span);
    const contract = this.expectIdent();
    this.expect("lbrace");
    const entries: ThemeEntry[] = [];
    while (this.peek().kind !== "rbrace") {
      const entryName = this.expectIdent();
      this.expect("eq");
      const value = this.parseValueExpr({ stopOnNewline: true });
      this.optionalSemi();
      entries.push({
        name: entryName.text,
        nameSpan: entryName.span,
        value,
        span: this.spanMerge(entryName.span, value.span),
      });
    }
    const end = this.expect("rbrace");
    return {
      kind: "theme",
      name: name.text,
      nameSpan: name.span,
      contract: contract.text,
      contractSpan: contract.span,
      entries,
      span: this.spanMerge(start.span, end.span),
    };
  }

  private parseTypeExpr(): TypeExpr {
    const first = this.parseTypeAtom();
    if (this.peek().kind === "pipe") {
      const types = [first];
      while (this.peek().kind === "pipe") {
        this.bump();
        types.push(this.parseTypeAtom());
      }
      return { kind: "union", types, span: this.spanMerge(first.span, types.at(-1)!.span) };
    }
    return first;
  }

  private parseTypeAtom(): TypeExpr {
    this.expect("lt");
    const name = this.expectIdent();
    const end = this.expect("gt");
    return { kind: "css", name: name.text, span: this.spanMerge(name.span, end.span) };
  }

  private parseVar(): VarDecl {
    const start = this.expectIdent();
    const name = this.expectIdent();
    this.expect("eq");
    const type = this.parseTypeExpr();
    let fallback: ValueExpr | null = null;
    if (this.peek().kind === "ident" && this.peek().text === "default") {
      this.bump();
      fallback = this.parseValueExpr({ stopOnNewline: true });
    }
    this.optionalSemi();
    return {
      kind: "var",
      name: name.text,
      nameSpan: name.span,
      type,
      fallback,
      span: this.spanMerge(start.span, (fallback ?? type).span),
    };
  }

  private parseStyle(): StyleDecl {
    const start = this.expectIdent();
    const name = this.expectIdent();
    const { composes, composesSpans } = this.parseComposesClause();
    this.expect("lbrace");
    const body = this.parseStyleBody();
    const end = this.expect("rbrace");
    return {
      kind: "style",
      name: name.text,
      nameSpan: name.span,
      composes,
      composesSpans,
      body,
      span: this.spanMerge(start.span, end.span),
    };
  }

  private parseComposesClause(): { composes: string[]; composesSpans: Span[] } {
    const composes: string[] = [];
    const composesSpans: Span[] = [];
    if (this.peek().kind === "ident" && this.peek().text === "composes") {
      this.bump();
      for (;;) {
        const c = this.expectIdent();
        composes.push(c.text);
        composesSpans.push(c.span);
        if (this.peek().kind === "comma") {
          this.bump();
          continue;
        }
        break;
      }
    }
    return { composes, composesSpans };
  }

  private parseStyleBody(): StyleBodyItem[] {
    const items: StyleBodyItem[] = [];
    while (this.peek().kind !== "rbrace" && this.peek().kind !== "eof") {
      const item = this.recoverable(
        () => this.parseStyleBodyItem(),
        () => {
          while (this.peek().kind !== "rbrace" && this.peek().kind !== "eof") {
            if (this.peek().kind === "semicolon") {
              this.bump();
              return;
            }
            if (
              this.peek().kind === "ident" ||
              this.peek().kind === "amp" ||
              this.peek().kind === "at" ||
              this.peek().kind === "dollar"
            )
              return;
            this.bump();
          }
        },
      );
      if (item) items.push(item);
    }
    return items;
  }

  private parseStyleBodyItem(): StyleBodyItem {
    const t = this.peek();
    if (t.kind === "amp") return this.parseNest(false);
    if (isSelectorPrefixStart(t)) return this.parsePrefixedNest(false);
    if (t.kind === "dollar") return this.parseContext();
    if (t.kind === "at") return this.parseAtRule();
    if (t.kind === "ident") {
      if (t.text === "raw") return this.parseRaw();
      return this.parseDecl();
    }
    this.fail(`unexpected token in style body`, t.span);
  }

  private parseDecl(): Declaration {
    const prop = this.expectIdent();
    this.expect("colon");
    const value = this.parseValueExpr({ stopOnNewline: true });
    this.optionalSemi();
    return {
      kind: "decl",
      property: prop.text,
      propertySpan: prop.span,
      value,
      span: this.spanMerge(prop.span, value.span),
    };
  }

  /** `[data-open=true] & { … }` / `.parent &:hover { … }` */
  private parsePrefixedNest(allowSlots: boolean): NestBlock {
    const prefixTok = this.lx.rawNestPrefix();
    return this.parseNest(allowSlots, {
      prefix: normalizeNestPrefix(prefixTok.text),
      prefixSpan: prefixTok.span,
    });
  }

  private parseNest(
    allowSlots: boolean,
    prefixed?: { prefix: string; prefixSpan: Span },
  ): NestBlock {
    const amp = this.expect("amp");
    const prefix = prefixed?.prefix ?? "";
    const prefixSpan = prefixed?.prefixSpan ?? amp.span;
    let suffix = "";
    let suffixSpan = amp.span;
    if (this.peek().kind !== "lbrace") {
      // Preserve a leading space after `&` so `& .child` (descendant) is
      // distinguishable from `&.child` (same-element class).
      const sel = this.lx.rawNestSuffix();
      suffix = sel.text;
      suffixSpan = sel.span;
    }
    this.expect("lbrace");
    const body: StyleBodyItem[] = [];
    const slots: SlotBlock[] = [];
    while (this.peek().kind !== "rbrace") {
      if (allowSlots && this.peek().kind === "ident") {
        const mark = this.lx.mark();
        const id = this.bump();
        if (this.peek().kind === "lbrace") {
          this.bump();
          const slotBody = this.parseStyleBody();
          const end = this.expect("rbrace");
          slots.push({
            kind: "slotblock",
            name: id.text,
            nameSpan: id.span,
            body: slotBody,
            span: this.spanMerge(id.span, end.span),
          });
          continue;
        }
        this.lx.reset(mark);
      }
      body.push(this.parseStyleBodyItem());
    }
    const end = this.expect("rbrace");
    return {
      kind: "nest",
      prefix,
      prefixSpan,
      suffix,
      suffixSpan,
      body,
      slots,
      span: this.spanMerge(prefixed?.prefixSpan ?? amp.span, end.span),
    };
  }

  private parseContext(): ContextBlock {
    const start = this.expect("dollar");
    this.expect("lbrace");
    const first = this.expectIdent();
    const path = [first.text];
    let refSpan = first.span;
    while (this.peek().kind === "dot") {
      this.bump();
      const p = this.expectIdent();
      path.push(p.text);
      refSpan = this.spanMerge(first.span, p.span);
    }
    this.expect("rbrace");
    const middleTok = this.lx.rawContextMiddle();
    this.expect("amp");
    this.expect("lbrace");
    const body = this.parseStyleBody();
    const end = this.expect("rbrace");
    return {
      kind: "context",
      refPath: path,
      refSpan,
      // Drop leading trivia (`${card} :hover &` → `:hover `) but keep a
      // whitespace-only middle as the descendant combinator (`${card} &`).
      middle: normalizeContextMiddle(middleTok.text),
      middleSpan: middleTok.span,
      body,
      span: this.spanMerge(start.span, end.span),
    };
  }

  private parseRaw(): RawBlock {
    const start = this.expectIdent();
    this.expect("lbrace");
    const cssTok = this.lx.rawBlockBody();
    const end = this.expect("rbrace");
    return { kind: "raw", css: cssTok.text.trim(), span: this.spanMerge(start.span, end.span) };
  }

  private parseComponent(): ComponentDecl {
    const start = this.expectIdent();
    const name = this.expectIdent();
    this.expect("lbrace");
    const items: ComponentItem[] = [];
    while (this.peek().kind !== "rbrace") {
      const item = this.recoverable(
        () => this.parseComponentItem(),
        () => {
          while (this.peek().kind !== "rbrace" && this.peek().kind !== "eof") {
            if (this.peek().kind === "semicolon") {
              this.bump();
              return;
            }
            if (
              this.peek().kind === "ident" ||
              this.peek().kind === "amp" ||
              this.peek().kind === "at"
            )
              return;
            this.bump();
          }
        },
      );
      if (item) items.push(item);
    }
    const end = this.expect("rbrace");
    return {
      kind: "component",
      name: name.text,
      nameSpan: name.span,
      items,
      span: this.spanMerge(start.span, end.span),
    };
  }

  private parseComponentItem(): ComponentItem {
    const t = this.peek();
    if (t.kind === "amp") return this.parseNest(true);
    if (isSelectorPrefixStart(t)) return this.parsePrefixedNest(true);
    if (t.kind === "dollar") return this.parseContext();
    if (t.kind === "at") return this.parseAtRule();
    if (t.kind !== "ident") this.fail(`unexpected in component`, t.span);

    switch (t.text) {
      case "base":
        return this.parseBase();
      case "variant":
        return this.parseVariant();
      case "when":
        return this.parseWhen();
      case "slot":
        return this.parseSlotDecl();
      case "tokens":
        return this.parseLocalTokens();
      case "raw":
        return this.parseRaw();
      default: {
        const mark = this.lx.mark();
        const id = this.bump();
        if (this.peek().kind === "lbrace") {
          this.bump();
          const body = this.parseStyleBody();
          const end = this.expect("rbrace");
          return {
            kind: "slotblock",
            name: id.text,
            nameSpan: id.span,
            body,
            span: this.spanMerge(id.span, end.span),
          };
        }
        this.lx.reset(mark);
        return this.parseDecl();
      }
    }
  }

  private parseBase(): BaseBlock {
    const start = this.expectIdent();
    const { composes, composesSpans } = this.parseComposesClause();
    this.expect("lbrace");
    const body = this.parseComponentBody();
    const end = this.expect("rbrace");
    return {
      kind: "base",
      composes,
      composesSpans,
      body,
      span: this.spanMerge(start.span, end.span),
    };
  }

  private parseComponentBody(): ComponentBodyItem[] {
    const items: ComponentBodyItem[] = [];
    while (this.peek().kind !== "rbrace" && this.peek().kind !== "eof") {
      items.push(this.parseComponentBodyItem());
    }
    return items;
  }

  private parseComponentBodyItem(): ComponentBodyItem {
    const t = this.peek();
    if (t.kind === "amp") return this.parseNest(true);
    if (isSelectorPrefixStart(t)) return this.parsePrefixedNest(true);
    if (t.kind === "dollar") return this.parseContext();
    if (t.kind === "at") return this.parseAtRule();
    if (t.kind === "ident") {
      if (t.text === "raw") return this.parseRaw();
      const mark = this.lx.mark();
      const id = this.bump();
      if (this.peek().kind === "lbrace") {
        this.bump();
        const body = this.parseStyleBody();
        const end = this.expect("rbrace");
        return {
          kind: "slotblock",
          name: id.text,
          nameSpan: id.span,
          body,
          span: this.spanMerge(id.span, end.span),
        };
      }
      this.lx.reset(mark);
      return this.parseDecl();
    }
    this.fail(`unexpected in component body`, t.span);
  }

  private parseSlotDecl(): SlotDeclBlock {
    const start = this.expectIdent();
    const name = this.expectIdent();
    this.expect("lbrace");
    const body = this.parseStyleBody();
    const end = this.expect("rbrace");
    return {
      kind: "slot",
      name: name.text,
      nameSpan: name.span,
      body,
      span: this.spanMerge(start.span, end.span),
    };
  }

  private parseVariant(): VariantBlock {
    const start = this.expectIdent();
    const name = this.expectIdent();
    let defaultArm: string | null = null;
    let defaultSpan: Span | null = null;
    if (this.peek().kind === "colon") {
      this.bump();
      const d = this.expectIdent();
      defaultArm = d.text;
      defaultSpan = d.span;
    }
    this.expect("lbrace");
    const arms: VariantArm[] = [];
    while (this.peek().kind !== "rbrace") {
      const armName = this.expectIdent();
      this.expect("lbrace");
      const body = this.parseComponentBody();
      const end = this.expect("rbrace");
      arms.push({
        name: armName.text,
        nameSpan: armName.span,
        body,
        span: this.spanMerge(armName.span, end.span),
      });
    }
    const end = this.expect("rbrace");
    return {
      kind: "variant",
      name: name.text,
      nameSpan: name.span,
      defaultArm,
      defaultSpan,
      arms,
      span: this.spanMerge(start.span, end.span),
    };
  }

  private parseWhen(): WhenBlock {
    const start = this.expectIdent();
    const conditions: WhenCondition[] = [];
    for (;;) {
      const variant = this.expectIdent();
      this.expect("eqeq");
      const value = this.expectIdent();
      conditions.push({
        variant: variant.text,
        variantSpan: variant.span,
        value: value.text,
        valueSpan: value.span,
      });
      if (this.peek().kind === "andand") {
        this.bump();
        continue;
      }
      break;
    }
    this.expect("lbrace");
    const body = this.parseComponentBody();
    const end = this.expect("rbrace");
    return { kind: "when", conditions, body, span: this.spanMerge(start.span, end.span) };
  }

  private parseLocalTokens(): LocalTokensBlock {
    const start = this.expectIdent();
    this.expect("lbrace");
    const entries: TokenEntry[] = [];
    while (this.peek().kind !== "rbrace") {
      const mark = this.lx.mark();
      const name = this.expectIdent();
      if (this.peek().kind === "lbrace") {
        this.bump();
        while (this.peek().kind !== "rbrace") {
          const e = this.parseTokenEntry();
          entries.push({ ...e, name: `${name.text}.${e.name}` });
        }
        this.expect("rbrace");
      } else {
        this.lx.reset(mark);
        entries.push(this.parseTokenEntry());
      }
    }
    const end = this.expect("rbrace");
    return { kind: "tokens", entries, span: this.spanMerge(start.span, end.span) };
  }

  private parseKeyframes(): KeyframesDecl {
    const start = this.expectIdent();
    const name = this.expectIdent();
    this.expect("lbrace");
    const steps: KeyframeStep[] = [];
    while (this.peek().kind !== "rbrace") {
      const offset = this.expectIdent();
      this.expect("lbrace");
      const decls: Declaration[] = [];
      while (this.peek().kind !== "rbrace") decls.push(this.parseDecl());
      const end = this.expect("rbrace");
      steps.push({
        offset: offset.text,
        offsetSpan: offset.span,
        decls,
        span: this.spanMerge(offset.span, end.span),
      });
    }
    const end = this.expect("rbrace");
    return {
      kind: "keyframes",
      name: name.text,
      nameSpan: name.span,
      steps,
      span: this.spanMerge(start.span, end.span),
    };
  }

  private parseGlobal(): GlobalDecl {
    const start = this.expectIdent();
    const selector = this.expect("string");
    this.expect("lbrace");
    const body = this.parseStyleBody();
    const end = this.expect("rbrace");
    return {
      kind: "global",
      selector: selector.text,
      selectorSpan: selector.span,
      body,
      span: this.spanMerge(start.span, end.span),
    };
  }

  private parseAtRule(): AtRule {
    const at = this.expect("at");
    const name = this.expectIdent();
    const preludeTok = this.lx.rawPrelude();
    let body: AtRuleBody | null = null;
    let endSpan = preludeTok.span;
    if (this.peek().kind === "lbrace") {
      this.bump();
      body = this.parseAtRuleBody();
      endSpan = this.expect("rbrace").span;
    } else {
      this.optionalSemi();
    }
    return {
      kind: "atrule",
      name: name.text,
      nameSpan: name.span,
      prelude: preludeTok.text,
      preludeSpan: preludeTok.text ? preludeTok.span : null,
      body,
      span: this.spanMerge(at.span, endSpan),
    };
  }

  private parseAtRuleBody(): AtRuleBody {
    const decls: Declaration[] = [];
    const rules: RawRule[] = [];
    const atRules: AtRule[] = [];
    const items: (ComponentDecl | StyleDecl)[] = [];
    const styleItems: StyleBodyItem[] = [];

    while (this.peek().kind !== "rbrace" && this.peek().kind !== "eof") {
      const t = this.peek();
      if (t.kind === "at") {
        atRules.push(this.parseAtRule());
        continue;
      }
      if (t.kind === "ident" && (t.text === "component" || t.text === "style")) {
        if (t.text === "component") items.push(this.parseComponent());
        else items.push(this.parseStyle());
        continue;
      }
      const delim = this.lx.peekBlockDelimiter();
      if (delim === "{") {
        const sel = this.lx.rawSelector();
        this.expect("lbrace");
        const nested = this.parseAtRuleBody();
        const end = this.expect("rbrace");
        rules.push({
          selector: sel.text,
          selectorSpan: sel.span,
          body: nested,
          span: this.spanMerge(sel.span, end.span),
        });
        continue;
      }
      if (t.kind === "ident") {
        decls.push(this.parseDecl());
        continue;
      }
      this.bump();
    }
    return { decls, rules, atRules, items, styleItems };
  }

  private parseValueExpr(opts: { stopOnNewline: boolean; stopOnComma?: boolean }): ValueExpr {
    const left = this.parseValuePrimary(opts);
    if (this.peek().kind === "ident" && this.peek().text === "or") {
      this.bump();
      const right = this.parseValueExpr(opts);
      return { kind: "or", left, right, span: this.spanMerge(left.span, right.span) };
    }
    return left;
  }

  private parseValuePrimary(opts: { stopOnNewline: boolean; stopOnComma?: boolean }): ValueExpr {
    const t = this.peek();
    if (t.kind === "ident" || t.kind === "number") {
      const mark = this.lx.mark();
      const first = this.bump();
      if (this.peek().kind === "dot") {
        // Decimal number: `0.5` — not a token path
        if (first.kind === "number") {
          const afterDot = this.lx.mark();
          this.bump(); // .
          if (this.peek().kind === "number") {
            const frac = this.bump();
            const text = `${first.text}.${frac.text}`;
            const next = this.peek();
            const ends =
              next.kind === "semicolon" ||
              next.kind === "rbrace" ||
              next.kind === "comma" ||
              next.kind === "rparen" ||
              next.kind === "rbracket" ||
              next.kind === "eof" ||
              next.kind === "at" ||
              (next.kind === "ident" &&
                (next.text === "or" || next.text === "doc" || next.text === "default"));
            if (ends) {
              return {
                kind: "raw",
                text,
                span: this.spanMerge(first.span, frac.span),
              };
            }
          }
          this.lx.reset(afterDot);
          this.lx.reset(mark);
        } else {
          const path = [first.text];
          let endSpan = first.span;
          while (this.peek().kind === "dot") {
            this.bump();
            const part = this.expectIdent();
            if (this.peek().kind === "lparen") {
              this.bump();
              const args: ValueExpr[] = [];
              while (this.peek().kind !== "rparen") {
                args.push(this.parseValueExpr({ stopOnNewline: false }));
                if (this.peek().kind === "comma") this.bump();
                else break;
              }
              const end = this.expect("rparen");
              return {
                kind: "call",
                name: part.text,
                args,
                callee: { kind: "ref", path, span: this.spanMerge(first.span, endSpan) },
                span: this.spanMerge(first.span, end.span),
              };
            }
            path.push(part.text);
            endSpan = part.span;
          }
          const next = this.peek();
          const ends =
            next.kind === "semicolon" ||
            next.kind === "rbrace" ||
            next.kind === "comma" ||
            next.kind === "rparen" ||
            next.kind === "rbracket" ||
            next.kind === "eof" ||
            next.kind === "at" ||
            (next.kind === "ident" &&
              (next.text === "or" || next.text === "doc" || next.text === "default"));
          if (ends) return { kind: "ref", path, span: this.spanMerge(first.span, endSpan) };
        }
      } else if (/^[A-Z]/.test(first.text)) {
        const next = this.peek();
        if (
          next.kind === "semicolon" ||
          next.kind === "rbrace" ||
          next.kind === "eof" ||
          (next.kind === "ident" && next.text === "or")
        ) {
          return { kind: "ref", path: [first.text], span: first.span };
        }
      }
      this.lx.reset(mark);
    }
    const raw = this.lx.rawValue({
      stopOnNewline: opts.stopOnNewline,
      stopOnComma: opts.stopOnComma,
      stopBeforeDoc: true,
    });
    return { kind: "raw", text: raw.text, span: raw.span };
  }
}

/** Context `middle`: strip leading trivia, keep whitespace-only as descendant. */
function normalizeContextMiddle(text: string): string {
  if (/^\s*$/.test(text)) return text.length > 0 ? " " : "";
  return text.replace(/^\s+/, "");
}

/**
 * Nest prefix before `&`: strip leading trivia, keep trailing space so
 * `[data-open=true] &` stays a descendant combinator.
 */
function normalizeNestPrefix(text: string): string {
  return text.replace(/^\s+/, "");
}

/** Tokens that can start a Sass-style `[sel] &` / `.parent &` nest. */
function isSelectorPrefixStart(t: Token): boolean {
  return (
    t.kind === "lbracket" ||
    t.kind === "dot" ||
    t.kind === "colon" ||
    t.kind === "star" ||
    t.kind === "plus" ||
    t.kind === "gt" ||
    t.kind === "lparen"
  );
}
