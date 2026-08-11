import type { FrameworkId } from "./frameworks";

/** Rewrite a React showcase App so Preact's import map can load it. */
export function adaptReactAppToPreact(source: string): string {
  return source
    .replace(/\bfrom\s+["']react["']/g, 'from "preact/hooks"')
    .replace(/\bfrom\s+["']react\/([^"']+)["']/g, 'from "preact/$1"');
}

/** Resolve the app source for a framework from a React (and optional Vue) pair. */
export function appSourceForFramework(
  framework: FrameworkId,
  apps: { react?: string; vue?: string } | undefined,
): string | undefined {
  if (!apps) return undefined;
  if (framework === "react") return apps.react;
  if (framework === "preact") return apps.react ? adaptReactAppToPreact(apps.react) : undefined;
  return apps.vue;
}
