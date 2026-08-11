/**
 * Node-only sibling `*.d.arv.ts` writers. Import from
 * `@arviahq/compiler/dts-writer` — not the main entry — so browser bundles
 * that use `@arviahq/compiler` never pull in `node:fs`.
 */
import fs from "node:fs";
import path from "node:path";

const timers = new Map<string, NodeJS.Timeout>();

/** True when content already matches disk (used by `--check` and writers). */
export function dtsMatchesDisk(dtsPath: string, content: string): boolean {
  try {
    return fs.readFileSync(dtsPath, "utf8") === content;
  } catch {
    return false;
  }
}

function writeIfChanged(dtsPath: string, content: string) {
  if (dtsMatchesDisk(dtsPath, content)) return;
  fs.mkdirSync(path.dirname(dtsPath), { recursive: true });
  fs.writeFileSync(dtsPath, content);
}

/** Debounced declaration write, used by the language server and Vite plugin. */
export function scheduleDtsWrite(dtsPath: string, content: string, delayMs = 50): void {
  const pending = timers.get(dtsPath);
  if (pending) clearTimeout(pending);
  timers.set(
    dtsPath,
    setTimeout(() => {
      timers.delete(dtsPath);
      writeIfChanged(dtsPath, content);
    }, delayMs),
  );
}

/** Immediate write, used by the CLI and at build time. */
export function writeDtsNow(dtsPath: string, content: string): void {
  const pending = timers.get(dtsPath);
  if (pending) {
    clearTimeout(pending);
    timers.delete(dtsPath);
  }
  writeIfChanged(dtsPath, content);
}

/** Removes a generated declaration and cancels any pending write for it. */
export function removeDts(dtsPath: string): void {
  const pending = timers.get(dtsPath);
  if (pending) {
    clearTimeout(pending);
    timers.delete(dtsPath);
  }
  fs.rmSync(dtsPath, { force: true });
}

/**
 * Mark-and-sweep for sibling mode: under each root, delete every `*.d.arv.ts`
 * whose path is not in `keep` (orphans from offline renames/deletes).
 */
export function sweepSiblingDts(roots: string[], keep: Set<string>): void {
  const seen = new Set<string>();
  for (const root of roots) {
    const absRoot = path.resolve(root);
    if (seen.has(absRoot)) continue;
    seen.add(absRoot);
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(absRoot, { recursive: true, withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of entries) {
      if (!entry.isFile() || !entry.name.endsWith(".d.arv.ts")) continue;
      const full = path.resolve(entry.parentPath, entry.name);
      if (!keep.has(full)) removeDts(full);
    }
  }
}
