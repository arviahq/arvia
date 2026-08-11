/**
 * Recipe helpers for compiled Arvia components.
 * Shared across generated modules so each file stays tiny.
 */

export type SlotMap = Record<string, string>;
export type VariantTables = Record<string, Record<string, SlotMap>>;
export type CompoundEntry = [Record<string, string>, SlotMap];

function resolveProp(
  props: Record<string, unknown> | null | undefined,
  name: string,
  fallback: string | undefined,
): string | undefined {
  const raw = props && props[name] !== undefined ? props[name] : fallback;
  if (raw === undefined || raw === null) return fallback;
  // Responsive objects (`{ initial, md }`) land in Track D6 — ignore until then.
  if (typeof raw === "object") return fallback;
  return String(raw);
}

/** Variants-only recipe (no compounds). */
export function v(
  base: SlotMap,
  variants: VariantTables,
  defaults: Record<string, string>,
  slots: string[],
  props?: Record<string, unknown> | null,
): SlotMap {
  const out: SlotMap = {};
  for (const s of slots) {
    let c = base[s] || "";
    for (const axis in variants) {
      const val = resolveProp(props, axis, defaults[axis]);
      const add = val != null && variants[axis]![val] ? variants[axis]![val]![s] : undefined;
      if (add) c += (c ? " " : "") + add;
    }
    out[s] = c;
  }
  return out;
}

/** Full recipe with compounds. */
export function h(
  base: SlotMap,
  variants: VariantTables,
  compounds: CompoundEntry[],
  defaults: Record<string, string>,
  slots: string[],
  props?: Record<string, unknown> | null,
): SlotMap {
  const out: SlotMap = {};
  for (const s of slots) {
    let c = base[s] || "";
    for (const axis in variants) {
      const val = resolveProp(props, axis, defaults[axis]);
      const add = val != null && variants[axis]![val] ? variants[axis]![val]![s] : undefined;
      if (add) c += (c ? " " : "") + add;
    }
    for (const [match, cls] of compounds) {
      let ok = true;
      for (const axis in match) {
        if (resolveProp(props, axis, defaults[axis]) !== match[axis]) {
          ok = false;
          break;
        }
      }
      if (ok && cls[s]) c += (c ? " " : "") + cls[s];
    }
    out[s] = c;
  }
  return out;
}

/** Build a CSS custom-property setter for `var` declarations. */
export function varSet(name: string): (value: string) => Record<string, string> {
  return (value) => ({ [name]: value });
}
