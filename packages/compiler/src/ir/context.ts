import type { ArviaFile, ComponentBodyItem, ComponentDecl } from "../ast/nodes.js";
import { hashClass, hashName, relativeName } from "./hash.js";
import type { ThemeEnv } from "./ir.js";

/**
 * Resolve `${Path}` in a context ref to a compiled class name.
 * - `styleName` → that style's class
 * - `Component` → the component's `root` slot class
 * - `Component.slot` → that slot's class
 */
export function resolveContextClass(path: string[], env: ThemeEnv): string | null {
  if (path.length === 1) {
    const name = path[0]!;
    if (env.styleClasses[name]) return env.styleClasses[name]!;
    const root = env.componentClasses[name]?.root;
    if (root) return root;
    return null;
  }
  if (path.length === 2) {
    const [comp, slot] = path;
    return env.componentClasses[comp!]?.[slot!] ?? null;
  }
  return null;
}

function collectComponentSlots(comp: ComponentDecl): string[] {
  const slotSet = new Set<string>(["root"]);
  const walk = (body: ComponentBodyItem[]) => {
    for (const b of body) {
      if (b.kind === "slotblock") slotSet.add(b.name);
      if (b.kind === "nest") {
        for (const s of b.slots) slotSet.add(s.name);
        walk(b.body as ComponentBodyItem[]);
      }
      if (b.kind === "context") walk(b.body as ComponentBodyItem[]);
    }
  };
  for (const it of comp.items) {
    if (it.kind === "slot") slotSet.add(it.name);
    if (it.kind === "slotblock") slotSet.add(it.name);
    if (it.kind === "base") walk(it.body);
    if (it.kind === "variant") for (const arm of it.arms) walk(arm.body);
    if (it.kind === "when") walk(it.body);
  }
  return ["root", ...[...slotSet].filter((s) => s !== "root")];
}

/** Register this file's style/component class names into `env` (for context refs). */
export function registerFileClasses(
  ast: ArviaFile,
  env: ThemeEnv,
  filename: string,
  root?: string,
  minify = false,
): void {
  const rel = relativeName(filename, root);
  for (const item of ast.items) {
    if (item.kind === "style") {
      const hash = hashName(rel, item.name);
      env.styleClasses[item.name] = minify ? hash : `${item.name}_${hash}`;
    } else if (item.kind === "component") {
      const hash = hashName(rel, item.name);
      const seed = `${rel}:${item.name}`;
      const slots = collectComponentSlots(item);
      env.componentClasses[item.name] = {};
      for (const slot of slots) {
        env.componentClasses[item.name]![slot] = minify
          ? hashClass(seed, slot)
          : `${item.name}_${slot}_${hash}`;
      }
    } else if (item.kind === "atrule" && item.body?.items.length) {
      registerFileClasses({ items: item.body.items }, env, filename, root, minify);
    }
  }
}
