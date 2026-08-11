/**
 * Recipe helpers for compiled Arvia components.
 * Shared across generated modules so each file stays tiny.
 *
 * Keep result objects monomorphic: always write every slot key in `slots`
 * order, never conditionally omit keys. Prefer `??` over undefined checks so
 * call sites stay inline-friendly.
 */

export type SlotMap = Record<string, string>;
export type VariantTables = Record<string, Record<string, SlotMap>>;
export type CompoundEntry = [Record<string, string>, SlotMap];

function propValue(
  props: Record<string, unknown> | null | undefined,
  name: string,
  fallback: string | undefined,
): string | undefined {
  const raw = props?.[name];
  // Responsive objects (`{ initial, md }`) land in Track D6 — ignore until then.
  if (raw == null || typeof raw === "object") return fallback;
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
  const p = props ?? null;
  const out: SlotMap = {};
  for (let i = 0; i < slots.length; i++) {
    const s = slots[i]!;
    let c = base[s] ?? "";
    for (const axis in variants) {
      const val = propValue(p, axis, defaults[axis]);
      const add = val != null ? variants[axis]?.[val]?.[s] : undefined;
      if (add) c = c ? `${c} ${add}` : add;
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
  const p = props ?? null;
  const out: SlotMap = {};
  for (let i = 0; i < slots.length; i++) {
    const s = slots[i]!;
    let c = base[s] ?? "";
    for (const axis in variants) {
      const val = propValue(p, axis, defaults[axis]);
      const add = val != null ? variants[axis]?.[val]?.[s] : undefined;
      if (add) c = c ? `${c} ${add}` : add;
    }
    for (let j = 0; j < compounds.length; j++) {
      const [match, cls] = compounds[j]!;
      let ok = true;
      for (const axis in match) {
        if (propValue(p, axis, defaults[axis]) !== match[axis]) {
          ok = false;
          break;
        }
      }
      if (ok && cls[s]) c = c ? `${c} ${cls[s]}` : cls[s]!;
    }
    out[s] = c;
  }
  return out;
}

/** Build a CSS custom-property setter for `var` declarations. */
export function varSet(name: string): (value: string) => Record<string, string> {
  return (value) => ({ [name]: value });
}
