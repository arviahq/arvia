# @arviahq/typescript-plugin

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

### Patch Changes

- Updated dependencies [5bef9e5]
  - @arviahq/compiler@3.0.0

## 2.1.0

### Patch Changes

- Updated dependencies [c59a3f2]
  - @arviahq/compiler@2.1.0

## 2.0.1

### Patch Changes

- @arviahq/compiler@2.0.1

## 2.0.0

### Patch Changes

- Updated dependencies [43731b8]
- Updated dependencies [7291b82]
  - @arviahq/compiler@2.0.0

## 1.0.0

### Patch Changes

- Updated dependencies [71a471b]
  - @arviahq/compiler@1.0.0

## 0.7.0

### Patch Changes

- Updated dependencies [b6876fb]
  - @arviahq/compiler@0.7.0

## 0.6.1

### Patch Changes

- Updated dependencies [ca59363]
- Updated dependencies [fb38c22]
  - @arviahq/compiler@0.6.1

## 0.6.0

### Patch Changes

- @arviahq/compiler@0.6.0

## 0.5.1

### Patch Changes

- b17ffdb: Update repository metadata for the GitHub org transfer to [arviahq/arvia](https://github.com/arviahq/arvia).
- Updated dependencies [b17ffdb]
  - @arviahq/compiler@0.5.1

## 0.5.0

### Minor Changes

- ebc412f: Add `@arviahq/vite-plugin-vue`, the Vue + Vite entrypoint for Arvia. Its `arvia-tsc` is Vue-aware: a new `@arviahq/typescript-plugin/vue-cli` entry loads the Vue language plugin alongside Arvia's, so `.arv` imports inside `.vue` single-file components typecheck with no on-disk `.d.ts` files — use it in place of `vue-tsc`.

### Patch Changes

- Updated dependencies [548b081]
  - @arviahq/compiler@0.5.0

## 0.4.0

### Patch Changes

- Updated dependencies [446dd84]
  - @arviahq/compiler@0.4.0

## 0.3.0

### Patch Changes

- @arviahq/compiler@0.3.0

## 0.2.0

### Minor Changes

- cd2d964: First public release under the `@arviahq` scope.
  - Design system compiler for `.arv` files (tokens, recipes, components, styles)
  - Vite plugin with HMR and `arvia` CLI
  - TypeScript virtual types via `@arviahq/typescript-plugin`
  - Language Server for editor diagnostics, completion, hover, rename, and more
  - VS Code extension (`arviahq.arvia`)

### Patch Changes

- Updated dependencies [cd2d964]
  - @arviahq/compiler@0.2.0
