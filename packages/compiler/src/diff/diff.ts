import type { ComponentSnap, DeclSnap, FileSnapshot, StyleSnap } from "./snapshot.js";
import { countUnreachableDecls } from "./snapshot.js";

export type DiffKind =
  | "added"
  | "removed"
  | "changed"
  | "state-added"
  | "state-removed"
  | "context-added"
  | "context-removed"
  | "unreachable";

export interface DiffChange {
  kind: DiffKind;
  /** Stable path, e.g. `Button[tone=danger].root` or `cardTitle/:hover`. */
  path: string;
  property?: string;
  before?: string;
  after?: string;
  message: string;
}

function declMap(decls: DeclSnap[]): Map<string, string> {
  // Last write wins (matches cascade); earlier duplicates counted as unreachable separately.
  const m = new Map<string, string>();
  for (const d of decls) m.set(d.property, d.value);
  return m;
}

function diffDecls(path: string, before: DeclSnap[], after: DeclSnap[], out: DiffChange[]): void {
  const a = declMap(before);
  const b = declMap(after);
  for (const [prop, val] of b) {
    if (!a.has(prop)) {
      out.push({
        kind: "added",
        path,
        property: prop,
        after: val,
        message: `${path} ${prop} added \`${val}\``,
      });
    } else if (a.get(prop) !== val) {
      out.push({
        kind: "changed",
        path,
        property: prop,
        before: a.get(prop),
        after: val,
        message: `${path} ${prop} changed \`${a.get(prop)}\` → \`${val}\``,
      });
    }
  }
  for (const [prop, val] of a) {
    if (!b.has(prop)) {
      out.push({
        kind: "removed",
        path,
        property: prop,
        before: val,
        message: `${path} ${prop} removed (\`${val}\`)`,
      });
    }
  }
}

function stateKey(selector: string): string {
  return selector.startsWith(":") || selector.startsWith("[") || selector.startsWith(".")
    ? selector
    : selector;
}

function diffStyle(path: string, before: StyleSnap, after: StyleSnap, out: DiffChange[]): void {
  diffDecls(path, before.decls, after.decls, out);

  const beforeStates = new Map(before.states.map((s) => [stateKey(s.selector), s]));
  const afterStates = new Map(after.states.map((s) => [stateKey(s.selector), s]));

  for (const [sel, st] of afterStates) {
    const prev = beforeStates.get(sel);
    if (!prev) {
      out.push({
        kind: "state-added",
        path: `${path}/${sel}`,
        message: `${path} gained state ${sel}`,
      });
      diffDecls(`${path}/${sel}`, [], st.decls, out);
    } else {
      diffDecls(`${path}/${sel}`, prev.decls, st.decls, out);
    }
  }
  for (const [sel] of beforeStates) {
    if (!afterStates.has(sel)) {
      out.push({
        kind: "state-removed",
        path: `${path}/${sel}`,
        message: `${path} lost state ${sel}`,
      });
    }
  }

  const beforeCtx = new Map(
    before.contexts.map((c) => [`\${${c.ref}}${c.middle}`, c] as const),
  );
  const afterCtx = new Map(after.contexts.map((c) => [`\${${c.ref}}${c.middle}`, c] as const));

  for (const [key, ctx] of afterCtx) {
    const prev = beforeCtx.get(key);
    const ctxPath = `${path}/{${key}&}`;
    if (!prev) {
      out.push({
        kind: "context-added",
        path: ctxPath,
        message: `${path} gained context ${key}&`,
      });
      diffDecls(ctxPath, [], ctx.decls, out);
    } else {
      diffDecls(ctxPath, prev.decls, ctx.decls, out);
    }
  }
  for (const [key] of beforeCtx) {
    if (!afterCtx.has(key)) {
      out.push({
        kind: "context-removed",
        path: `${path}/{${key}&}`,
        message: `${path} lost context ${key}&`,
      });
    }
  }

  const uBefore = countUnreachableDecls(before);
  const uAfter = countUnreachableDecls(after);
  if (uAfter > uBefore) {
    const delta = uAfter - uBefore;
    out.push({
      kind: "unreachable",
      path,
      before: String(uBefore),
      after: String(uAfter),
      message:
        delta === 1
          ? `${path}: 1 declaration now unreachable`
          : `${path}: ${delta} declarations now unreachable`,
    });
  }
}

function ensureStyle(slots: Record<string, StyleSnap>, name: string): StyleSnap {
  return slots[name] ?? { decls: [], states: [], contexts: [] };
}

