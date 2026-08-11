import type {
  ArviaFile,
  ComponentBodyItem,
  ComponentDecl,
  ComponentItem,
  Span,
  StyleBodyItem,
} from "@arviahq/compiler";
import { nodeAtOffset } from "./ast-query.js";
import type { DocumentAnalysis } from "./documents.js";
import { findLocalToken } from "./hover.js";
import { refsInValue } from "./value-expr.js";
import { findComponent, walkComposes, walkTokenEntries, walkValues } from "./walk.js";

/** A renameable/referenceable symbol. Components and styles-as-TS-exports are
 *  deliberately not represented here (tsserver owns most of their edits) —
 *  `style` here is only the `composes` cross-reference graph. */
export type SymbolIdentity =
  | { kind: "token"; group: string; name: string; component: ComponentDecl | null }
  | { kind: "style"; name: string }
  | { kind: "variant"; component: ComponentDecl; name: string }
  | { kind: "variant-arm"; component: ComponentDecl; variant: string; name: string }
  | { kind: "slot"; component: ComponentDecl; name: string };

export interface Occurrence {
  span: Span;
  role: "declaration" | "reference";
  /** Prefix the span's text carries before the bare name (`color.`) — rename
   *  re-emits it in front of the new name. */
  refPrefix?: string;
}

/** Identity kinds that may propagate beyond the declaring file via the
 *  shared theme. */
export const crossFileKinds = new Set(["token", "style"]);

function localTokenName(entryName: string): string {
  const dot = entryName.indexOf(".");
  return dot === -1 ? entryName : entryName.slice(dot + 1);
}

export function identityAt(
  analysis: DocumentAnalysis,
  offset: number,
): { identity: SymbolIdentity; span: Span; placeholder: string } | null {
  const target = nodeAtOffset(analysis.ast, offset);
  if (!target) return null;
  switch (target.kind) {
    case "token-ref": {
      if (target.path.length < 2) return null;
      const [group, name] = target.path;
      const local = target.component ? findLocalToken(target.component, group!, name!) : null;
      return {
        identity: {
          kind: "token",
          group: group!,
          name: name!,
          component: local ? target.component : null,
        },
        span: target.span,
        placeholder: name!,
      };
    }
    case "token-entry":
      return {
        identity: {
          kind: "token",
          group: target.groupName,
          name: localTokenName(target.entry.name),
          component: target.owner === "component" ? target.component : null,
        },
        span: target.span,
        placeholder: localTokenName(target.entry.name),
      };
    case "compose-ref":
      return {
        identity: { kind: "style", name: target.name },
        span: target.span,
        placeholder: target.name,
      };
    case "style-name":
      return {
        identity: { kind: "style", name: target.style.name },
        span: target.style.nameSpan,
        placeholder: target.style.name,
      };
    case "variant-name":
      return {
        identity: { kind: "variant", component: target.component, name: target.variant.name },
        span: target.variant.nameSpan,
        placeholder: target.variant.name,
      };
    case "variant-arm-name":
      return {
        identity: {
          kind: "variant-arm",
          component: target.component,
          variant: target.variant.name,
          name: target.arm.name,
        },
        span: target.arm.nameSpan,
        placeholder: target.arm.name,
      };
    case "slot-name":
      return {
        identity: { kind: "slot", component: target.component, name: target.name },
        span: target.span,
        placeholder: target.name,
      };
    default:
      return null;
  }
}

/** Every occurrence of the symbol within one file's AST, declaration and
 *  references alike, in source order per walk. */
