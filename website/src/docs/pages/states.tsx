import { DocArticle } from "../../components/docs/DocArticle";
import { DocH2 } from "../../components/docs/DocH2";
import { DocP } from "../../components/docs/DocP";
import { DocCallout } from "../../components/docs/DocCallout";
import { DocCode } from "../../components/docs/DocCode";
import type { DocPageMeta } from "../registry";

export const statesMeta: DocPageMeta = {
  slug: "states",
  title: <fbt desc="Docs page title — States">{"States"}</fbt>,
  description: (
    <fbt desc="Docs page description — Hover, focus, and more.">
      {"Style hover, focus, active, and other states with &."}
    </fbt>
  ),
  nav: { section: "language", order: 13 },
  searchText:
    'Style interaction states with & followed directly by a pseudo-class, pseudo-element, or attribute selector, nested inside a style or component slot. & is always the element the style is on: style button { background: color.primary; &:hover { filter: brightness(1.05); } &:active { transform: translateY(1px); } &:disabled { opacity: 0.5; } &[data-state="open"] { outline: 2px solid color.primary; } } A combinator or descendant selector after & — & > svg, & .child — is a compile error (ARV250): a style only ever styles the element it is put on, never a descendant. The "group hover" pattern (restyle a child when its ancestor is hovered) has a context-ref syntax reserved for it — ${card}:hover & { } — but that syntax is parsed and not yet compiled: it produces no CSS today, so there is no working way to write it yet. Related: Styles, Components, Variants and when.',
};

export function StatesPage() {
  return (
    <DocArticle meta={statesMeta}>
      <DocP>
        <fbt desc="Docs content — states: what">
          {
            "Style interaction states with `&` followed directly by a pseudo-class, pseudo-element, or attribute selector, nested inside a `style` or a component slot block. `&` is always the element the style sits on:"
          }
        </fbt>
      </DocP>
      <DocCode
        label={"src/button.arv"}
        code={`style button {
  background: color.primary

  &:hover { filter: brightness(1.05) }
  &:active { transform: translateY(1px) }
  &:disabled { opacity: 0.5 }
  &[data-state="open"] { outline: 2px solid color.primary }
}`}
      />
      <DocCallout tone="warning">
        <fbt desc="Docs note — states: self only">
          {
            "A combinator or descendant selector after `&` — `& > svg`, `& .child` — is a compile error (`ARV250`): a `style` only ever styles the element it's put on, never a descendant."
          }
        </fbt>
      </DocCallout>
      <DocH2>
        <fbt desc="Docs content — heading: group hover">{"Reacting to an ancestor's state"}</fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — states: group hover">
          {
            "The classic \"group hover\" pattern — restyle a child when its container is hovered — can't be written from the parent, since a style can't reach a descendant. Write it from the child with a context ref that names the ancestor: `${card}:hover & { }`."
          }
        </fbt>
      </DocP>
      <DocCode
        label={"src/card-title.arv"}
        code={`import { card } from "./card.arv"

style cardTitle {
  color: color.text

  \${card}:hover & {
    color: color.primary
  }
}`}
      />
      <DocP>
        <fbt desc="Docs content — states: context refs emit">
          {
            "That emits `.card_…:hover .cardTitle_… { … }`. See [Styles](/docs/styles) for path forms (`Component`, `Component.slot`)."
          }
        </fbt>
      </DocP>
      <DocH2>
        <fbt desc="Docs content — heading: related">{"Related"}</fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — states: related">
          {
            "[Styles](/docs/styles) · [Components](/docs/components) · [Variants & when](/docs/variants)."
          }
        </fbt>
      </DocP>
    </DocArticle>
  );
}
