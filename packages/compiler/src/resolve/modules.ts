import type { ArviaFile, ImportDecl } from "../ast/nodes.js";
import { parse } from "../parser/parser.js";
import type { Diagnostic } from "../diagnostics.js";

export interface ModuleRecord {
  filename: string;
  ast: ArviaFile;
  imports: ImportDecl[];
  diagnostics: Diagnostic[];
}

export type FileReader = (absolutePath: string) => string | null;

/**
 * Resolve a module specifier relative to the importing file.
 * Supports relative paths; `.arv` extension is optional.
 *
 * Pure POSIX string logic (no `node:path`) so this works in browser workers
 * where Node builtins aren't available.
 */
export function resolveSpecifier(fromFile: string, specifier: string): string {
  const from = fromFile.replace(/\\/g, "/");
  let spec = specifier.replace(/\\/g, "/");
  if (!spec.endsWith(".arv")) spec += ".arv";
  if (spec.startsWith("/")) return spec;

  const slash = from.lastIndexOf("/");
  const dir = slash === -1 ? "" : from.slice(0, slash);
  const combined = dir ? `${dir}/${spec}` : spec;
  const parts: string[] = [];
  const absolute = combined.startsWith("/");
  for (const part of combined.split("/")) {
    if (part === "" || part === ".") continue;
    if (part === "..") {
      if (parts.length > 0) parts.pop();
      continue;
    }
    parts.push(part);
  }
  const joined = parts.join("/");
  return absolute ? `/${joined}` : joined;
}

/**
 * Build a module graph starting from `entry`, reading files via `readFile`.
 * Returns modules in reverse topological order (dependencies first) plus
 * any cycle / missing-module diagnostics.
 */
export function buildModuleGraph(
  entry: string,
  source: string,
  readFile: FileReader,
): {
  modules: ModuleRecord[];
  order: string[];
  diagnostics: Diagnostic[];
  layerIndex: Map<string, number>;
} {
  const modules = new Map<string, ModuleRecord>();
  const diagnostics: Diagnostic[] = [];
  const visiting = new Set<string>();
  const visited = new Set<string>();
  const order: string[] = [];
  const edges = new Map<string, string[]>();

  function visit(filename: string, src: string): void {
    if (visited.has(filename)) return;
    if (visiting.has(filename)) {
      diagnostics.push({
        code: "ARV200",
        severity: "error",
        message: `circular import involving ${filename}`,
        file: filename,
        line: 1,
        col: 1,
        span: { start: 0, end: 0, line: 1, col: 1 },
      });
      return;
    }
    visiting.add(filename);
    const { ast, diagnostics: parseDiags } = parse(src, filename);
    diagnostics.push(...parseDiags);
    const imports = ast.items.filter((i): i is ImportDecl => i.kind === "import");
    const deps: string[] = [];
    for (const imp of imports) {
      const resolved = resolveSpecifier(filename, imp.from);
      deps.push(resolved);
      if (!modules.has(resolved) && !visiting.has(resolved)) {
        const content = readFile(resolved);
        if (content == null) {
          diagnostics.push({
            code: "ARV201",
            severity: "error",
            message: `cannot resolve module '${imp.from}'`,
            file: filename,
            line: imp.fromSpan.line,
            col: imp.fromSpan.col,
            span: imp.fromSpan,
          });
        } else {
          visit(resolved, content);
        }
      }
    }
    edges.set(filename, deps);
    modules.set(filename, { filename, ast, imports, diagnostics: parseDiags });
    visiting.delete(filename);
    visited.add(filename);
    order.push(filename);
  }

  visit(entry, source);

  // Layer index: position in topo order (deps first → lower layers)
  const layerIndex = new Map<string, number>();
  order.forEach((f, i) => layerIndex.set(f, i));

  return {
    modules: order.map((f) => modules.get(f)!).filter(Boolean),
    order,
    diagnostics,
    layerIndex,
  };
}

export function layerNameForIndex(index: number): string {
  return `arvia.mod${index}`;
}
