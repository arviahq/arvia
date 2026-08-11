import { DocArticle } from "../../components/docs/DocArticle";
import { DocH2 } from "../../components/docs/DocH2";
import { DocLi } from "../../components/docs/DocLi";
import { DocP } from "../../components/docs/DocP";
import { DocUl } from "../../components/docs/DocUl";
import { DocCallout } from "../../components/docs/DocCallout";
import { DocCode } from "../../components/docs/DocCode";
import type { DocPageMeta } from "../registry";
import cartSource from "../../playground/components/showcase-cart.arv?raw";
import cartApp from "../../playground/components/showcase-cart.app.txt?raw";
import todoSource from "../../playground/components/showcase-todo.arv?raw";
import todoApp from "../../playground/components/showcase-todo.app.txt?raw";
import productCardSource from "../../playground/components/showcase-product-card.arv?raw";
import productCardApp from "../../playground/components/showcase-product-card.app.txt?raw";
import { playgroundHref } from "../../playground/share";

const productCardLink = `[Product card](${playgroundHref(productCardSource, productCardApp)})`;
const cartLink = `[Shopping cart](${playgroundHref(cartSource, cartApp)}) — qty controls and totals`;
const todoLink = `[Todo list](${playgroundHref(todoSource, todoApp)}) — toggle, add, remove`;

export const quick_startMeta: DocPageMeta = {
  slug: "quick-start",
  title: <fbt desc="Docs page title — Quick start">{"Quick start"}</fbt>,
  description: (
    <fbt desc="Docs page description — Build a button with one variant.">
      {"Build a themed button with one variant, in four small steps."}
    </fbt>
  ),
  nav: { section: "getting-started", order: 2 },
  searchText:
    "Add tokens, write a component with variant tone, call Button() for slot classes. Variants live on component, not style. Playground Examples: product card, shopping cart, todo list. Next: Tutorial, Components, Variants.",
};

export function QuickStartPage() {
  return (
    <DocArticle meta={quick_startMeta}>
      <DocP>
        <fbt desc="Docs content — quickstart: intro">
          {
            "This builds a small button with one variant. It assumes you finished [Installation](/docs/installation)."
          }
        </fbt>
      </DocP>
      <DocH2>
        <fbt desc="Docs content — heading: add tokens">{"1. Add two tokens"}</fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — quickstart: tokens">
          {"Tokens are named values your styles reuse. Add two colors:"}
        </fbt>
      </DocP>
      <DocCode
        label={"src/tokens.arv"}
        code={`token color {
  primary = #635bff
  danger = #e5484d
}`}
      />
      <DocH2>
        <fbt desc="Docs content — heading: write a component">{"2. Write a component"}</fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — quickstart: component">
          {
            "A [`component`](/docs/components) has a `base` (always applied to `root`) and `variant` blocks — named axes you switch from the call site. `variant tone: primary` declares the axis and its default arm inline:"
          }
        </fbt>
      </DocP>
      <DocCode
        label={"src/button.arv"}
        code={`import { color } from "./tokens.arv"

component Button {
  base {
    padding: 8px 16px
    border: none
    border-radius: 6px
    color: white
    cursor: pointer
  }

  variant tone: primary {
    primary { background: color.primary }
    danger { background: color.danger }
  }
}`}
      />
      <DocH2>
        <fbt desc="Docs content — heading: use it">{"3. Use it"}</fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — quickstart: usage">
          {
            "Importing a component gives you a function. Call it to get a slot map — `root` is always there — and the `tone` prop is typed from the `.arv` source:"
          }
        </fbt>
      </DocP>
      <DocCode
        label={"src/App.tsx"}
        code={`import { Button } from "./button.arv"

export function App() {
  const save = Button();                 // tone: "primary"
  const del = Button({ tone: "danger" });

  return (
    <>
      <button className={save.root}>Save</button>
      <button className={del.root}>Delete</button>
    </>
  );
}`}
      />
      <DocH2>
        <fbt desc="Docs content — heading: what shipped">{"4. See what shipped"}</fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — quickstart: output">
          {
            "Arvia emitted static CSS with stable, hashed class names — no runtime. In development the names stay readable so you can decode them in DevTools; production builds shorten them to compact hashes:"
          }
        </fbt>
      </DocP>
      <DocCode
        label={"generated CSS (excerpt)"}
        lang={"css"}
        code={`.Button_root_05uk7a { padding: 8px 16px; border-radius: 6px; color: white; }
.Button_tone_primary_05uk7a { background: #635bff; }
.Button_tone_danger_05uk7a { background: #e5484d; }`}
      />
      <DocCallout tone="tip">
        <fbt desc="Docs note — quickstart: playground">
          {
            "Paste any `.arv` example into the playground to see the CSS, JS, and types it compiles to."
          }
        </fbt>
      </DocCallout>
      <DocH2>
        <fbt desc="Docs content — heading: quickstart examples">{"Real UI examples"}</fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — quickstart: examples lead">
          {
            "When you're ready for something richer than a button, open these playground Examples — each pairs an `.arv` file with a React App:"
          }
        </fbt>
      </DocP>
      <DocUl>
        <DocLi>{productCardLink}</DocLi>
        <DocLi>{cartLink}</DocLi>
        <DocLi>{todoLink}</DocLi>
      </DocUl>
      <DocCallout tone="info">
        <fbt desc="Docs note — quickstart: style vs component">
          {
            "A plain [`style`](/docs/styles) is for one class with no props. Variants, slots, and `when` live on [`component`](/docs/components)."
          }
        </fbt>
      </DocCallout>
      <DocH2>
        <fbt desc="Docs content — heading: where next">{"Where next"}</fbt>
      </DocH2>
      <DocUl>
        <DocLi>
          <fbt desc="Docs list — next tutorial">
            {"[Tutorial](/docs/tutorial) — build a real UI, one concept at a time."}
          </fbt>
        </DocLi>
        <DocLi>
          <fbt desc="Docs list — next playground">
            {"[Playground](/playground) — Examples, language recipes, and atoms."}
          </fbt>
        </DocLi>
        <DocLi>
          <fbt desc="Docs list — next components">
            {"[Components](/docs/components) — slots, base, and composes."}
          </fbt>
        </DocLi>
        <DocLi>
          <fbt desc="Docs list — next variants">
            {"[Variants & when](/docs/variants) — everything variant and when can do."}
          </fbt>
        </DocLi>
      </DocUl>
    </DocArticle>
  );
}
