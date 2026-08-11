import path from "node:path";

/**
 * Maps a `.arv` source file to its sibling declaration for
 * `allowArbitraryExtensions`: `button.arv` → `button.d.arv.ts`.
 *
 * TypeScript resolves `import … from "./button.arv"` by looking for
 * `button.d.arv.ts` next to the source when that compiler option is on.
 */
export function arbitraryDtsPathFor(arvAbsPath: string): string {
  const dir = path.dirname(arvAbsPath);
  const base = path.basename(arvAbsPath, ".arv");
  return path.join(dir, `${base}.d.arv.ts`);
}
