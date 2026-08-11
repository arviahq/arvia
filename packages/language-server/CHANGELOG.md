# @arviahq/language-server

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

- 548b081: Stricter checking, a formatter, and a second wave of IDE features.

  **Compiler**
  - CSS validation in the checker (css-tree/mdn-data): ARV180 unknown property with did-you-mean quick fix, ARV181 value-syntax mismatch — both warnings, `css: false | 'names' | 'syntax'` to opt down. Values containing `var()`/`env()` or unresolved token refs are never judged.
  - Unused-code warnings: ARV171 unused component token, ARV172 unused file-local recipe (suppressed for the shared theme via the new `sharedEnvFile` option), ARV173 empty variant.
  - `formatArv`: canonical token-stream formatter that preserves comments and the source's single-line/multiline block decisions, and fails closed on any discrepancy.
  - Rule-level CSS source maps (`CompileResult.cssMap`), served through the vite plugin for devtools jump-to-source; `buildIR`/`emitCss` and the IR types are now public.

  **Language server**
  - Folding ranges, selection ranges, workspace symbols, document formatting, and semantic tokens (contextual slot/variant/token classification).
  - Compiled-CSS hover previews: hovering a component, slot, variant value, style, or keyframes name shows its generated CSS.
  - New browser-safe `@arviahq/language-server/browser` entry powering real completion, hovers, and color decorators in the website playground (no worker, no LSP transport).

  Also new (unpublished): a tree-sitter grammar (`packages/tree-sitter-arvia`) with Neovim setup docs, a Zed extension skeleton, and VS Code snippets in the `arvia` extension.

### Patch Changes

- Updated dependencies [548b081]
  - @arviahq/compiler@0.5.0

## 0.4.0

### Minor Changes

- 446dd84: Stronger types and richer IDE support for `.arv` files.

  **Compiler**
  - Variants without a `defaults` entry now emit **required** props (`tone: "a" | "b"` instead of `tone?:`), and the component function requires its props object when any variant is required. The responsive/container object form of a required variant requires `initial`. Omitting a no-default variant silently rendered an unstyled element before — add a `defaults` entry to make a variant optional again.
  - Theme-bearing files now export a typed `tokens` object: `import { tokens } from "./theme.arv"` gives `var(--arvia-…)` references (literal-typed) for moded themes and resolved literal values for single-mode themes, plus per-group unions like `ColorToken`. A component or style named `tokens` in a theme-bearing file is now an error (ARV125).
  - Did-you-mean diagnostics carry structured fix data (`Diagnostic.fix`), exported as `DiagnosticFix`.

  **Language server**
  - Find references: tokens, recipes, keyframes, variants, values and slots — including cross-file fan-out through the shared theme from either direction.
  - Quick fixes: one-keystroke did-you-mean corrections, "insert defaults block" on components with required variants, and "remove unused slot" (with new hint-level lints anchoring the latter two).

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
