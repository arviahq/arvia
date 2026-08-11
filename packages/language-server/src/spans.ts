import type {
  ArviaFile,
  AtRule,
  AtRuleBody,
  ComponentBodyItem,
  ComponentItem,
  Declaration,
  Span,
  StyleBodyItem,
  TokenEntry,
  ValueExpr,
} from "@arviahq/compiler";
import { refsInValue } from "./value-expr.js";

/**
 * Visits every spanned node in nesting order (parents before children).
 * `foldable` marks brace-bodied nodes — the folding provider's input;
 * selection ranges use all spans.
 */
export function visitSpans(ast: ArviaFile, visit: (span: Span, foldable: boolean) => void): void {
  const value = (v: ValueExpr) => {
    visit(v.span, false);
    for (const ref of refsInValue(v)) visit(ref.span, false);
  };
  const tokenEntry = (entry: TokenEntry) => {
    visit(entry.span, false);
    value(entry.value);
    for (const mv of entry.modeValues) value(mv.value);
  };
  const decl = (d: Declaration) => {
    visit(d.span, false);
    value(d.value);
  };
  const atRuleBody = (b: AtRuleBody) => {
    for (const d of b.decls) decl(d);
    for (const rule of b.rules) {
      visit(rule.span, true);
      atRuleBody(rule.body);
    }
    for (const nested of b.atRules) atRule(nested);
    for (const item of b.items) {
      if (item.kind === "component") componentDecl(item);
      else {
        visit(item.span, true);
        styleBody(item.body);
      }
    }
    styleBody(b.styleItems);
  };
  const atRule = (a: AtRule) => {
    visit(a.span, true);
    if (a.body) atRuleBody(a.body);
  };
  const styleBody = (items: StyleBodyItem[]) => {
    for (const item of items) {
      switch (item.kind) {
        case "decl":
          decl(item);
          break;
        case "nest":
          visit(item.span, true);
          styleBody(item.body);
          for (const slot of item.slots) {
            visit(slot.span, true);
            styleBody(slot.body);
          }
          break;
        case "context":
          visit(item.span, true);
          styleBody(item.body);
          break;
        case "atrule":
          atRule(item);
          break;
        case "raw":
          visit(item.span, false);
          break;
      }
    }
  };
  const componentBody = (items: ComponentBodyItem[]) => {
    for (const item of items) {
      switch (item.kind) {
        case "decl":
          decl(item);
          break;
        case "nest":
          visit(item.span, true);
          styleBody(item.body);
          for (const slot of item.slots) {
            visit(slot.span, true);
            styleBody(slot.body);
          }
          break;
        case "context":
          visit(item.span, true);
          styleBody(item.body);
          break;
        case "slotblock":
          visit(item.span, true);
          styleBody(item.body);
          break;
        case "atrule":
          atRule(item);
          break;
        case "raw":
          visit(item.span, false);
          break;
      }
    }
  };
  const componentItem = (item: ComponentItem) => {
    switch (item.kind) {
      case "decl":
        decl(item);
        break;
      case "nest":
        visit(item.span, true);
        styleBody(item.body);
        for (const slot of item.slots) {
          visit(slot.span, true);
          styleBody(slot.body);
        }
        break;
      case "context":
        visit(item.span, true);
        styleBody(item.body);
        break;
      case "slotblock":
        visit(item.span, true);
        styleBody(item.body);
        break;
      case "atrule":
        atRule(item);
        break;
      case "raw":
        visit(item.span, false);
        break;
      case "base":
        visit(item.span, true);
        componentBody(item.body);
        break;
      case "slot":
        visit(item.span, true);
        styleBody(item.body);
        break;
      case "variant":
        visit(item.span, true);
        for (const arm of item.arms) {
          visit(arm.span, true);
          componentBody(arm.body);
        }
        break;
      case "when":
        visit(item.span, true);
        componentBody(item.body);
        break;
      case "tokens":
        visit(item.span, true);
        for (const entry of item.entries) tokenEntry(entry);
        break;
    }
  };

  const componentDecl = (item: Extract<ArviaFile["items"][number], { kind: "component" }>) => {
    visit(item.span, true);
    for (const ci of item.items) componentItem(ci);
  };

  for (const item of ast.items) {
    switch (item.kind) {
      case "token":
        visit(item.span, true);
        for (const entry of item.entries) tokenEntry(entry);
        break;
      case "theme":
        visit(item.span, true);
        for (const entry of item.entries) {
          visit(entry.span, false);
          value(entry.value);
        }
        break;
      case "var":
        visit(item.span, false);
        if (item.fallback) value(item.fallback);
        break;
      case "contract":
        visit(item.span, true);
        for (const slot of item.slots) visit(slot.span, false);
        break;
      case "global":
        visit(item.span, true);
        styleBody(item.body);
        break;
      case "atrule":
        atRule(item);
        break;
      case "style":
        visit(item.span, true);
        styleBody(item.body);
        break;
      case "component":
        componentDecl(item);
        break;
      case "keyframes":
        visit(item.span, true);
        for (const step of item.steps) {
          visit(step.span, true);
          for (const d of step.decls) decl(d);
        }
        break;
      case "import":
        visit(item.span, false);
        break;
    }
  }
}

/** All spans containing `offset`, outermost first (walk order is nesting
 *  order), deduplicated. */
export function spanPathAt(ast: ArviaFile, offset: number): Span[] {
  const path: Span[] = [];
  visitSpans(ast, (span) => {
    if (offset < span.start || offset > span.end) return;
    const last = path[path.length - 1];
    if (last && last.start === span.start && last.end === span.end) return;
    path.push(span);
  });
  return path;
}
