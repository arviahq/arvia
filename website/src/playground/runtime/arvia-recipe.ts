/**
 * ESM source of `@arviahq/runtime/recipe`, embedded for the playground iframe.
 *
 * The preview runs as opaque-origin blob modules (no bundler), so bare package
 * imports cannot resolve. Keep this in sync with `packages/runtime/src/recipe.ts`
 * (or regenerate from `packages/runtime/dist/recipe.mjs`).
 */
export const ARVIA_RECIPE_JS = `function resolveProp(props, name, fallback) {
  const raw = props && props[name] !== undefined ? props[name] : fallback;
  if (raw === undefined || raw === null) return fallback;
  if (typeof raw === "object") return fallback;
  return String(raw);
}
export function v(base, variants, defaults, slots, props) {
  const out = {};
  for (const s of slots) {
    let c = base[s] || "";
    for (const axis in variants) {
      const val = resolveProp(props, axis, defaults[axis]);
      const add = val != null && variants[axis][val] ? variants[axis][val][s] : undefined;
      if (add) c += (c ? " " : "") + add;
    }
    out[s] = c;
  }
  return out;
}
export function h(base, variants, compounds, defaults, slots, props) {
  const out = {};
  for (const s of slots) {
    let c = base[s] || "";
    for (const axis in variants) {
      const val = resolveProp(props, axis, defaults[axis]);
      const add = val != null && variants[axis][val] ? variants[axis][val][s] : undefined;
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
export function varSet(name) {
  return (value) => ({ [name]: value });
}
`;
