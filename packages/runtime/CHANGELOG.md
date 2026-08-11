# @arviahq/runtime

## 3.0.0

### Major Changes

- 5bef9e5: Require explicit theme imports — no ambient theme environment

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

## 2.1.0

### Minor Changes

- c59a3f2: Add per-component CSS output, a CSS manifest, SSR collection, and library mode

  Arvia can now emit a structured CSS tree in addition to the per-file CSS that the bundler merges for apps. A new `css.output` mode (`"component"`, the default) writes a deduplicated shared `global.css`, one `components/<Name>.css` per component, and a `manifest.json` — at build time and via `arvia gen --css`. `"single"` keeps the previous one-string-per-file behaviour.

  - **Compiler:** `CompileResult.cssParts` exposes the global / per-component / utility split (`combineCssParts` re-joins it to the existing `css`, byte-for-byte). New `buildCssBundle` / `buildCssManifest` / `splitTopLevelBlocks` aggregate a whole project, deduplicate shared global blocks, and promote keyframes shared by more than one component into `global.css`. `css.layers` wraps the output in cascade layers.
  - **Vite plugin:** `css.output`, `css.dir`, `css.layers`, `css.importStrategy`, and `css.libraryMode` options; structured output is written in `buildEnd`, stale files are swept, and the manifest is importable via `virtual:arvia/css-manifest`. The app bundling path and HMR are unchanged.
  - **New `@arviahq/runtime` package:** `collectArviaCss`, `ArviaCssCollector`, and `arviaCssLinks` resolve the manifest to the stylesheets a render actually used, for SSR and custom bundler integrations. `@arviahq/runtime/client` types the virtual manifest module.

  The default flips to component output, but existing apps need no change: bundled CSS is byte-identical and HMR behaves as before.
