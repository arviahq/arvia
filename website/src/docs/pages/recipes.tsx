import { DocArticle } from "../../components/docs/DocArticle";
import { DocP } from "../../components/docs/DocP";
import { DocCallout } from "../../components/docs/DocCallout";
import { DocCode } from "../../components/docs/DocCode";
import type { DocPageMeta } from "../registry";

export const recipesMeta: DocPageMeta = {
  slug: "recipes",
  title: <fbt desc="Docs page title — Recipes (removed)">{"Recipes & use (removed)"}</fbt>,
  description: (
    <fbt desc="Docs page description — Removed in v2.">
      {"recipe and use don't exist in v2 — use style + composes instead."}
    </fbt>
  ),
  nav: { section: "migrate", order: 4 },
  searchText:
    "recipe NAME { } and use NAME; do not exist in the v2 grammar — writing them is a hard parse error, not a deprecation warning. Use style NAME { } and a composes clause on the header instead. recipe FocusRing { outline: none; } / use FocusRing; becomes style focusRing { outline: none; } and style button composes focusRing { }. composes inlines the composed style's declarations into the composing style's single compiled class at compile time — it is a real, separately importable, separately reusable construct rather than a macro. Related: Styles, Composition, Coming from Arvia 0.x.",
};

export function RecipesPage() {
  return (
    <DocArticle meta={recipesMeta}>
      <DocCallout tone="warning">
        <fbt desc="Docs note — recipes: removed">
          {
            "`recipe` and `use` don't exist in v2 — writing them is a hard parse error, not a deprecation warning. Use [`style`](/docs/styles) with a `composes` clause on the header instead."
          }
        </fbt>
      </DocCallout>
      <DocP>
        <fbt desc="Docs content — recipes: mapping">
          {"0.x's `recipe` + `use` map onto v2's `style` + `composes`:"}
        </fbt>
      </DocP>
      <DocCode
        label={"0.x"}
        code={`recipe FocusRing {
  outline: none;
}

component Button {
  base {
    background: color.primary;
    use FocusRing;
  }
}`}
      />
      <DocCode
        label={"v2"}
        code={`style focusRing {
  outline: none
}

component Button {
  base composes focusRing {
    background: color.primary
  }
}`}
      />
      <DocP>
        <fbt desc="Docs content — recipes: composes note">
          {
            "`composes` splices the composed style's declarations into the composing side's single compiled class at compile time, so it behaves like `use`'s flattening in spirit — but `focusRing` here is a real, standalone, independently importable `style`, not a macro that only exists inline."
          }
        </fbt>
      </DocP>
      <DocP>
        <fbt desc="Docs content — recipes: related">
          {
            "[Styles](/docs/styles) · [Composition](/docs/composition) · [Coming from Arvia 0.x](/docs/from-arvia-0)."
          }
        </fbt>
      </DocP>
    </DocArticle>
  );
}
