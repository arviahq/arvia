---
"@arviahq/compiler": major
"@arviahq/vite-plugin": major
"@arviahq/vite-plugin-react": major
"@arviahq/vite-plugin-preact": major
"@arviahq/vite-plugin-vue": major
"@arviahq/typescript-plugin": major
"@arviahq/language-server": major
"@arviahq/docs": major
"@arviahq/storybook": major
"@arviahq/runtime": major
---

Require explicit theme imports and sibling `*.d.arv.ts` declarations

**Theme imports**

Token groups, recipes, and shared styles are only visible when imported. Passing `theme` / `env` into the Vite plugin, CLI, or `compile()` no longer makes unimported names resolve.

- Components must `import { color, space, … } from "./theme.arv"` before using those names (ARV240).
- `arvia({ theme: "…" })` still drives `virtual:arvia/tokens` and HMR; it does not seed a global ThemeEnv.

**Declarations (hard cut)**

- Default emit is sibling `button.d.arv.ts` (TypeScript `allowArbitraryExtensions`).
- Removed: central mode (`.arvia/types` + `rootDirs`), legacy `button.arv.d.ts`, `dts: "central" | "sibling" | DtsConfig`.
- `dts: true` (default) or omit → emit; `dts: false` → TypeScript plugin / `arvia-tsc`.
- Shared writers live on `@arviahq/compiler` / `@arviahq/compiler/dts-writer`.
- Language server writes siblings on clean compile (`arvia.emitDeclarations`, default on).
- TypeScript plugin serves virtual types only when no sibling exists on disk.
- `arvia gen` gains `--check` / `--watch`; `arvia migrate` removes `.arvia/types` and updates tsconfig.
- Vue: use plain `vue-tsc`; the Vue-aware `arvia-tsc` bin was removed from `@arviahq/vite-plugin-vue` (the `./vue-cli` entry only forwards with a deprecation warning).

**Migration**

```bash
arvia migrate
arvia gen src
```

Or by hand: delete `.arvia/types`, add `"allowArbitraryExtensions": true`, remove `rootDirs`, run `arvia gen src`.
