import { DocArticle } from "../../components/docs/DocArticle";
import { DocP } from "../../components/docs/DocP";
import { DocCallout } from "../../components/docs/DocCallout";
import { DocCode } from "../../components/docs/DocCode";
import type { DocPageMeta } from "../registry";

export const compoundMeta: DocPageMeta = {
  slug: "compound",
  title: (
    <fbt desc="Docs page title — Compound variants (removed)">{"Compound variants (removed)"}</fbt>
  ),
  description: (
    <fbt desc="Docs page description — Removed in v2.">
      {"compound { } doesn't exist in v2 — use when instead."}
    </fbt>
  ),
  nav: { section: "migrate", order: 5 },
  searchText:
    "compound { } does not exist in the v2 grammar — writing it is a hard parse error. Use when axis == value && axis2 == value2 { } instead, matching with == and &&. compound { size: sm; tone: danger; root { } } becomes when size == sm && tone == danger { root { } }. See Variants and when for the full construct. Related: Variants and when, Components, Coming from Arvia 0.x.",
};

export function CompoundPage() {
  return (
    <DocArticle meta={compoundMeta}>
      <DocCallout tone="warning">
        <fbt desc="Docs note — compound: removed">
          {
            "`compound { }` doesn't exist in v2 — writing it is a hard parse error. Use [`when`](/docs/variants) instead, matching with `==` and `&&`."
          }
        </fbt>
      </DocCallout>
      <DocCode
        label={"0.x"}
        code={`compound {
  size: sm;
  tone: danger;

  root {
    font-weight: 700;
  }
}`}
      />
      <DocCode
        label={"v2"}
        code={`when size == sm && tone == danger {
  root { font-weight: 700 }
}`}
      />
      <DocP>
        <fbt desc="Docs content — compound: related">
          {
            "[Variants & when](/docs/variants) · [Components](/docs/components) · [Coming from Arvia 0.x](/docs/from-arvia-0)."
          }
        </fbt>
      </DocP>
    </DocArticle>
  );
}
