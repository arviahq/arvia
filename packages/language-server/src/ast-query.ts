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
  VariantArm,
  VariantBlock,
} from "@arviahq/compiler";
import { refAtOffset } from "./value-expr.js";

export type AstTarget =
  | { kind: "token-ref"; path: string[]; span: Span; component: ComponentDecl | null }
  | {
      kind: "token-entry";
      entry: TokenEntry;
      groupName: string;
      span: Span;
      owner: "theme" | "component";
      component: ComponentDecl | null;
    }
  | { kind: "component-name"; component: ComponentDecl }
  | { kind: "style-name"; style: StyleDecl }
  | { kind: "compose-ref"; name: string; span: Span }
  | { kind: "variant-name"; component: ComponentDecl; variant: VariantBlock }
  | {
      kind: "variant-arm-name";
      component: ComponentDecl;
      variant: VariantBlock;
      arm: VariantArm;
    }
  | { kind: "slot-name"; component: ComponentDecl; name: string; span: Span }
  | { kind: "css-property"; name: string; span: Span };

const inSpan = (offset: number, span: Span) => offset >= span.start && offset < span.end;
/** Name spans are hit-tested inclusively so a cursor at the end still matches. */
const onSpan = (offset: number, span: Span) => offset >= span.start && offset <= span.end;

export function nodeAtOffset(ast: ArviaFile, offset: number): AstTarget | null {
  for (const item of ast.items) {
    if (!inSpan(offset, item.span) && !onSpan(offset, item.span)) continue;
    switch (item.kind) {
      case "token": {
        for (const entry of item.entries) {
          const hit = tokenEntryTarget(entry, offset, item.name, "theme", null);
          if (hit) return hit;
        }
        break;
      }
      case "theme": {
        for (const entry of item.entries) {
          const hit = valueTarget(entry.value, offset, null);
          if (hit) return hit;
        }
        break;
      }
      case "var": {
        if (item.fallback) {
          const hit = valueTarget(item.fallback, offset, null);
          if (hit) return hit;
        }
        break;
      }
      case "style": {
        if (onSpan(offset, item.nameSpan)) return { kind: "style-name", style: item };
        const composeHit = composeTarget(item.composes, item.composesSpans, offset);
        if (composeHit) return composeHit;
        const hit = styleBodyTarget(item.body, offset, null);
        if (hit) return hit;
        break;
      }
      case "component": {
        const hit = componentTarget(item, offset);
        if (hit) return hit;
        break;
      }
      case "keyframes": {
        for (const step of item.steps) {
          for (const decl of step.decls) {
            const hit = declTarget(decl, offset, null);
            if (hit) return hit;
          }
        }
        break;
      }
      case "global": {
        const hit = styleBodyTarget(item.body, offset, null);
        if (hit) return hit;
        break;
      }
      case "atrule": {
        const hit = atRuleTarget(item, offset, null);
        if (hit) return hit;
        break;
      }
      default:
        break;
    }
  }
  return null;
}

function composeTarget(names: string[], spans: Span[], offset: number): AstTarget | null {
  for (let i = 0; i < names.length; i++) {
    const span = spans[i];
    if (span && onSpan(offset, span)) return { kind: "compose-ref", name: names[i]!, span };
  }
  return null;
}

