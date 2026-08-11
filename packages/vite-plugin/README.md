# @arviahq/vite-plugin

Framework-agnostic Vite plugin for `.arv` files: CSS + JS generation with HMR,
plus optional `.d.ts` emission. Most projects use a framework wrapper
(`@arviahq/vite-plugin-react`, `-vue`, `-preact`) instead of this package directly.

```ts
import { arvia } from "@arviahq/vite-plugin";

export default defineConfig({
  plugins: [arvia()],
});
```

## Options

| Option  | Type      | Default                    | Description                                                                 |
| ------- | --------- | -------------------------- | --------------------------------------------------------------------------- |
| `theme` | `string`  | `src/theme.arv` if present | Theme file for `virtual:arvia/tokens` and HMR (not an ambient token scope). |
| `dts`   | `boolean` | `true`                     | Emit sibling `*.d.arv.ts` next to each `.arv` (see below).                  |

### Virtual modules

| Id                             | Purpose                                                     |
| ------------------------------ | ----------------------------------------------------------- |
| `virtual:arvia/tokens`         | Re-exports the theme file's `tokens` + named group exports. |
| `virtual:arvia/tokens/<group>` | Default-exports one token group.                            |
| `virtual:arvia/css-manifest`   | Structured CSS manifest (see CSS output docs).              |

With `css.importStrategy: 'manual' | 'manifest'` (including `libraryMode`),
generated `.arv` JS modules are marked `moduleSideEffects: false` so unused
imports can tree-shake.

### Type checking with plain `tsc` (`dts`)

By default the plugin writes sibling declarations so you can typecheck `.arv`
imports with **plain `tsc`** — no `arvia-tsc`, no `plugins` entry:

`src/components/button.arv` → `src/components/button.d.arv.ts`

Add one compiler option:

```jsonc
// tsconfig.json
{
  "compilerOptions": {
    "allowArbitraryExtensions": true,
  },
}
```

```jsonc
// package.json
{ "scripts": { "typecheck": "tsc --noEmit" } }
```

Works with `moduleResolution: "bundler"` and `"nodenext"`.

Set `dts: false` to skip files and use `@arviahq/typescript-plugin` (tsserver
plugin + `arvia-tsc`) instead.

### Generating declarations in CI (`arvia gen`)

The `arvia` CLI materializes sibling declarations without running Vite:

```bash
arvia gen src            # writes **/*.d.arv.ts, sweeps orphans
arvia gen src --check    # exit 1 if any declaration is missing or stale (CI)
arvia gen src --watch    # regenerate on .arv changes
```
