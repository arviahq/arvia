import type { ThemeEnv } from "./ir.js";
import { emptyEnv } from "./ir.js";
import type { ArviaFile, ComponentBodyItem, ComponentDecl, ImportDecl } from "../ast/nodes.js";
import type { Span } from "../diagnostics.js";
import { resolveSpecifier } from "../resolve/modules.js";
import { hashClass, hashName, relativeName } from "./hash.js";

/** Names visible to context refs in one file (same-file + explicit imports). */
export interface ContextScope {
  styles: Record<string, string>;
  components: Record<string, Record<string, string>>;
}

/**
 * Resolve `${Path}` against a file-local scope.
 * - `styleName` → that style's class
 * - `Component` → the component's `root` slot class
 * - `Component.slot` → that slot's class
 */
export function resolveContextClass(path: string[], scope: ContextScope): string | null {
  if (path.length === 1) {
    const name = path[0]!;
    if (scope.styles[name]) return scope.styles[name]!;
    const root = scope.components[name]?.root;
    if (root) return root;
    return null;
  }
  if (path.length === 2) {
    const [comp, slot] = path;
    return scope.components[comp!]?.[slot!] ?? null;
  }
  return null;
}

/** Characters that would split or escape the selector list / block. */
const MIDDLE_FORBIDDEN = /[,{};]/;

/**
 * Reject selector-list / block injection in context `middle`.
 * Returns an error message, or null when valid.
 */
export function validateContextMiddle(middle: string): string | null {
  if (MIDDLE_FORBIDDEN.test(middle)) {
    return "context middle must not contain ',', '{', '}', or ';'";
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

/** Register this file's style/component class names under `filename` in `env`. */
export function registerFileClasses(
  ast: ArviaFile,
  env: ThemeEnv,
  filename: string,
  root?: string,
  minify = false,
): void {
  const rel = relativeName(filename, root);
  const styles = (env.styleClassesByFile[filename] ??= {});
  const components = (env.componentClassesByFile[filename] ??= {});

  const walkItems = (items: ArviaFile["items"]) => {
    for (const item of items) {
      if (item.kind === "style") {
        const hash = hashName(rel, item.name);
        styles[item.name] = minify ? hash : `${item.name}_${hash}`;
      } else if (item.kind === "component") {
        const hash = hashName(rel, item.name);
        const seed = `${rel}:${item.name}`;
        const slots = collectComponentSlots(item);
        components[item.name] = {};
        for (const slot of slots) {
          components[item.name]![slot] = minify
            ? hashClass(seed, slot)
            : `${item.name}_${slot}_${hash}`;
        }
      } else if (item.kind === "atrule" && item.body?.items.length) {
        walkItems(item.body.items);
      }
    }
  };
  walkItems(ast.items);
}

/**
 * Build the context-ref name scope for `filename`: same-file declarations plus
 * explicitly imported bindings (aliases honored). Unimported names from other
 * files are not visible — even if they sit in `env` from a prior compile.
 */
export function buildContextScope(ast: ArviaFile, env: ThemeEnv, filename: string): ContextScope {
  const scope: ContextScope = { styles: {}, components: {} };

  const localStyles = env.styleClassesByFile[filename];
  if (localStyles) Object.assign(scope.styles, localStyles);
  const localComps = env.componentClassesByFile[filename];
  if (localComps) {
    for (const [name, slots] of Object.entries(localComps)) {
      scope.components[name] = { ...slots };
    }
  }

  for (const item of ast.items) {
    if (item.kind !== "import") continue;
    bindImport(item, env, filename, scope);
  }
  return scope;
}

function bindImport(item: ImportDecl, env: ThemeEnv, filename: string, scope: ContextScope): void {
  let fromFile: string;
  try {
    fromFile = resolveSpecifier(filename, item.from);
  } catch {
    return;
  }
  for (const n of item.names) {
    const local = n.alias ?? n.name;
    const remote = n.name;
    const style = env.styleClassesByFile[fromFile]?.[remote];
    if (style) scope.styles[local] = style;
    const comp = env.componentClassesByFile[fromFile]?.[remote];
    if (comp) scope.components[local] = { ...comp };
  }
}

/**
 * Project an import-scoped env for resolving tokens / composes / keyframes in
 * `filename`. Starts empty and copies only explicitly imported bindings from
 * `env` (aliases honored). Same-file declarations are added by the checker as
 * it walks the AST — call this before that walk.
 */
export function buildVisibleEnv(ast: ArviaFile, env: ThemeEnv, filename: string): ThemeEnv {
  const visible = emptyEnv();
  // Preserve class registries so context refs and later imports still resolve.
  visible.styleClassesByFile = structuredClone(env.styleClassesByFile);
  visible.componentClassesByFile = structuredClone(env.componentClassesByFile);
  visible.exportsByFile = structuredClone(env.exportsByFile);

  for (const item of ast.items) {
    if (item.kind !== "import") continue;
    let fromFile: string;
    try {
      fromFile = resolveSpecifier(filename, item.from);
    } catch {
      continue;
    }
    const exported = env.exportsByFile[fromFile];
    for (const n of item.names) {
      const local = n.alias ?? n.name;
      const remote = n.name;
      if (exported?.tokens.includes(remote) && env.tokens[remote]) {
        visible.tokens[local] = structuredClone(env.tokens[remote]!);
        if (env.tokenDocs[remote])
          visible.tokenDocs[local] = structuredClone(env.tokenDocs[remote]!);
        if (env.tokenTypes[remote])
          visible.tokenTypes[local] = structuredClone(env.tokenTypes[remote]!);
        if (env.groupModes[remote]) {
          visible.groupModes[local] = [...env.groupModes[remote]!];
          visible.modes = visible.modes
            ? [...new Set([...visible.modes, ...env.groupModes[remote]!])]
            : [...env.groupModes[remote]!];
        }
      }
      if (exported?.styles.includes(remote)) {
        const style = env.styles[remote] ?? env.recipes[remote];
        if (style) {
          visible.styles[local] = style;
          visible.recipes[local] = style;
        }
      }
      if (exported?.keyframes.includes(remote) && env.keyframes[remote]) {
        // Keyframe CSS names stay globally hashed under the remote name.
        visible.keyframes[local] = env.keyframes[remote]!;
      }
      if (exported?.contracts.includes(remote) && env.contracts[remote]) {
        visible.contracts[local] = structuredClone(env.contracts[remote]!);
      }
      if (exported?.themes.includes(remote) && env.themes[remote]) {
        visible.themes[local] = structuredClone(env.themes[remote]!);
      }
      if (exported?.vars.includes(remote) && env.vars[remote]) {
        visible.vars[local] = structuredClone(env.vars[remote]!);
      }
    }
  }
  return visible;
}

/** Span helper for docs/tests — re-export Span for callers. */
export type { Span };
