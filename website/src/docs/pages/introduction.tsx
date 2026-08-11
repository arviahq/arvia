import { DocArticle } from "../../components/docs/DocArticle";
import { DocH2 } from "../../components/docs/DocH2";
import { DocLi } from "../../components/docs/DocLi";
import { DocP } from "../../components/docs/DocP";
import { DocUl } from "../../components/docs/DocUl";
import { DocCallout } from "../../components/docs/DocCallout";
import { DocCode } from "../../components/docs/DocCode";
import type { DocPageMeta } from "../registry";

export const introductionMeta: DocPageMeta = {
  slug: "introduction",
  title: <fbt desc="Docs page title — Introduction">{"Introduction"}</fbt>,
  description: (
    <fbt desc="Docs page description — What Arvia is and how it works.">
      {"What Arvia is, and how it works — in a couple of minutes."}
    </fbt>
  ),
  nav: { section: "getting-started", order: 0 },
  searchText:
    "Arvia is a styling compiler. You write styles in .arv files — ordinary modules — and Arvia turns them into plain CSS plus a small typed export. Zero styling runtime. style produces a single class; component bundles named slots with variants and when. token, contract, theme implements, var, global, raw, keyframes. Framework-agnostic class-name API. Next: Installation and Quick start.",
};

export function IntroductionPage() {
  return (
    <DocArticle meta={introductionMeta}>
      <DocP>
        <fbt desc="Docs content — intro: what">
          {
            "Arvia is a styling compiler. You write your styles in `.arv` files — ordinary modules, imported like any other — and Arvia turns them into plain CSS plus a small, typed export you call from your app."
          }
        </fbt>
      </DocP>
      <DocP>
        <fbt desc="Docs content — intro: compiled">
          {
            "Nothing styling-related runs in the browser — every class name and CSS rule exists before your app starts. That keeps your pages fast and your styles fully typed."
          }
        </fbt>
      </DocP>
      <DocH2>
        <fbt desc="Docs content — heading: a tiny example">{"A tiny example"}</fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — intro: example lead-in">
          {"Start with a `style` when you need one class:"}
        </fbt>
      </DocP>
      <DocCode
        label={"button.arv"}
        code={`import { color } from "./tokens.arv"

style button {
  padding: 8px 16px
  border-radius: 6px
  background: color.primary
  color: white
}`}
      />
      <DocP>
        <fbt desc="Docs content — intro: usage lead-in">
          {"Importing it gives you a class name. Put it on your own markup:"}
        </fbt>
      </DocP>
      <DocCode
        label={"App.tsx"}
        code={`import { button } from "./button.arv"

<button className={button}>Save</button>`}
      />
      <DocCallout tone="info">
        <fbt desc="Docs note — intro: class names not elements">
          {
            "Arvia does not render React/Vue elements for you. It gives you class names (or a slot map from a [`component`](/docs/components)); you keep markup, refs, and events."
          }
        </fbt>
      </DocCallout>
      <DocH2>
        <fbt desc="Docs content — heading: what you can write">{"What you can write"}</fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — intro: constructs lead-in">
          {"An `.arv` file is made of a few building blocks:"}
        </fbt>
      </DocP>
      <DocUl>
        <DocLi>
          <fbt desc="Docs list — token">
            {"[`token`](/docs/tokens) — named design values like colors and spacing."}
          </fbt>
        </DocLi>
        <DocLi>
          <fbt desc="Docs list — contract">
            {
              "[`contract` + `theme implements`](/docs/contracts) — interchangeable token sets for named skins."
            }
          </fbt>
        </DocLi>
        <DocLi>
          <fbt desc="Docs list — var">
            {"[`var`](/docs/vars) — a typed value you set imperatively at runtime."}
          </fbt>
        </DocLi>
        <DocLi>
          <fbt desc="Docs list — style">
            {"[`style`](/docs/styles) — one self-styling class, optionally with `composes`."}
          </fbt>
        </DocLi>
        <DocLi>
          <fbt desc="Docs list — component">
            {
              "[`component`](/docs/components) — multi-part UI with [`slots`](/docs/slots), [`variant` / `when`](/docs/variants)."
            }
          </fbt>
        </DocLi>
        <DocLi>
          <fbt desc="Docs list — global">
            {"[`global` and `raw`](/docs/global) — document-level CSS like resets and body styles."}
          </fbt>
        </DocLi>
        <DocLi>
          <fbt desc="Docs list — keyframes">
            {"[`keyframes`](/docs/keyframes) — a named, importable CSS animation."}
          </fbt>
        </DocLi>
      </DocUl>
      <DocH2>
        <fbt desc="Docs content — heading: why arvia">{"Why Arvia"}</fbt>
      </DocH2>
      <DocUl>
        <DocLi>
          <fbt desc="Docs list — why zero runtime">
            {
              "Zero styling runtime — the browser sees static CSS and class-name strings; shared recipe helpers only join those strings when a component is highly combinatorial."
            }
          </fbt>
        </DocLi>
        <DocLi>
          <fbt desc="Docs list — why typed">
            {"Typed — variant props and token names are checked, with editor autocomplete."}
          </fbt>
        </DocLi>
        <DocLi>
          <fbt desc="Docs list — why agnostic">
            {
              "Framework-agnostic — anything that renders a `class` attribute works: React, Preact, Vue, and more."
            }
          </fbt>
        </DocLi>
        <DocLi>
          <fbt desc="Docs list — why explicit modules">
            {
              "Explicit modules — every name comes from an `import`; there's no ambient theme or hidden global state."
            }
          </fbt>
        </DocLi>
      </DocUl>
      <DocH2>
        <fbt desc="Docs content — heading: next">{"Next"}</fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — intro: next">
          {
            "Ready? [Install Arvia](/docs/installation), then follow the [Quick start](/docs/quick-start). Prefer to learn by building? Jump into the [Tutorial](/docs/tutorial)."
          }
        </fbt>
      </DocP>
    </DocArticle>
  );
}
