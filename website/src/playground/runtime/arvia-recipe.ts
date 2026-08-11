/**
 * ESM source of `@arviahq/runtime/recipe`, embedded for the playground iframe.
 *
 * Keep in sync with `packages/runtime/src/recipe.ts`.
 */
export const ARVIA_RECIPE_JS = `function propValue(props, name, fallback) {
  const raw = props == null ? undefined : props[name];
  if (raw == null || typeof raw === "object") return fallback;
  return String(raw);
}
export function v(base, variants, defaults, slots, props) {
  const p = props ?? null;
  const out = {};
  for (let i = 0; i < slots.length; i++) {
    const s = slots[i];
    let c = base[s] ?? "";
    for (const axis in variants) {
      const val = propValue(p, axis, defaults[axis]);
      const add = val != null && variants[axis][val] ? variants[axis][val][s] : undefined;
      if (add) c = c ? c + " " + add : add;
    }
    out[s] = c;
  }
  return out;
}
export function h(base, variants, compounds, defaults, slots, props) {
  const p = props ?? null;
  const out = {};
  for (let i = 0; i < slots.length; i++) {
    const s = slots[i];
    let c = base[s] ?? "";
    for (const axis in variants) {
      const val = propValue(p, axis, defaults[axis]);
      const add = val != null && variants[axis][val] ? variants[axis][val][s] : undefined;
      if (add) c = c ? c + " " + add : add;
    }
    for (let j = 0; j < compounds.length; j++) {
      const match = compounds[j][0];
      const cls = compounds[j][1];
      let ok = true;
      for (const axis in match) {
        if (propValue(p, axis, defaults[axis]) !== match[axis]) {
          ok = false;
          break;
        }
      }
      if (ok && cls[s]) c = c ? c + " " + cls[s] : cls[s];
    }
    out[s] = c;
  }
  return out;
}
export function varSet(name) {
  return (value) => ({ [name]: value });
}
`;