export function occurrencesInFile(ast: ArviaFile, identity: SymbolIdentity): Occurrence[] {
  const occurrences: Occurrence[] = [];
  switch (identity.kind) {
    case "token": {
      const scoped = identity.component;
      for (const visit of walkTokenEntries(ast)) {
        if (
          visit.groupName !== identity.group ||
          localTokenName(visit.entry.name) !== identity.name
        ) {
          continue;
        }
        if (scoped ? visit.component !== scoped : visit.owner !== "theme") continue;
        occurrences.push({ span: visit.entry.nameSpan, role: "declaration" });
      }
      for (const { value, component } of walkValues(ast)) {
        for (const ref of refsInValue(value)) {
          if (
            ref.path.length < 2 ||
            ref.path[0] !== identity.group ||
            ref.path[1] !== identity.name
          ) {
            continue;
          }
          const shadowed = component
            ? findLocalToken(component, identity.group, identity.name) !== null
            : false;
          if (scoped ? component !== scoped : shadowed) continue;
          occurrences.push({ span: ref.span, role: "reference", refPrefix: `${identity.group}.` });
        }
      }
      break;
    }
    case "style": {
      for (const item of ast.items) {
        if (item.kind === "style" && item.name === identity.name) {
          occurrences.push({ span: item.nameSpan, role: "declaration" });
        }
      }
      for (const compose of walkComposes(ast)) {
        if (compose.name === identity.name)
          occurrences.push({ span: compose.span, role: "reference" });
      }
      break;
    }
    case "variant":
    case "variant-arm":
    case "slot": {
      const component = findComponent(ast, identity.component.name);
      if (component) occurrences.push(...componentOccurrences(component, identity));
      break;
    }
  }
  return occurrences;
}

function componentOccurrences(
  component: ComponentDecl,
  identity: Extract<SymbolIdentity, { kind: "variant" | "variant-arm" | "slot" }>,
): Occurrence[] {
  const occurrences: Occurrence[] = [];

  const slotName = (name: string, span: Span, role: Occurrence["role"] = "reference") => {
    if (identity.kind === "slot" && name === identity.name) occurrences.push({ span, role });
  };
  const styleBody = (items: StyleBodyItem[]) => {
    for (const item of items) {
      if (item.kind === "nest") {
        for (const slot of item.slots) {
          slotName(slot.name, slot.nameSpan);
          styleBody(slot.body);
        }
        styleBody(item.body);
      } else if (item.kind === "context") {
        styleBody(item.body);
      }
    }
  };
  const componentBody = (items: ComponentBodyItem[]) => {
    for (const item of items) {
      if (item.kind === "slotblock") {
        slotName(item.name, item.nameSpan);
        styleBody(item.body);
      } else if (item.kind === "nest") {
        for (const slot of item.slots) {
          slotName(slot.name, slot.nameSpan);
          styleBody(slot.body);
        }
        styleBody(item.body);
      } else if (item.kind === "context") {
        styleBody(item.body);
      }
    }
  };
  const whenConditions = (
    conditions: { variant: string; variantSpan: Span; value: string; valueSpan: Span }[],
  ) => {
    for (const c of conditions) {
      if (identity.kind === "variant" && c.variant === identity.name) {
        occurrences.push({ span: c.variantSpan, role: "reference" });
      }
      if (
        identity.kind === "variant-arm" &&
        c.variant === identity.variant &&
        c.value === identity.name
      ) {
        occurrences.push({ span: c.valueSpan, role: "reference" });
      }
    }
  };

  for (const item of component.items as ComponentItem[]) {
    switch (item.kind) {
      case "slot":
        slotName(item.name, item.nameSpan, "declaration");
        styleBody(item.body);
        break;
      case "slotblock":
        slotName(item.name, item.nameSpan);
        styleBody(item.body);
        break;
      case "nest":
        for (const slot of item.slots) {
          slotName(slot.name, slot.nameSpan);
          styleBody(slot.body);
        }
        styleBody(item.body);
        break;
      case "context":
        styleBody(item.body);
        break;
      case "base":
        componentBody(item.body);
        break;
      case "variant":
        if (identity.kind === "variant" && item.name === identity.name) {
          occurrences.push({ span: item.nameSpan, role: "declaration" });
        }
        for (const arm of item.arms) {
          if (
            identity.kind === "variant-arm" &&
            item.name === identity.variant &&
            arm.name === identity.name
          ) {
            occurrences.push({ span: arm.nameSpan, role: "declaration" });
          }
          componentBody(arm.body);
        }
        if (
          identity.kind === "variant-arm" &&
          item.name === identity.variant &&
          item.defaultArm === identity.name &&
          item.defaultSpan
        ) {
          occurrences.push({ span: item.defaultSpan, role: "reference" });
        }
        break;
      case "when":
        whenConditions(item.conditions);
        componentBody(item.body);
        break;
    }
  }
  return occurrences;
}

export { findComponent };
