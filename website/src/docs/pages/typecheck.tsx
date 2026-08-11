import { DocArticle } from "../../components/docs/DocArticle";
import { DocH2 } from "../../components/docs/DocH2";
import { DocP } from "../../components/docs/DocP";
import { DocCallout } from "../../components/docs/DocCallout";
import { DocCode } from "../../components/docs/DocCode";
import type { DocPageMeta } from "../registry";

export const typecheckMeta: DocPageMeta = {
  slug: "typecheck",
  title: <fbt desc="Docs page title — Type checking">{"Type checking"}</fbt>,
  description: (
    <fbt desc="Docs page description — Typecheck .arv imports.">
      {"Two ways to typecheck .arv imports: plain tsc, or virtual types."}
    </fbt>
  ),
  nav: { section: "tooling", order: 1 },
  searchText:
    "By default the Vite plugin writes sibling *.d.arv.ts next to each .arv file (button.arv → button.d.arv.ts). Add allowArbitraryExtensions true to your tsconfig so plain tsc resolves the imports — works with bundler and nodenext. The plugin writes the files whenever Vite runs; for CI or a fresh clone run arvia gen src first, or arvia gen src --check to assert they are in sync. Alternative: set dts: false and use @arviahq/typescript-plugin with arvia-tsc. Related: Vite plugin, CLI.",
};

export function TypecheckPage() {
  return (
    <DocArticle meta={typecheckMeta}>
      <DocP>
        <fbt desc="Docs content — typecheck: intro">
          {
            "Arvia gives you two ways to typecheck `.arv` imports. The default needs no special checker — just `tsc`."
          }
        </fbt>
      </DocP>
      <DocH2>
        <fbt desc="Docs content — heading: plain tsc">{"Plain tsc (default)"}</fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — typecheck: sibling">
          {
            "By default the Vite plugin writes a sibling declaration next to each source file (`button.arv` → `button.d.arv.ts`). Add one compiler option:"
          }
        </fbt>
      </DocP>
      <DocCode
        label={"tsconfig.json"}
        code={`{
  "compilerOptions": {
    "allowArbitraryExtensions": true
  }
}`}
      />
      <DocP>
        <fbt desc="Docs content — typecheck: generate">
          {
            "The plugin writes these files whenever Vite runs. For a standalone `tsc` — CI, or a fresh clone before the dev server has run — generate them first with the `arvia` CLI. A `pretypecheck` script runs automatically before `typecheck`:"
          }
        </fbt>
      </DocP>
      <DocCode
        label={"package.json"}
        code={`{
  "scripts": {
    "pretypecheck": "arvia gen src",
    "typecheck": "tsc --noEmit"
  }
}`}
      />
      <DocCallout tone="info">
        <fbt desc="Docs note — typecheck: commit or check">
          {
            'Commit the `*.d.arv.ts` files for zero-step clones, or keep generating them in CI / via the language server (VS Code setting `arvia.emitDeclarations`). Use `arvia gen src --check` to fail the build when declarations drift. Works with `moduleResolution: "bundler"` and `"nodenext"`. Migrate from central `.arvia/types` with `arvia migrate`.'
          }
        </fbt>
      </DocCallout>
      <DocH2>
        <fbt desc="Docs content — heading: virtual types">{"Virtual types (no files)"}</fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — typecheck: dts false">
          {
            "Prefer nothing on disk? Set `dts: false` in the plugin options and add `@arviahq/typescript-plugin`, which serves `.arv` types virtually inside tsserver. Typecheck with `arvia-tsc`, a thin `tsc` wrapper that loads the plugin:"
          }
        </fbt>
      </DocP>
      <DocCode
        label={"tsconfig.json"}
        code={`{
  "compilerOptions": {
    "plugins": [{ "name": "@arviahq/typescript-plugin" }]
  }
}`}
      />
      <DocCode
        label={"package.json"}
        code={`{ "scripts": { "typecheck": "arvia-tsc --noEmit" } }`}
      />
      <DocCallout tone="tip">
        <fbt desc="Docs note — typecheck: vue">
          {
            "With `allowArbitraryExtensions`, plain `vue-tsc` can resolve `.arv` imports. The Vue-aware `arvia-tsc` remains available when you opt out with `dts: false`."
          }
        </fbt>
      </DocCallout>
      <DocP>
        <fbt desc="Docs content — typecheck: related">
          {
            "Related: [Vite plugin](/docs/vite-plugin) · [CLI](/docs/cli) · [Frameworks](/docs/react)."
          }
        </fbt>
      </DocP>
    </DocArticle>
  );
}
