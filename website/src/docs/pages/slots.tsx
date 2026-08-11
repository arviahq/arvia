import { DocArticle } from "../../components/docs/DocArticle";
import { DocH2 } from "../../components/docs/DocH2";
import { DocP } from "../../components/docs/DocP";
import { DocCallout } from "../../components/docs/DocCallout";
import { DocCode } from "../../components/docs/DocCode";
import type { DocPageMeta } from "../registry";

export const slotsMeta: DocPageMeta = {
  slug: "slots",
  title: <fbt desc="Docs page title — Slots">{"Slots"}</fbt>,
  description: (
    <fbt desc="Docs page description — Naming the styleable parts of a component.">
      {"The named, styleable parts of a component — declared by use or with the slot keyword."}
    </fbt>
  ),
  nav: { section: "language", order: 7 },
  searchText:
    "A slot is a named, styleable part of a component. root always exists, whether or not you write it. Every other slot is declared by use — write a bare identifier block for it anywhere in the component and it exists: component Card { base { } media { } body { } }. Give a slot no styles of its own but still want it in the generated Slots type — say, a slot only ever styled by a variant or when — declare it explicitly instead: slot footer { }. Slot scoping is entirely local to the component that declares it: there is no Other.slot syntax to reach into a different component's slots from outside, and a component's own variant/when bodies can only target its own slots, never another component's. Calling a component returns one class string per declared slot: const c = Card(); <div className={c.root}><img className={c.media} /></div>. A slot with no matching decl anywhere — no base, no matching variant arm, no matching when — compiles to an empty string for that combination, which is safe to pass to className. Context refs, for reacting to another component's slot from this one, parse but are not implemented yet and compile to no CSS. Related: Components, Variants and when, Styles.",
};

export function SlotsPage() {
  return (
    <DocArticle meta={slotsMeta}>
      <DocP>
        <fbt desc="Docs content — slots: what">
          {
            "A slot is a named, styleable part of a [`component`](/docs/components). `root` always exists, whether or not you write it. Every other slot is **declared by use** — write a bare identifier block for it anywhere in the component and it exists:"
          }
        </fbt>
      </DocP>
      <DocCode
        label={"src/card.arv"}
        code={`component Card {
  base {
    display: flex
    flex-direction: column
  }

  media {
    aspect-ratio: 16 / 9
    object-fit: cover
  }

  body {
    padding: space.4
  }
}`}
      />
      <DocCode
        label={"App.tsx"}
        code={`import { Card } from "./card.arv"

const c = Card();

<div className={c.root}>
  <img className={c.media} src="…" />
  <div className={c.body}>…</div>
</div>`}
      />
      <DocH2>
        <fbt desc="Docs content — heading: explicit">{"Explicit registration"}</fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — slots: explicit what">
          {
            "A slot that gets no styles of its own in `base` — say, one only ever styled by a `variant` arm or a `when` — still needs to exist for TypeScript to know about it. Register it explicitly with `slot`:"
          }
        </fbt>
      </DocP>
      <DocCode
        label={"src/badge.arv"}
        code={`component Badge {
  base { display: inline-flex }
  slot icon { }

  variant tone: info {
    danger { icon { color: color.danger } }
  }
}`}
      />
      <DocCallout tone="info">
        <fbt desc="Docs note — slots: bare vs slot keyword">
          {
            "`icon { color: red }` and `slot icon { color: red }` compile to exactly the same CSS — the `slot` keyword only matters when the block would otherwise be empty, since an empty bare block and a missing slot are indistinguishable without it."
          }
        </fbt>
      </DocCallout>
      <DocH2>
        <fbt desc="Docs content — heading: scoping">{"Scoping is local"}</fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — slots: scoping">
          {
            "A component's slots are entirely its own. There's no `Other.slot` syntax to reach into a different component from outside, and a `variant`/`when` body can only target slots declared on the *same* component — never another one."
          }
        </fbt>
      </DocP>
      <DocCallout tone="warning">
        <fbt desc="Docs note — slots: context refs inert">
          {
            "Context refs (`${Path} middle & { }`) restyle this element from another in-scope style or component slot — e.g. an icon reacting to `${Card}:hover`. See [Styles](/docs/styles)."
          }
        </fbt>
      </DocCallout>
      <DocCallout tone="tip">
        <fbt desc="Docs note — slots: empty is safe">
          {
            "A slot with no matching declaration for a given call — no `base`, no matching variant arm, no matching `when` — resolves to an empty string for that combination, which is always safe to pass straight to `className`."
          }
        </fbt>
      </DocCallout>
      <DocH2>
        <fbt desc="Docs content — heading: related">{"Related"}</fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — slots: related">
          {
            "[Components](/docs/components) · [Variants & when](/docs/variants) · [Styles](/docs/styles)."
          }
        </fbt>
      </DocP>
    </DocArticle>
  );
}