function componentTarget(component: ComponentDecl, offset: number): AstTarget | null {
  if (onSpan(offset, component.nameSpan)) return { kind: "component-name", component };

  for (const item of component.items) {
    switch (item.kind) {
      case "decl": {
        const hit = declTarget(item, offset, component);
        if (hit) return hit;
        break;
      }
      case "nest": {
        const hit = styleBodyTarget(item.body, offset, component);
        if (hit) return hit;
        const slotHit = nestSlotsTarget(item.slots, offset, component);
        if (slotHit) return slotHit;
        break;
      }
      case "context": {
        const hit = styleBodyTarget(item.body, offset, component);
        if (hit) return hit;
        break;
      }
      case "slotblock": {
        if (onSpan(offset, item.nameSpan)) {
          return { kind: "slot-name", component, name: item.name, span: item.nameSpan };
        }
        const hit = styleBodyTarget(item.body, offset, component);
        if (hit) return hit;
        break;
      }
      case "atrule": {
        const hit = atRuleTarget(item, offset, component);
        if (hit) return hit;
        break;
      }
      case "raw":
        break;
      case "base": {
        const composeHit = composeTarget(item.composes, item.composesSpans, offset);
        if (composeHit) return composeHit;
        const hit = componentBodyTarget(item.body, offset, component);
        if (hit) return hit;
        break;
      }
      case "slot": {
        if (onSpan(offset, item.nameSpan)) {
          return { kind: "slot-name", component, name: item.name, span: item.nameSpan };
        }
        const hit = styleBodyTarget(item.body, offset, component);
        if (hit) return hit;
        break;
      }
      case "variant": {
        if (onSpan(offset, item.nameSpan))
          return { kind: "variant-name", component, variant: item };
        if (item.defaultSpan && onSpan(offset, item.defaultSpan)) {
          const arm = item.arms.find((a) => a.name === item.defaultArm);
          if (arm) return { kind: "variant-arm-name", component, variant: item, arm };
        }
        for (const arm of item.arms) {
          if (onSpan(offset, arm.nameSpan)) {
            return { kind: "variant-arm-name", component, variant: item, arm };
          }
          const hit = componentBodyTarget(arm.body, offset, component);
          if (hit) return hit;
        }
        break;
      }
      case "when": {
        for (const condition of item.conditions) {
          if (onSpan(offset, condition.variantSpan)) {
            const variant = findVariant(component, condition.variant);
            if (variant) return { kind: "variant-name", component, variant };
          }
          if (onSpan(offset, condition.valueSpan)) {
            const variant = findVariant(component, condition.variant);
            const arm = variant?.arms.find((a) => a.name === condition.value);
            if (variant && arm) return { kind: "variant-arm-name", component, variant, arm };
          }
        }
        const hit = componentBodyTarget(item.body, offset, component);
        if (hit) return hit;
        break;
      }
      case "tokens": {
        for (const entry of item.entries) {
          const dot = entry.name.indexOf(".");
          const groupName = dot === -1 ? "local" : entry.name.slice(0, dot);
          const hit = tokenEntryTarget(entry, offset, groupName, "component", component);
          if (hit) return hit;
        }
        break;
      }
    }
  }
  return null;
}

function nestSlotsTarget(
  slots: { name: string; nameSpan: Span; body: StyleBodyItem[] }[],
  offset: number,
  component: ComponentDecl,
): AstTarget | null {
  for (const slot of slots) {
    if (onSpan(offset, slot.nameSpan)) {
      return { kind: "slot-name", component, name: slot.name, span: slot.nameSpan };
    }
    const hit = styleBodyTarget(slot.body, offset, component);
    if (hit) return hit;
  }
  return null;
}

function tokenEntryTarget(
  entry: TokenEntry,
  offset: number,
  groupName: string,
  owner: "theme" | "component",
  component: ComponentDecl | null,
): AstTarget | null {
  const valueHit = valueTarget(entry.value, offset, component);
  if (valueHit) return valueHit;
  for (const mv of entry.modeValues) {
    const hit = valueTarget(mv.value, offset, component);
    if (hit) return hit;
  }
  if (onSpan(offset, entry.nameSpan)) {
    return { kind: "token-entry", entry, groupName, span: entry.nameSpan, owner, component };
  }
  return null;
}

