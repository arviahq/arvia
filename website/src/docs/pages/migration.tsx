import { DocArticle } from "../../components/docs/DocArticle";
import { DocH2 } from "../../components/docs/DocH2";
import { DocLi } from "../../components/docs/DocLi";
import { DocP } from "../../components/docs/DocP";
import { DocUl } from "../../components/docs/DocUl";
import { DocCallout } from "../../components/docs/DocCallout";
import type { DocPageMeta } from "../registry";

export const migrationMeta: DocPageMeta = {
  slug: "migration",
  title: <fbt desc="Docs page title — Migration">{"Migration guides"}</fbt>,
  description: (
    <fbt desc="Docs page description — Migration hub">
      {"Move from another styling stack — or from Arvia 0.x — without a scavenger hunt."}
    </fbt>
  ),
  nav: { section: "migrate", order: 0 },
  searchText:
    "Migration guides hub Coming from Tailwind CSS Modules vanilla-extract Arvia 0.x recipes use compound variants mega theme block theme modes breaking changes",
};

export function MigrationPage() {
  return (
    <DocArticle meta={migrationMeta}>
      <DocP>
        <fbt desc="Docs content — migration hub intro">
          {
            "Pick the guide that matches where you’re coming from. Each one maps familiar habits onto tokens, variants, and compiled components."
          }
        </fbt>
      </DocP>

      <DocH2>
        <fbt desc="Docs h2 — migration from other tools">{"From another tool"}</fbt>
      </DocH2>
      <DocUl>
        <DocLi>
          <fbt desc="Docs li — migration hub tailwind">
            {"[Coming from Tailwind](/docs/from-tailwind) — utilities, `@apply`, and cva habits."}
          </fbt>
        </DocLi>
        <DocLi>
          <fbt desc="Docs li — migration hub css modules">
            {
              "[Coming from CSS Modules](/docs/from-css-modules) — file-local classes to slots and variants."
            }
          </fbt>
        </DocLi>
        <DocLi>
          <fbt desc="Docs li — migration hub ve">
            {
              "[Coming from vanilla-extract](/docs/from-vanilla-extract) — typed CSS-in-TS to `.arv`."
            }
          </fbt>
        </DocLi>
      </DocUl>

      <DocH2>
        <fbt desc="Docs h2 — migration from 0.x">{"From Arvia 0.x"}</fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — migration hub 0.x">
          {
            "Start with [Coming from Arvia 0.x](/docs/from-arvia-0) for the overall model shift. These notes cover specific constructs that were removed or relocated:"
          }
        </fbt>
      </DocP>
      <DocUl>
        <DocLi>
          <fbt desc="Docs li — migration hub recipes">
            {"[`recipe` / `use`](/docs/recipes) → `style` + `composes`"}
          </fbt>
        </DocLi>
        <DocLi>
          <fbt desc="Docs li — migration hub compound">
            {"[Compound variants](/docs/compound) → `when` blocks"}
          </fbt>
        </DocLi>
        <DocLi>
          <fbt desc="Docs li — migration hub theme">
            {"[Mega `theme { }` block](/docs/theme) → `token` groups"}
          </fbt>
        </DocLi>
        <DocLi>
          <fbt desc="Docs li — migration hub modes">
            {"[Theme modes](/docs/theme-modes) → `modes:` on `token`"}
          </fbt>
        </DocLi>
      </DocUl>

      <DocCallout tone="tip">
        <fbt desc="Docs tip — migration hub faq">
          {
            "Stuck on a specific error? Check [FAQ & troubleshooting](/docs/faq) and the [diagnostics reference](/docs/diagnostics)."
          }
        </fbt>
      </DocCallout>
    </DocArticle>
  );
}
