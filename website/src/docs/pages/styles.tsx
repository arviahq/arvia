import { DocArticle } from "../../components/docs/DocArticle";
import { DocH2 } from "../../components/docs/DocH2";
import { DocP } from "../../components/docs/DocP";
import { DocCallout } from "../../components/docs/DocCallout";
import { DocCode } from "../../components/docs/DocCode";
import type { DocPageMeta } from "../registry";

export const stylesMeta: DocPageMeta = {
  slug: "styles",
  title: <fbt desc="Docs page title — Styles">{"Styles"}</fbt>,
  description: (
    <fbt desc="Docs page description — The single-purpose CSS-producing construct.">
      {"A single class, always a plain string — the building block components are made of."}
    </fbt>
  ),
  nav: { section: "language", order: 5 },
  searchText:
    'style is a single-purpose construct: it always compiles to one class and always styles the element it\'s put on, never a descendant. style card { display: flex; padding: space.4; border-radius: radius.md; background: color.surface; &:hover { border-color: color.primary; } } import { card } from "./card.arv"; <div className={card}>. A style always exports a plain string — there\'s no variant/prop-driven version of style; put variants on a component instead. Nesting: & followed directly by a pseudo-class or attribute selector states the element itself — &:hover, &:disabled, &[data-state="open"]. A combinator or descendant selector after & — & > svg, & .child — is a compile error (ARV250): self-styling only, no reaching into children. Pull in another (variant-less) style\'s declarations with composes, written right after the style\'s name: style button composes focusRing { background: color.primary; }. composes inlines the composed style\'s declarations directly into the composing style\'s own single compiled class at compile time — button compiles to one class containing both focusRing\'s and its own declarations, composed declarations first, so button\'s own always win a property collision by source order. This is different from how a component\'s variant/when classes are joined: those really do concatenate multiple classes at runtime. Context refs (${path} middle & { }), for reacting to an ancestor\'s state from a descendant\'s own file, parse without error but are not implemented yet — they compile to no CSS today. Related: Components, Composition, States.',
};

export function StylesPage() {
  return (
    <DocArticle meta={stylesMeta}>
      <DocP>
        <fbt desc="Docs content — styles: what">
          {
            "`style` is a single-purpose construct: it always compiles to one class, and it always styles the element you put it on — never a descendant:"
          }
        </fbt>
      </DocP>
      <DocCode
        label={"src/card.arv"}
        code={`import { color, space, radius } from "./tokens.arv"

style card {
  display: flex
  padding: space.4
  border-radius: radius.md
  background: color.surface
  border: 1px solid color.border

  &:hover {
    border-color: color.primary
  }
}`}
      />
      <DocCode
        label={"App.tsx"}
        code={`import { card } from "./card.arv"

<div className={card}>…</div>`}
      />
      <DocCallout tone="info">
        <fbt desc="Docs note — styles: always a string">
          {
            "A `style` always exports a plain string — there's no prop-driven version of `style` itself. For a piece with variant axes or multiple named parts, reach for [`component`](/docs/components) instead."
          }
        </fbt>
      </DocCallout>
      <DocH2>
        <fbt desc="Docs content — heading: nesting">{"Nesting states"}</fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — styles: nesting">
          {
            "`&` followed directly by a pseudo-class, pseudo-element, or attribute selector states the element itself:"
          }
        </fbt>
      </DocP>
      <DocCode
        label={"src/button.arv"}
        code={`style button {
  background: color.primary

  &:hover { filter: brightness(1.05) }
  &:disabled { opacity: 0.5 }
  &[data-state="open"] { outline: 2px solid color.primary }
}`}
      />
      <DocCallout tone="warning">
        <fbt desc="Docs note — styles: self only">
          {
            "A combinator or descendant selector after `&` — `& > svg`, `& .child` — is a compile error (`ARV250`): self-styling only, with no way to reach into a child from a parent's `style`. Give the child its own `style`, and put shared parts under the same [`component`](/docs/components) if they need to coordinate."
          }
        </fbt>
      </DocCallout>
      <DocH2>
        <fbt desc="Docs content — heading: composes">{"composes"}</fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — styles: composes">
          {
            "Pull another (variant-less) style's declarations into this one with `composes`, written right after the style's name:"
          }
        </fbt>
      </DocP>
      <DocCode
        label={"src/focus-ring.arv"}
        code={`style focusRing {
  outline: none

  &:focus-visible {
    outline: 2px solid color.primary
    outline-offset: 2px
  }
}`}
      />
      <DocCode
        label={"src/button.arv"}
        code={`import { focusRing } from "./focus-ring.arv"

style button composes focusRing {
  display: inline-flex
  padding: space.2 space.4
  background: color.primary
}`}
      />
      <DocP>
        <fbt desc="Docs content — styles: composes result">
          {
            "`composes` inlines `focusRing`'s declarations directly into `button`'s own single compiled class at compile time — there is no second class, and no runtime cost. `button` still compiles to one class, containing both sets of declarations with the composed ones written first, so `button`'s own declarations win any property collision by plain CSS source order. Compose more than one style with a comma: `composes focusRing, surface`."
          }
        </fbt>
      </DocP>
      <DocCallout tone="info">
        <fbt desc="Docs note — composes: not concatenation">
          {
            "This is a different mechanism from how a `component`'s [`variant`/`when`](/docs/variants) classes combine — those really are separate classes concatenated at call time. `composes` is a compile-time merge with no separate class and no cascade-order concerns to manage."
          }
        </fbt>
      </DocCallout>
      <DocCallout tone="info">
        <fbt desc="Docs note — composes: variant-less only">
          {
            "You can only `composes` a style with no variants of its own — but since `style` never has variants (only `component` does), this just means composing another plain `style`."
          }
        </fbt>
      </DocCallout>
      <DocH2>
        <fbt desc="Docs content — heading: context refs">{"Context refs (not yet implemented)"}</fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — styles: context refs what">
          {
            "Since a style can't reach a descendant, restyling a child based on an ancestor's state is written as a context ref: `${path}` interpolates another imported style, followed by literal selector text, then `&` marking this element."
          }
        </fbt>
      </DocP>
      <DocCode
        label={"src/card-title.arv (parses, but compiles to no CSS today)"}
        code={`import { card } from "./card.arv"

style cardTitle {
  color: color.text

  \${card}:hover & {
    color: color.primary
  }
}`}
      />
      <DocCallout tone="warning">
        <fbt desc="Docs note — context refs: not implemented">
          {
            "This syntax parses without error, but the checker and code generator currently drop it silently — it produces **no CSS at all**. Don't reach for it yet; there's no working way today to restyle an element based on another component's state from outside that component."
          }
        </fbt>
      </DocCallout>
      <DocH2>
        <fbt desc="Docs content — heading: related">{"Related"}</fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — styles: related">
          {
            "[Components](/docs/components) · [Composition](/docs/composition) · [States](/docs/states)."
          }
        </fbt>
      </DocP>
    </DocArticle>
  );
}
