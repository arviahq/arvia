import { DocArticle } from "../../components/docs/DocArticle";
import { DocH2 } from "../../components/docs/DocH2";
import { DocP } from "../../components/docs/DocP";
import { DocCallout } from "../../components/docs/DocCallout";
import { DocCode } from "../../components/docs/DocCode";
import type { DocPageMeta } from "../registry";

export const componentsMeta: DocPageMeta = {
  slug: "components",
  title: <fbt desc="Docs page title — Components">{"Components"}</fbt>,
  description: (
    <fbt desc="Docs page description — Multi-part, multi-slot UI pieces.">
      {"A component is a multi-part UI piece with named slots, variants, and when conditions."}
    </fbt>
  ),
  nav: { section: "language", order: 6 },
  searchText:
    "component NAME { } declares a multi-part UI piece with one or more named slots — root always exists implicitly, others are declared by writing a bare block for them. component Button { base { display: inline-flex; padding: space.2 space.4; background: color.primary } icon { margin-right: space.1 } } A bare NAME { } block styles that slot directly; slot NAME { } is the same thing spelled explicitly, useful for registering a slot with no styles of its own so it still appears in the generated Slots type. Calling the component always returns an object keyed by slot name — never a plain string, even with only root: import { Button } from \"./button.arv\"; const classes = Button(); <button className={classes.root}><span className={classes.icon} /></button>. base can composes another (variant-less) style into the root slot: base composes focusRing { }, the same compile-time inlining as a style's own composes. variant NAME: default { arm { } arm2 { } } declares a named axis with an inline default arm; a variant with no : default is a required prop, checked by TypeScript. Each arm's body can hold plain declarations (root) or nested named-slot blocks. when axis == value && axis2 == value2 { } — replacing 0.x compound — applies its body only when every listed condition matches, matched against a slot the same way an arm is. Diagnostics: ARV260 default not an arm of its variant, ARV261 unknown variant in when, ARV262 unknown arm value in when, ARV263 contradictory when conditions. Related: Slots, Variants and when, Styles, Composition.",
};

export function ComponentsPage() {
  return (
    <DocArticle meta={componentsMeta}>
      <DocP>
        <fbt desc="Docs content — components: what">
          {
            "A `component` is a multi-part UI piece with named slots — a button with an icon, a card with a header and body. `root` always exists implicitly; declare more slots by writing a bare block for them:"
          }
        </fbt>
      </DocP>
      <DocCode
        label={"src/button.arv"}
        code={`component Button {
  base {
    display: inline-flex
    align-items: center
    padding: space.2 space.4
    background: color.primary
    color: white
  }

  icon {
    margin-right: space.1
  }
}`}
      />
      <DocP>
        <fbt desc="Docs content — components: calling">
          {
            'Calling the component always returns an object keyed by slot name — even a component with only `root` returns `{ root: "…" }`, never a plain string:'
          }
        </fbt>
      </DocP>
      <DocCode
        label={"App.tsx"}
        code={`import { Button } from "./button.arv"

const classes = Button();

<button className={classes.root}>
  <span className={classes.icon} />
  Save
</button>`}
      />
      <DocCallout tone="info">
        <fbt desc="Docs note — components: slot vs bare">
          {
            "A bare `NAME { }` block styles that slot directly. `slot NAME { }` is the explicit spelling of the same thing — reach for it to register a slot with no styles of its own, so it still shows up in the generated `ButtonSlots` type for variants/`when` to target."
          }
        </fbt>
      </DocCallout>
      <DocCallout tone="tip">
        <fbt desc="Docs note — components: base composes">
          {
            "`base composes focusRing { }` inlines another (variant-less) style's declarations into `root` at compile time — the same compile-time flattening as a plain `style`'s [`composes`](/docs/styles#composes)."
          }
        </fbt>
      </DocCallout>
      <DocH2>
        <fbt desc="Docs content — heading: variants">{"variant & when"}</fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — components: variants what">
          {
            "`variant NAME: default { }` declares a named axis with an inline default arm. Each arm's body can hold plain declarations (applying to `root`) or nested slot blocks:"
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
    sm { icon { width: 12px } }
    lg { icon { width: 20px } }
  }

  when tone == danger && size == sm {
    root { font-weight: 700 }
  }
}`}
      />
      <DocP>
        <fbt desc="Docs content — components: usage typed">
          {
            "`tone` has a default, so it's optional; `size` has none, so TypeScript requires it. `when` — replacing 0.x's `compound` — applies only when every listed condition matches, and can target any slot the same way an arm can:"
          }
        </fbt>
      </DocP>
      <DocCode
        label={"App.tsx"}
        code={`const a = Button({ size: "lg" });                      // tone defaults to "primary"
const b = Button({ tone: "danger", size: "sm" });        // root also gets the when's font-weight`}
      />
      <DocCallout tone="warning">
        <fbt desc="Docs note — components: diagnostics">
          {
            "Checked at compile time: a `: default` that names an arm which doesn't exist (`ARV260`), a `when` naming a variant that isn't declared (`ARV261`) or a value that isn't one of its arms (`ARV262`), and a `when` with contradictory conditions on the same axis (`ARV263`)."
          }
        </fbt>
      </DocCallout>
      <DocCallout tone="warning">
        <fbt desc="Docs note — components: context refs inert">
          {
            "Context refs (`${Path} middle & { }`) restyle this element when another in-scope style or component slot matches — e.g. `${Card}:hover &` or `${Card.icon}:focus &`. See [Styles](/docs/styles)."
          }
        </fbt>
      </DocCallout>
      <DocH2>
        <fbt desc="Docs content — heading: related">{"Related"}</fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — components: related">
          {
            "[Slots](/docs/slots) · [Variants & when](/docs/variants) · [Styles](/docs/styles) · [Composition](/docs/composition)."
          }
        </fbt>
      </DocP>
    </DocArticle>
  );
}
