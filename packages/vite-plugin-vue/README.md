# @arviahq/vite-plugin-vue

The all-in-one Arvia package for Vue + Vite + TypeScript projects.

```bash
npm install -D @arviahq/vite-plugin-vue @vitejs/plugin-vue vue vue-tsc
```

Includes:

- **Vite plugin** — `import { arvia } from "@arviahq/vite-plugin-vue"`
- **`arvia` CLI** — `arvia gen`, token docs, Storybook generation
- **TypeScript plugin** — add to `tsconfig.json` when using `dts: false` (package name is `@arviahq/typescript-plugin`)

Example `vite.config.ts`:

```ts
import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import { arvia } from "@arviahq/vite-plugin-vue";

export default defineConfig({
  plugins: [arvia(), vue()],
});
```

## Type checking

With sibling `*.d.arv.ts` (default) and `allowArbitraryExtensions`, use plain
**`vue-tsc`**:

```jsonc
{
  "compilerOptions": {
    "allowArbitraryExtensions": true,
  },
}
```

```json
{
  "scripts": {
    "pretypecheck": "arvia gen src",
    "typecheck": "vue-tsc --noEmit"
  }
}
```

### Optional: virtual types only

```ts
arvia({ dts: false });
```

Then add `@arviahq/typescript-plugin` to `tsconfig` and use `arvia-tsc` from
`@arviahq/typescript-plugin` for plain `.ts` files. See
[`@arviahq/vite-plugin`](../vite-plugin/README.md#type-checking-with-plain-tsc-dts).

Lower-level packages (`@arviahq/vite-plugin`, `@arviahq/typescript-plugin`) are dependencies of this package and are not required for normal use.
