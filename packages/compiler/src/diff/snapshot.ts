import type {
  ArviaFile,
  ComponentBodyItem,
  ComponentDecl,
  StyleBodyItem,
  StyleDecl,
  ValueExpr,
} from "../ast/nodes.js";
import { formatValueExpr } from "./value.js";

export interface DeclSnap {
  property: string;
  value: string;
}

export interface StyleSnap {
  decls: DeclSnap[];
  states: { selector: string; decls: DeclSnap[] }[];
  contexts: { ref: string; middle: string; decls: DeclSnap[] }[];
}

export interface ComponentSnap {
  slots: Record<string, StyleSnap>;
  /** axis → arm → slot → style */
  variants: Record<string, Record<string, Record<string, StyleSnap>>>;
  compounds: { match: string; slots: Record<string, StyleSnap> }[];
}

/** Hash-/class-free semantic view of one .arv file for diffing. */
export interface FileSnapshot {
  styles: Record<string, StyleSnap>;
  components: Record<string, ComponentSnap>;
  tokens: Record<string, Record<string, string>>;
}

function emptyStyle(): StyleSnap {
  return { decls: [], states: [], contexts: [] };
}

function mergeStyle(into: StyleSnap, from: StyleSnap): void {
  into.decls.push(...from.decls);
  into.states.push(...from.states);
  into.contexts.push(...from.contexts);
}

function declsFrom(body: StyleBodyItem[]): DeclSnap[] {
  const out: DeclSnap[] = [];
  for (const item of body) {
    if (item.kind === "decl") {
      out.push({ property: item.property, value: formatValueExpr(item.value) });
    }
  }
  return out;
}

function styleFromBody(body: StyleBodyItem[]): StyleSnap {
  const style = emptyStyle();
  for (const item of body) {
    switch (item.kind) {
      case "decl":
        style.decls.push({
          property: item.property,
          value: formatValueExpr(item.value),
        });
        break;
      case "nest":
        style.states.push({
          selector: item.prefix ? `${item.prefix}&${item.suffix}` : item.suffix.trim(),
          decls: declsFrom(item.body),
        });
        break;
      case "context":
        style.contexts.push({
          ref: item.refPath.join("."),
          middle: item.middle,
          decls: declsFrom(item.body),
        });
        break;
      default:
        break;
    }
  }
  return style;
}

function applyBodyToSlots(slots: Record<string, StyleSnap>, body: ComponentBodyItem[]): void {
  for (const b of body) {
    switch (b.kind) {
      case "decl":
      case "nest":
      case "context":
      case "raw":
      case "atrule": {
        const partial = styleFromBody([b as StyleBodyItem]);
        const root = (slots.root ??= emptyStyle());
        mergeStyle(root, partial);
        break;
      }
      case "slotblock": {
        const target = (slots[b.name] ??= emptyStyle());
        mergeStyle(target, styleFromBody(b.body));
        break;
      }
      default:
        break;
    }
  }
}

function snapshotStyle(item: StyleDecl): StyleSnap {
  return styleFromBody(item.body);
}

function snapshotComponent(comp: ComponentDecl): ComponentSnap {
  const slots: Record<string, StyleSnap> = { root: emptyStyle() };
  const variants: ComponentSnap["variants"] = {};
  const compounds: ComponentSnap["compounds"] = [];

  for (const it of comp.items) {
    if (it.kind === "slot" || it.kind === "slotblock") {
      slots[it.name] ??= emptyStyle();
      if (it.kind === "slotblock") mergeStyle(slots[it.name]!, styleFromBody(it.body));
    }
    if (it.kind === "base") applyBodyToSlots(slots, it.body);
    if (it.kind === "decl" || it.kind === "nest" || it.kind === "context") {
      applyBodyToSlots(slots, [it]);
    }
  }

  for (const it of comp.items) {
    if (it.kind !== "variant") continue;
    const axis: Record<string, Record<string, StyleSnap>> = {};
    for (const arm of it.arms) {
      const armSlots: Record<string, StyleSnap> = {};
      applyBodyToSlots(armSlots, arm.body);
      axis[arm.name] = armSlots;
    }
    variants[it.name] = axis;
  }

  for (const it of comp.items) {
    if (it.kind !== "when") continue;
    const match = it.conditions.map((c) => `${c.variant}=${c.value}`).join(" && ");
    const whenSlots: Record<string, StyleSnap> = {};
    applyBodyToSlots(whenSlots, it.body);
    compounds.push({ match, slots: whenSlots });
  }

  // Drop empty root if unused and never filled
  for (const [name, s] of Object.entries(slots)) {
    if (
      name !== "root" &&
      s.decls.length === 0 &&
      s.states.length === 0 &&
      s.contexts.length === 0
    ) {
      delete slots[name];
    }
  }

  return { slots, variants, compounds };
}

function tokenValue(value: ValueExpr): string {
  return formatValueExpr(value);
}

/** Build a semantic snapshot from a parsed file (no codegen, no hashes). */
export function buildFileSnapshot(ast: ArviaFile): FileSnapshot {
  const snap: FileSnapshot = { styles: {}, components: {}, tokens: {} };

  for (const item of ast.items) {
    if (item.kind === "style") {
      snap.styles[item.name] = snapshotStyle(item);
    } else if (item.kind === "component") {
      snap.components[item.name] = snapshotComponent(item);
    } else if (item.kind === "token") {
      const group = (snap.tokens[item.name] ??= {});
      for (const e of item.entries) {
        group[e.name] = tokenValue(e.value);
      }
    }
  }

  return snap;
}

/** Count shadowed (same-property later) declarations in a style body. */
export function countUnreachableDecls(style: StyleSnap): number {
  let n = 0;
  const seen = new Set<string>();
  // Walk in reverse: first occurrence from the end "wins"; earlier are unreachable.
  for (let i = style.decls.length - 1; i >= 0; i--) {
    const p = style.decls[i]!.property;
    if (seen.has(p)) n++;
    else seen.add(p);
  }
  for (const st of style.states) {
    const local = new Set<string>();
    for (let i = st.decls.length - 1; i >= 0; i--) {
      const p = st.decls[i]!.property;
      if (local.has(p)) n++;
      else local.add(p);
    }
  }
  for (const c of style.contexts) {
    const local = new Set<string>();
    for (let i = c.decls.length - 1; i >= 0; i--) {
      const p = c.decls[i]!.property;
      if (local.has(p)) n++;
      else local.add(p);
    }
  }
  return n;
}
