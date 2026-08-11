import { DocArticle } from "../../components/docs/DocArticle";
import { DocH2 } from "../../components/docs/DocH2";
import { DocP } from "../../components/docs/DocP";
import { DocCallout } from "../../components/docs/DocCallout";
import { DocCode } from "../../components/docs/DocCode";
import type { DocPageMeta } from "../registry";

export const variantsMeta: DocPageMeta = {
  slug: "variants",
  title: <fbt desc="Docs page title — Variants">{"Variants & when"}</fbt>,
  description: (
    <fbt desc="Docs page description — Prop-driven style axes.">
      {"A named style axis on a component, with an inline default and typed props."}
    </fbt>
  ),
  nav: { section: "language", order: 8 },
  searchText:
    'A variant is a named axis of choices on a component, nested inside component { }. variant name: default { arms } declares the axis and its default arm in one line — a variant with no : default is a required prop. component Button { base { color: white } variant tone: primary { primary { background: color.primary } danger { background: color.danger } } variant size { sm { font-size: font.sm } lg { font-size: font.lg } } } Calling a component always returns an object keyed by slot name: const a = Button(); a.root; const b = Button({ tone: "danger", size: "lg" }); size has no inline default so it is a required prop. Styles for a specific combination — replacing 0.x compound — go in when, matching with == and &&: when tone == danger && size == sm { root { font-weight: 700 } }. Diagnostics: ARV260 (default not an arm of its variant), ARV261 (unknown variant referenced in when), ARV262 (unknown arm value in when), ARV263 (contradictory when conditions on the same axis). The standalone defaults { } block and compound { } block from 0.x do not parse in v2 at all — both are hard errors, not deprecation warnings; use the inline : default form and when respectively. Related: Components, Slots, Composition.',
};

export function VariantsPage() {
  return (
    <DocArticle meta={variantsMeta}>
      <DocP>
        <fbt desc="Docs content — variants: what">
          {
            "A `variant` is a named axis of choices on a [`component`](/docs/components) — like `tone` or `size`. `variant NAME: default { arms }` declares the axis and its default arm in one line:"
          }
        </fbt>
      </DocP>
      <DocCode
        label={"src/button.arv"}
        code={`component Button {
  base { color: white }

  variant tone: primary {
    primary { background: color.primary }
    danger  { background: color.danger }
  }

  variant size {
    sm { font-size: font.sm }
    lg { font-size: font.lg }
  }
}`}
      />
      <DocP>
        <fbt desc="Docs content — variants: usage">
          {
            "Calling a component always returns an object keyed by slot name — props are typed, and each value is a string union:"
          }
        </fbt>
      </DocP>
      <DocCode
        label={"App.tsx"}
        code={`import { Button } from "./button.arv"

const a = Button();                                  // tone: "primary" — size is required
const b = Button({ tone: "danger", size: "lg" });

<button className={b.root}>…</button>`}
      />
      <DocCallout tone="info">
        <fbt desc="Docs note — variants: required">
          {
            "`tone: primary` gives `tone` a default, so it's optional. `size` has no `: default`, so it's a **required** prop — passing an unlisted value for either is a TypeScript error. `variant NAME { … }` with no `: default` is the whole story for a required axis; there is no separate `defaults { }` block to add in v2."
          }
        </fbt>
      </DocCallout>
      <DocH2>
        <fbt desc="Docs content — heading: when">{"when — styling a combination"}</fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — variants: when what">
          {
            "Sometimes a style should apply only for a specific combination — a small danger button, say. `when` replaces 0.x's `compound` block: chain conditions with `==` and `&&`, matching a declared variant against one of its arms:"
          }
        </fbt>
      </DocP>
      <DocCode
        label={"src/button.arv"}
        code={`component Button {
  variant size { sm {} lg {} }
  variant tone: primary { primary {} danger {} }

  when tone == danger && size == sm {
    root {
      font-weight: 700
      text-transform: uppercase
    }
  }
}`}
      />
      <DocCallout tone="info">
        <fbt desc="Docs note — when: AND">
          {
            "The block applies only when every listed condition matches (`tone == danger` **and** `size == sm`). Add more `when` blocks for more combinations, and target a slot inside one — `when …  { icon { … } } ` — the same as inside `base` or a variant arm."
          }
        </fbt>
      </DocCallout>
      <DocCallout tone="warning">
        <fbt desc="Docs note — variants: diagnostics">
          {
            "Checked at compile time: `variant x: y` where `y` isn't an arm of `x` (`ARV260`), a `when` naming a variant that isn't declared (`ARV261`) or a value that isn't one of its arms (`ARV262`), and a `when` with contradictory conditions on the same axis, like `tone == a && tone == b` (`ARV263`)."
          }
        </fbt>
      </DocCallout>
      <DocCallout tone="warning">
        <fbt desc="Docs note — variants: legacy forms removed">
          {
            "0.x's standalone `defaults { axis: value; }` block and `compound { axis: value; … }` block don't parse in v2 at all — both are hard syntax errors, not deprecation warnings. Use the inline `variant axis: default { … }` form and [`when`](#when-styling-a-combination) instead."
          }
        </fbt>
      </DocCallout>
      <DocH2>
        <fbt desc="Docs content — heading: related">{"Related"}</fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — variants: related">
          {
            "[Components](/docs/components) · [Slots](/docs/slots) for styling a part from inside an arm · [Responsive](/docs/responsive) to switch a variant by breakpoint."
          }
        </fbt>
      </DocP>
    </DocArticle>
  );
}