function diffComponent(
  name: string,
  before: ComponentSnap | undefined,
  after: ComponentSnap | undefined,
  out: DiffChange[],
): void {
  if (!before && after) {
    out.push({ kind: "added", path: name, message: `component ${name} added` });
    for (const [slot, style] of Object.entries(after.slots)) {
      diffStyle(`${name}.${slot}`, { decls: [], states: [], contexts: [] }, style, out);
    }
    return;
  }
  if (before && !after) {
    out.push({ kind: "removed", path: name, message: `component ${name} removed` });
    return;
  }
  if (!before || !after) return;

  const slotNames = new Set([...Object.keys(before.slots), ...Object.keys(after.slots)]);
  for (const slot of slotNames) {
    diffStyle(
      `${name}.${slot}`,
      ensureStyle(before.slots, slot),
      ensureStyle(after.slots, slot),
      out,
    );
  }

  const axes = new Set([...Object.keys(before.variants), ...Object.keys(after.variants)]);
  for (const axis of axes) {
    const bArms = before.variants[axis] ?? {};
    const aArms = after.variants[axis] ?? {};
    const arms = new Set([...Object.keys(bArms), ...Object.keys(aArms)]);
    for (const arm of arms) {
      const bSlots = bArms[arm] ?? {};
      const aSlots = aArms[arm] ?? {};
      const slots = new Set([...Object.keys(bSlots), ...Object.keys(aSlots)]);
      if (!bArms[arm] && aArms[arm]) {
        out.push({
          kind: "added",
          path: `${name}[${axis}=${arm}]`,
          message: `${name} gained variant arm ${axis}=${arm}`,
        });
      } else if (bArms[arm] && !aArms[arm]) {
        out.push({
          kind: "removed",
          path: `${name}[${axis}=${arm}]`,
          message: `${name} lost variant arm ${axis}=${arm}`,
        });
        continue;
      }
      for (const slot of slots) {
        diffStyle(
          `${name}[${axis}=${arm}].${slot}`,
          ensureStyle(bSlots, slot),
          ensureStyle(aSlots, slot),
          out,
        );
      }
    }
  }

  const bWhen = new Map(before.compounds.map((c) => [c.match, c] as const));
  const aWhen = new Map(after.compounds.map((c) => [c.match, c] as const));
  for (const [match, comp] of aWhen) {
    const prev = bWhen.get(match);
    if (!prev) {
      out.push({
        kind: "added",
        path: `${name}[when ${match}]`,
        message: `${name} gained when ${match}`,
      });
    }
    const slots = new Set([
      ...Object.keys(prev?.slots ?? {}),
      ...Object.keys(comp.slots),
    ]);
    for (const slot of slots) {
      diffStyle(
        `${name}[when ${match}].${slot}`,
        ensureStyle(prev?.slots ?? {}, slot),
        ensureStyle(comp.slots, slot),
        out,
      );
    }
  }
  for (const [match] of bWhen) {
    if (!aWhen.has(match)) {
      out.push({
        kind: "removed",
        path: `${name}[when ${match}]`,
        message: `${name} lost when ${match}`,
      });
    }
  }
}

/**
 * Semantic diff of two file snapshots.
 * Ignores hashes, class names, and emit order where last-write-wins applies.
 */
export function diffSnapshots(before: FileSnapshot, after: FileSnapshot): DiffChange[] {
  const out: DiffChange[] = [];

  const styleNames = new Set([...Object.keys(before.styles), ...Object.keys(after.styles)]);
  for (const name of [...styleNames].toSorted()) {
    const b = before.styles[name];
    const a = after.styles[name];
    if (!b && a) {
      out.push({ kind: "added", path: name, message: `style ${name} added` });
      diffStyle(name, { decls: [], states: [], contexts: [] }, a, out);
    } else if (b && !a) {
      out.push({ kind: "removed", path: name, message: `style ${name} removed` });
    } else if (b && a) {
      diffStyle(name, b, a, out);
    }
  }

  const compNames = new Set([
    ...Object.keys(before.components),
    ...Object.keys(after.components),
  ]);
  for (const name of [...compNames].toSorted()) {
    diffComponent(name, before.components[name], after.components[name], out);
  }

  const groups = new Set([...Object.keys(before.tokens), ...Object.keys(after.tokens)]);
  for (const group of [...groups].toSorted()) {
    const b = before.tokens[group] ?? {};
    const a = after.tokens[group] ?? {};
    const names = new Set([...Object.keys(b), ...Object.keys(a)]);
    for (const tok of [...names].toSorted()) {
      const path = `${group}.${tok}`;
      if (b[tok] === undefined && a[tok] !== undefined) {
        out.push({
          kind: "added",
          path,
          after: a[tok],
          message: `token ${path} added \`${a[tok]}\``,
        });
      } else if (b[tok] !== undefined && a[tok] === undefined) {
        out.push({
          kind: "removed",
          path,
          before: b[tok],
          message: `token ${path} removed (\`${b[tok]}\`)`,
        });
      } else if (b[tok] !== a[tok]) {
        out.push({
          kind: "changed",
          path,
          before: b[tok],
          after: a[tok],
          message: `token ${path} changed \`${b[tok]}\` → \`${a[tok]}\``,
        });
      }
    }
  }

  return out;
}
