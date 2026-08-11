import { DocArticle } from "../../components/docs/DocArticle";
import { DocH2 } from "../../components/docs/DocH2";
import { DocP } from "../../components/docs/DocP";
import { DocCallout } from "../../components/docs/DocCallout";
import { DocCode } from "../../components/docs/DocCode";
import type { DocPageMeta } from "../registry";

export const contractsMeta: DocPageMeta = {
  slug: "contracts",
  title: <fbt desc="Docs page title — Contracts">{"Contracts & theme implements"}</fbt>,
  description: (
    <fbt desc="Docs page description — Named, swappable skins.">
      {"Declare a typed shape once; give it as many named, coexisting skins as you need."}
    </fbt>
  ),
  nav: { section: "language", order: 3 },
  searchText:
    'A contract lists named slots with a type — <color>, <length>, or a union of types — and no value: the shape any theme must fill in. contract Banner { accent = <color>; surface = <color>; } A theme implements a contract by supplying every slot: theme spotlight implements Banner { accent = #635bff; surface = #f5f3ff; } theme subtle implements Banner { accent = #71717a; surface = #fafafa; } Each theme compiles to its own instance class and exports a small object: { className, ...slots }, with every slot already a var() reference — import { spotlight, subtle } from "./banner.arv". Reference a theme\'s slot directly in any style with theme.slot: background: spotlight.surface; border-color: spotlight.accent. Apply the theme by putting its className on a wrapping element: <div className={spotlight.className}>. Because a style\'s reference is baked to one specific theme, a contract with several implementers is for coexisting, author-chosen skins on the page at once — a highlighted vs. a subtle banner, a light-only code sample inside a dark-mode page — not for a single value that switches globally. For that, reach for a token\'s built-in modes/@dark instead. Related: Tokens, Vars, From Arvia 0.x.',
};

export function ContractsPage() {
  return (
    <DocArticle meta={contractsMeta}>
      <DocP>
        <fbt desc="Docs content — contracts: what">
          {
            "A `contract` lists named slots with a type and no value — the shape any theme must fill in:"
          }
        </fbt>
      </DocP>
      <DocCode
        label={"src/banner.arv"}
        code={`contract Banner {
  accent = <color>
  surface = <color>
}`}
      />
      <DocP>
        <fbt desc="Docs content — contracts: implements">
          {"A `theme … implements` a contract by supplying every slot it lists:"}
        </fbt>
      </DocP>
      <DocCode
        label={"src/banner.arv"}
        code={`theme spotlight implements Banner {
  accent = #635bff
  surface = #f5f3ff
}

theme subtle implements Banner {
  accent = #71717a
  surface = #fafafa
}`}
      />
      <DocCallout tone="info">
        <fbt desc="Docs note — contracts: type checked">
          {
            "A slot's declared type is checked against every theme's value — `accent = <color>` rejects a theme that assigns it a length or a bare keyword. Give a slot more than one acceptable shape with a union: `accent = <color> | <length>`."
          }
        </fbt>
      </DocCallout>
      <DocH2>
        <fbt desc="Docs content — heading: using a theme">{"Using a theme"}</fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — contracts: instance class">
          {
            "Each `theme` compiles to its own instance class and exports `{ className, ...slots }` — every slot already resolved to a `var()` reference. Reference a slot directly in any style with `theme.slot`, and apply the theme by putting its `className` on a wrapping element:"
          }
        </fbt>
      </DocP>
      <DocCode
        label={"src/banner.arv"}
        code={`import { spotlight } from "./banner.arv"

style banner {
  background: spotlight.surface
  border: 1px solid spotlight.accent
}`}
      />
      <DocCode
        label={"App.tsx"}
        code={`import { spotlight } from "./banner.arv"
import { banner } from "./banner.arv"

<div className={\`\${spotlight.className} \${banner}\`}>New in 1.0</div>`}
      />
      <DocCallout tone="warning">
        <fbt desc="Docs note — contracts: fixed skin not a toggle">
          {
            "A style's reference is baked to one specific theme (`spotlight.surface`, not \"whichever theme is active\") — so a contract with several implementers is for coexisting, author-chosen skins on the page at once, like a highlighted banner next to a subtle one. It is not a light/dark toggle: for a value that switches globally, reach for a [token](/docs/tokens)'s built-in `modes` / `@dark` instead."
          }
        </fbt>
      </DocCallout>
      <DocH2>
        <fbt desc="Docs content — heading: related">{"Related"}</fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — contracts: related">
          {"[Tokens](/docs/tokens) · [Vars](/docs/vars) · [.d.ts shapes](/docs/ts-projection)."}
        </fbt>
      </DocP>
    </DocArticle>
  );
}
