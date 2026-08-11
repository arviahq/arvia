# @arviahq/vite-plugin-react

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
  - @arviahq/vite-plugin@3.0.0
  - @arviahq/typescript-plugin@3.0.0

## 2.1.0

### Patch Changes

- Updated dependencies [c59a3f2]
  - @arviahq/vite-plugin@2.1.0
  - @arviahq/typescript-plugin@2.1.0

## 2.0.1

### Patch Changes

- Updated dependencies [8501b91]
  - @arviahq/vite-plugin@2.0.1
  - @arviahq/typescript-plugin@2.0.1

## 2.0.0

### Patch Changes

- @arviahq/typescript-plugin@2.0.0
- @arviahq/vite-plugin@2.0.0

## 1.0.0

### Patch Changes

- @arviahq/typescript-plugin@1.0.0
- @arviahq/vite-plugin@1.0.0

## 0.7.0

### Patch Changes

- @arviahq/typescript-plugin@0.7.0
- @arviahq/vite-plugin@0.7.0

## 0.6.1

### Patch Changes

- Updated dependencies [fb38c22]
  - @arviahq/vite-plugin@0.6.1
  - @arviahq/typescript-plugin@0.6.1

## 0.6.0

### Minor Changes

- 15ca346: Emit `.d.ts` files by default so consumers can typecheck `.arv` imports with plain `tsc` — no `arvia-tsc`, no tsserver plugin.

  `dts` now defaults to `"central"`: declarations are mirrored into `.arvia/types` (e.g. `src/components/stack.arv` → `.arvia/types/components/stack.arv.d.ts`), updated on save and at build with stale mirrors pruned. The plugin drops a self-ignoring `.gitignore` into that folder, so generated files are never committed and no root `.gitignore` change is needed. Consumers add `"rootDirs": ["src", ".arvia/types"]` to their tsconfig (with `moduleResolution: "bundler"`) and run plain `tsc --noEmit`; `arvia gen` (now also central by default) materializes the tree in CI.

  Set `dts: false` to opt out and keep the file-less `@arviahq/typescript-plugin` path, or `dts: true` / `"sibling"` to write `foo.arv.d.ts` next to each source file.

### Patch Changes

- Updated dependencies [15ca346]
  - @arviahq/vite-plugin@0.6.0
  - @arviahq/typescript-plugin@0.6.0

## 0.5.1

### Patch Changes

- b17ffdb: Update repository metadata for the GitHub org transfer to [arviahq/arvia](https://github.com/arviahq/arvia).
- Updated dependencies [b17ffdb]
  - @arviahq/vite-plugin@0.5.1
  - @arviahq/typescript-plugin@0.5.1

## 0.5.0

### Patch Changes

- Updated dependencies [ebc412f]
  - @arviahq/typescript-plugin@0.5.0
  - @arviahq/vite-plugin@0.5.0

## 0.4.0

### Patch Changes

- @arviahq/typescript-plugin@0.4.0
- @arviahq/vite-plugin@0.4.0

## 0.3.0

### Patch Changes

- @arviahq/vite-plugin@0.3.0
- @arviahq/typescript-plugin@0.3.0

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
  - @arviahq/vite-plugin@0.2.0
  - @arviahq/typescript-plugin@0.2.0
