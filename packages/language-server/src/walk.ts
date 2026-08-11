import type {
  ArviaFile,
  AtRule,
  AtRuleBody,
  ComponentBodyItem,
  ComponentDecl,
  Declaration,
  Span,
  StyleBodyItem,
  StyleDecl,
  TokenEntry,
  ValueExpr,
} from "@arviahq/compiler";

export interface DeclVisit {
  decl: Declaration;
  component: ComponentDecl | null;
}

export interface EntryVisit {
  entry: TokenEntry;
  /** Token group name: the `token <name> { ... }` name, or the first segment
   *  of a dotted local-tokens entry (`color.accent` → `color`). */
  groupName: string;
  owner: "theme" | "component";
  component: ComponentDecl | null;
}

export interface ValueVisit {
  value: ValueExpr;
  component: ComponentDecl | null;
}

export interface ComposeVisit {
  name: string;
  span: Span;
  component: ComponentDecl | null;
}

/** Every CSS declaration in the file, with its owning component (if any). */
export function walkDeclarations(ast: ArviaFile): DeclVisit[] {
  const out: DeclVisit[] = [];

  const visitAtRuleBody = (body: AtRuleBody, component: ComponentDecl | null) => {
    for (const decl of body.decls) out.push({ decl, component });
    for (const rule of body.rules) visitAtRuleBody(rule.body, component);
    for (const nested of body.atRules) visitAtRule(nested, component);
    for (const item of body.items) {
      if (item.kind === "component") visitComponent(item);
      else visitStyleBody(item.body, null);
    }
    visitStyleBody(body.styleItems, component);
  };
  const visitAtRule = (atRule: AtRule, component: ComponentDecl | null) => {
    if (atRule.body) visitAtRuleBody(atRule.body, component);
  };
  const visitStyleBody = (items: StyleBodyItem[], component: ComponentDecl | null) => {
    for (const item of items) {
      switch (item.kind) {
        case "decl":
          out.push({ decl: item, component });
          break;
        case "nest":
          visitStyleBody(item.body, component);
          for (const slot of item.slots) visitStyleBody(slot.body, component);
          break;
        case "context":
          visitStyleBody(item.body, component);
          break;
        case "atrule":
          visitAtRule(item, component);
          break;
        default:
          break;
      }
    }
  };
  const visitComponentBody = (items: ComponentBodyItem[], component: ComponentDecl | null) => {
    for (const item of items) {
      switch (item.kind) {
        case "decl":
          out.push({ decl: item, component });
          break;
        case "nest":
          visitStyleBody(item.body, component);
          for (const slot of item.slots) visitStyleBody(slot.body, component);
          break;
        case "context":
          visitStyleBody(item.body, component);
          break;
        case "slotblock":
          visitStyleBody(item.body, component);
          break;
        case "atrule":
          visitAtRule(item, component);
          break;
        default:
          break;
      }
    }
  };
  const visitComponent = (component: ComponentDecl) => {
    for (const item of component.items) {
      switch (item.kind) {
        case "decl":
          out.push({ decl: item, component });
          break;
        case "nest":
          visitStyleBody(item.body, component);
          for (const slot of item.slots) visitStyleBody(slot.body, component);
          break;
        case "context":
          visitStyleBody(item.body, component);
          break;
        case "slotblock":
          visitStyleBody(item.body, component);
          break;
        case "atrule":
          visitAtRule(item, component);
          break;
        case "base":
          visitComponentBody(item.body, component);
          break;
        case "slot":
          visitStyleBody(item.body, component);
          break;
        case "variant":
          for (const arm of item.arms) visitComponentBody(arm.body, component);
          break;
        case "when":
          visitComponentBody(item.body, component);
          break;
        case "tokens":
          break;
        default:
          break;
      }
    }
  };
  const visitStyleDecl = (style: StyleDecl) => visitStyleBody(style.body, null);

  for (const top of ast.items) {
    switch (top.kind) {
      case "global":
        visitStyleBody(top.body, null);
        break;
      case "atrule":
        visitAtRule(top, null);
        break;
      case "style":
        visitStyleDecl(top);
        break;
      case "component":
        visitComponent(top);
        break;
      case "keyframes":
        for (const step of top.steps)
          for (const decl of step.decls) out.push({ decl, component: null });
        break;
      default:
        break;
    }
  }
  return out;
}

/** Every token entry (top-level `token` groups + component-local `tokens`
 *  blocks, incl. mode overrides). */
export function walkTokenEntries(ast: ArviaFile): EntryVisit[] {
  const out: EntryVisit[] = [];
  for (const top of ast.items) {
    if (top.kind === "token") {
      for (const entry of top.entries) {
        out.push({ entry, groupName: top.name, owner: "theme", component: null });
      }
    }
    if (top.kind === "component") {
      for (const item of top.items) {
        if (item.kind !== "tokens") continue;
        for (const entry of item.entries) {
          const dot = entry.name.indexOf(".");
          const groupName = dot === -1 ? "local" : entry.name.slice(0, dot);
          out.push({ entry, groupName, owner: "component", component: top });
        }
      }
    }
  }
  return out;
}

/** Every value expression in the file (declaration values, token entry
 *  values/mode overrides, theme entry values, var fallbacks) — the surface
 *  for token-ref resolution, color swatches, and inlay hints. */
export function walkValues(ast: ArviaFile): ValueVisit[] {
  const out: ValueVisit[] = [];
  for (const { decl, component } of walkDeclarations(ast))
    out.push({ value: decl.value, component });
  for (const { entry, component } of walkTokenEntries(ast)) {
    out.push({ value: entry.value, component });
    for (const mv of entry.modeValues) out.push({ value: mv.value, component });
  }
  for (const top of ast.items) {
    if (top.kind === "theme") {
      for (const entry of top.entries) out.push({ value: entry.value, component: null });
    }
    if (top.kind === "var" && top.fallback) {
      out.push({ value: top.fallback, component: null });
    }
  }
  return out;
}

/** Every `composes` target across `style` and component `base` blocks. */
export function walkComposes(ast: ArviaFile): ComposeVisit[] {
  const out: ComposeVisit[] = [];
  for (const top of ast.items) {
    if (top.kind === "style") {
      top.composes.forEach((name, i) => {
        out.push({ name, span: top.composesSpans[i] ?? top.nameSpan, component: null });
      });
    }
    if (top.kind === "component") {
      for (const item of top.items) {
        if (item.kind !== "base") continue;
        item.composes.forEach((name, i) => {
          out.push({ name, span: item.composesSpans[i] ?? top.nameSpan, component: top });
        });
      }
    }
  }
  return out;
}

export function findComponent(ast: ArviaFile, name: string): ComponentDecl | null {
  for (const item of ast.items) {
    if (item.kind === "component" && item.name === name) return item;
  }
  return null;
}

export function findStyle(ast: ArviaFile, name: string): StyleDecl | null {
  for (const item of ast.items) {
    if (item.kind === "style" && item.name === name) return item;
  }
  return null;
}
