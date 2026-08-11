# @arviahq/typescript-plugin

TypeScript integration for `.arv` files. Two modes coexist:

1. **Sibling `*.d.arv.ts` on disk** (default with the Vite plugin / language
   server / `arvia gen`) — TypeScript resolves via `allowArbitraryExtensions`.
   This plugin **skips** virtual code when a sibling exists.
2. **Virtual types** — when no sibling is present (fresh clone, or `dts: false`),
   each `.arv` file is an in-memory module (the vue-tsc / Volar pattern).

Types depend only on component, slot and variant _names_ — never on token
values or recipes — so virtual mode needs no theme file. Style errors still
surface through `@arviahq/vite-plugin`.

## Editor types

Either of:

1. **VS Code + Arvia extension** — contributes this package as a tsserver plugin
   and nests `*.d.arv.ts` under `*.arv` in the explorer.
2. **Any editor (workspace TypeScript)** — add to `tsconfig.json`:

   ```jsonc
   { "compilerOptions": { "plugins": [{ "name": "@arviahq/typescript-plugin" }] } }
   ```

## CLI typechecking

`arvia-tsc` is a drop-in replacement for `tsc` when you opt out of siblings
(`dts: false`):

```bash
arvia-tsc --noEmit
arvia-tsc -p tsconfig.json --watch
```

For Vue SFCs, use plain **`vue-tsc`** with sibling declarations — the old
Vue-aware `arvia-tsc` entry (`./vue-cli`) only forwards to `vue-tsc` with a
deprecation warning.

## Notes

- Prefer keeping siblings in sync (`arvia gen`, Vite plugin, or the language
  server). Stale disk files shadow virtual types while they exist.
- Editors must use the workspace TypeScript version for tsconfig-based plugin
  loading; the VS Code extension path works with the bundled TS as well.
