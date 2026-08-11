import { DocArticle } from "../../components/docs/DocArticle";
import { DocH2 } from "../../components/docs/DocH2";
import { DocP } from "../../components/docs/DocP";
import { DocCallout } from "../../components/docs/DocCallout";
import { DocCode } from "../../components/docs/DocCode";
import { DocTable } from "../../components/docs/DocTable";
import type { DocPageMeta } from "../registry";

export const cliMeta: DocPageMeta = {
  slug: "cli",
  title: <fbt desc="Docs page title — CLI">{"CLI"}</fbt>,
  description: (
    <fbt desc="Docs page description — The arvia gen command.">
      {"arvia gen: declarations, token catalogs, and Storybook stories."}
    </fbt>
  ),
  nav: { section: "tooling", order: 2 },
  searchText:
    "The arvia CLI ships with every framework package. arvia gen writes sibling *.d.arv.ts — run it before tsc in CI. Flags: --check, --watch. arvia migrate removes .arvia/types and updates tsconfig for the sibling cutover. arvia gen --docs / --storybook for catalogs and CSF. Related: Type checking, Token docs, Storybook.",
};

export function CliPage() {
  return (
    <DocArticle meta={cliMeta}>
      <DocP>
        <fbt desc="Docs content — cli: what">
          {
            "The `arvia` CLI ships with every framework package. Its one command, `gen`, has three modes: emit type declarations (the default), a token catalog (`--docs`), or Storybook stories (`--storybook`)."
          }
        </fbt>
      </DocP>
      <DocH2>
        <fbt desc="Docs content — heading: declarations">{"Declarations"}</fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — cli: declarations">
          {
            "`arvia gen src` compiles every `.arv` file and writes sibling `*.d.arv.ts` declarations. Run it before `tsc` in CI so types exist without starting Vite:"
          }
        </fbt>
      </DocP>
      <DocCode
        label={"terminal"}
        code={`arvia gen src           # writes **/*.d.arv.ts
arvia gen src --check   # exit 1 if any declaration is missing or stale
arvia gen src --watch   # regenerate on .arv changes`}
      />
      <DocTable
        headers={[
          <fbt desc="CLI table header — flag">{"Flag"}</fbt>,
          <fbt desc="CLI table header — meaning">{"Meaning"}</fbt>,
        ]}
        rows={[
          [
            "--check",
            <fbt desc="CLI cell — check">
              {"Compare to disk; exit non-zero if anything would change."}
            </fbt>,
          ],
          [
            "--watch",
            <fbt desc="CLI cell — watch">{"Re-run when `.arv` files change."}</fbt>,
          ],
          [
            "--theme <path>",
            <fbt desc="CLI cell — theme">{"Shared theme file path for tooling."}</fbt>,
          ],
        ]}
      />
      <DocH2>
        <fbt desc="Docs content — heading: migrate">{"Migrate"}</fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — cli: migrate">
          {
            "Coming from central `.arvia/types` / `rootDirs`? `arvia migrate` removes the old tree, strips `rootDirs`, adds `allowArbitraryExtensions`, then tell you to run `arvia gen`:"
          }
        </fbt>
      </DocP>
      <DocCode
        label={"terminal"}
        code={`arvia migrate
arvia gen src`}
      />
      <DocH2>
        <fbt desc="Docs content — heading: catalogs and stories">{"Catalogs & stories"}</fbt>
      </DocH2>
      <DocCode
        label={"terminal"}
        code={`# Token catalog (Markdown or JSON)
arvia gen --docs --theme src/theme.arv --out docs/tokens

# Storybook CSF stories from every component
arvia gen --storybook --theme src/theme.arv --out stories src`}
      />
      <DocCallout tone="info">
        <fbt desc="Docs note — cli: on-demand">
          {
            "`--docs` and `--storybook` load their generator package on demand (`@arviahq/docs`, `@arviahq/storybook`) — install the one you use. See [Token docs](/docs/token-docs) and [Storybook](/docs/storybook)."
          }
        </fbt>
      </DocCallout>
      <DocP>
        <fbt desc="Docs content — cli: related">
          {"Related: [Type checking](/docs/typecheck) · [Storybook](/docs/storybook)."}
        </fbt>
      </DocP>
    </DocArticle>
  );
}
