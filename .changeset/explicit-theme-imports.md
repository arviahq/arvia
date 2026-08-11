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

Require explicit theme imports — no ambient theme environment

Token groups, recipes, and shared styles are only visible when imported. Passing `theme` / `env` into the Vite plugin, CLI, or `compile()` no longer makes unimported names resolve.

**Breaking changes**

- Components must `import { color, space, … } from "./theme.arv"` (or another module) before using those names. Unimported refs are compile errors (ARV240), with did-you-mean suggestions.
- `arvia({ theme: "…" })` is no longer required for token resolution. The option still drives `virtual:arvia/tokens` and HMR for the theme file; it does not seed a global ThemeEnv into every compile.
- Callers that previously relied on ambient theme injection (plugin, Storybook, LSP, playground) must import what they use. Prefer `compileWithImports` / `analyzeWithImports` when resolving cross-file imports in tooling.

**Migration**

```arv
import { color, space, radius } from "./theme.arv"

component Button {
  base {
    padding: space.3 space.4
    background: color.primary
    border-radius: radius.md
  }
}
```

Side-effect import the theme once from your app entry so its CSS ships (`import "./theme.arv"`). Relative paths only; the `.arv` extension is required.