function styleBodyTarget(
  items: StyleBodyItem[],
  offset: number,
  component: ComponentDecl | null,
): AstTarget | null {
  for (const item of items) {
    switch (item.kind) {
      case "decl": {
        const hit = declTarget(item, offset, component);
        if (hit) return hit;
        break;
      }
      case "nest": {
        const hit = styleBodyTarget(item.body, offset, component);
        if (hit) return hit;
        if (component) {
          const slotHit = nestSlotsTarget(item.slots, offset, component);
          if (slotHit) return slotHit;
        }
        break;
      }
      case "context": {
        const hit = styleBodyTarget(item.body, offset, component);
        if (hit) return hit;
        break;
      }
      case "atrule": {
        const hit = atRuleTarget(item, offset, component);
        if (hit) return hit;
        break;
      }
      case "raw":
        break;
    }
  }
  return null;
}

function componentBodyTarget(
  items: ComponentBodyItem[],
  offset: number,
  component: ComponentDecl,
): AstTarget | null {
  for (const item of items) {
    switch (item.kind) {
      case "decl": {
        const hit = declTarget(item, offset, component);
        if (hit) return hit;
        break;
      }
      case "nest": {
        const hit = styleBodyTarget(item.body, offset, component);
        if (hit) return hit;
        const slotHit = nestSlotsTarget(item.slots, offset, component);
        if (slotHit) return slotHit;
        break;
      }
      case "context": {
        const hit = styleBodyTarget(item.body, offset, component);
        if (hit) return hit;
        break;
      }
      case "slotblock": {
        if (onSpan(offset, item.nameSpan)) {
          return { kind: "slot-name", component, name: item.name, span: item.nameSpan };
        }
        const hit = styleBodyTarget(item.body, offset, component);
        if (hit) return hit;
        break;
      }
      case "atrule": {
        const hit = atRuleTarget(item, offset, component);
        if (hit) return hit;
        break;
      }
      case "raw":
        break;
    }
  }
  return null;
}

function declTarget(
  decl: Declaration,
  offset: number,
  component: ComponentDecl | null,
): AstTarget | null {
  if (onSpan(offset, decl.propertySpan)) {
    return { kind: "css-property", name: decl.property, span: decl.propertySpan };
  }
  return valueTarget(decl.value, offset, component);
}

function valueTarget(
  value: ValueExpr,
  offset: number,
  component: ComponentDecl | null,
): AstTarget | null {
  if (!onSpan(offset, value.span)) return null;
  const hit = refAtOffset(value, offset);
  if (!hit) return null;
  return { kind: "token-ref", path: hit.path, span: hit.span, component };
}

/** Recurses into an at-rule body so token refs inside `@media`/`@supports`
 *  declarations still resolve, including nested `component`/`style` decls
 *  (e.g. inside `@layer`). */
function atRuleTarget(
  atRule: AtRule,
  offset: number,
  component: ComponentDecl | null,
): AstTarget | null {
  if (!atRule.body) return null;
  return atRuleBodyTarget(atRule.body, offset, component);
}

function atRuleBodyTarget(
  body: AtRuleBody,
  offset: number,
  component: ComponentDecl | null,
): AstTarget | null {
  for (const decl of body.decls) {
    const hit = declTarget(decl, offset, component);
    if (hit) return hit;
  }
  for (const rule of body.rules) {
    const hit = atRuleBodyTarget(rule.body, offset, component);
    if (hit) return hit;
  }
  for (const nested of body.atRules) {
    const hit = atRuleTarget(nested, offset, component);
    if (hit) return hit;
  }
  for (const nestedItem of body.items) {
    if (nestedItem.kind === "component") {
      const hit = componentTarget(nestedItem, offset);
      if (hit) return hit;
    } else {
      if (onSpan(offset, nestedItem.nameSpan)) return { kind: "style-name", style: nestedItem };
      const composeHit = composeTarget(nestedItem.composes, nestedItem.composesSpans, offset);
      if (composeHit) return composeHit;
      const hit = styleBodyTarget(nestedItem.body, offset, null);
      if (hit) return hit;
    }
  }
  const hit = styleBodyTarget(body.styleItems, offset, component);
  if (hit) return hit;
  return null;
}

export function findVariant(component: ComponentDecl, name: string): VariantBlock | undefined {
  for (const item of component.items) {
    if (item.kind === "variant" && item.name === name) return item;
  }
  return undefined;
}
