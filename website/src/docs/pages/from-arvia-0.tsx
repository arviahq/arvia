import { DocArticle } from "../../components/docs/DocArticle";
import { DocH2 } from "../../components/docs/DocH2";
import { DocLi } from "../../components/docs/DocLi";
import { DocP } from "../../components/docs/DocP";
import { DocUl } from "../../components/docs/DocUl";
import { DocCallout } from "../../components/docs/DocCallout";
import { DocCode } from "../../components/docs/DocCode";
import { DocTable } from "../../components/docs/DocTable";
import type { DocPageMeta } from "../registry";

export const from_arvia_0Meta: DocPageMeta = {
  slug: "from-arvia-0",
  title: <fbt desc="Docs page title — Coming from Arvia 0.x">{"Coming from Arvia 0.x"}</fbt>,
  description: (
    <fbt desc="Docs page description — Migrating from 0.x.">
      {
        "component and slots stay — recipes, compound, defaults, and the ambient theme are what changed."
      }
    </fbt>
  ),
  nav: { section: "migrate", order: 3 },
  searchText:
    'Arvia v2 keeps the .arv extension, all of the tooling, and — importantly — component with slots; it is not dropped. What changed: recipe X { } / use X; do not parse at all in v2 — replaced by style X { } plus a composes clause, which inlines the composed style\'s declarations into one compiled class at compile time (not a second concatenated class). compound { } does not parse — replaced by when axis == value && axis2 == value2 { }. The standalone defaults { } block does not parse — replaced by an inline variant axis: default { arms } on the variant declaration itself; a variant with no : default is a required prop. An ambient theme { } block (referenced project-wide with no import) does not parse — split into token blocks (plain named value groups) and contract + theme NAME implements CONTRACT (typed, named, coexisting skins), each explicitly imported wherever used. modes: light | dark and @dark = value moved from the theme block onto an ordinary token block instead of the removed ambient theme. A raw @keyframes passthrough still parses verbatim; the new keyframes keyword is prefixed (arvia-kf-name) but not hashed, so names can still collide across files, and has no TypeScript/JavaScript projection at all — unlike token/contract/var/style/component. The module system did not change: ES import { x } from "./file.arv", every top-level declaration implicitly exported, import {} from "./file.arv" for side effects only. A worked example: recipe + use on a component\'s base becomes style + composes on that same component\'s base. Related: Files & imports, Components, Contracts and theme implements.',
};

const OLD_CARD = `recipe FocusRing {
  outline: none;
}

component Card {
  slots {
    avatar { width: 48px; height: 48px; border-radius: radius.full; }
    name { font-size: font.lg; }
  }

  base {
    display: flex;
    align-items: center;
    gap: space.4;
    padding: space.4;
    background: color.surface;
    use FocusRing;
  }

  variants {
    tone: primary | quiet;
  }

  defaults {
    tone: primary;
  }

  compound {
    tone: quiet;

    root { background: color.surfaceQuiet; }
  }
}`;

const NEW_CARD = `import { color, space, radius, font } from "./tokens.arv"

style focusRing {
  outline: none
}

component Card {
  base composes focusRing {
    display: flex
    align-items: center
    gap: space.4
    padding: space.4
    background: color.surface
  }

  avatar {
    width: 48px
    height: 48px
    border-radius: radius.full
  }

  name {
    font-size: font.lg
  }

  variant tone: primary {
    primary {}
    quiet { root { background: color.surfaceQuiet } }
  }
}`;

export function FromArvia0Page() {
  return (
    <DocArticle meta={from_arvia_0Meta}>
      <DocP>
        <fbt desc="Docs content — from-arvia-0: intro">
          {
            "Arvia v2 keeps the `.arv` extension, the CLI, the Vite plugin, the language server — and, importantly, [`component`](/docs/components) with slots. It isn't dropped. What changed is a handful of specific constructs, most of them tightened rather than removed."
          }
        </fbt>
      </DocP>
      <DocCallout tone="warning">
        <fbt desc="Docs note — from-arvia-0: hard errors">
          {
            "Every 0.x form below is a **hard parse error** in v2, not a deprecation warning — there's no transitional period where both spellings work. Migrate call sites as you touch them."
          }
        </fbt>
      </DocCallout>
      <DocTable
        headers={[
          <fbt desc="from-arvia-0 table header — 0.x">{"0.x"}</fbt>,
          <fbt desc="from-arvia-0 table header — v2">{"v2"}</fbt>,
        ]}
        rows={[
          [
            "recipe X { … } / use X;",
            <fbt desc="from-arvia-0 cell — recipe">
              {
                "`style X { … }` / `composes X` — see [Styles](/docs/styles) and [Composition](/docs/composition)."
              }
            </fbt>,
          ],
          [
            "compound { axis: value; … }",
            <fbt desc="from-arvia-0 cell — compound">
              {"`when axis == value && … { … }` — see [Variants & when](/docs/variants)."}
            </fbt>,
          ],
          [
            "defaults { axis: value; }",
            <fbt desc="from-arvia-0 cell — defaults">
              {
                "Inline `variant axis: default { arms }` — no separate block. See [Variants & when](/docs/variants)."
              }
            </fbt>,
          ],
          [
            <fbt desc="from-arvia-0 cell — ambient theme label">
              {"Ambient `theme { }` (no import needed)"}
            </fbt>,
            <fbt desc="from-arvia-0 cell — ambient theme">
              {
                "`token` blocks, explicitly imported wherever used. See [Theme](/docs/theme) and [Tokens](/docs/tokens)."
              }
            </fbt>,
          ],
          [
            "modes: light | dark; + @dark { … } (in theme)",
            <fbt desc="from-arvia-0 cell — modes">
              {
                "The same shape, moved onto an ordinary `token` block. See [Theme modes](/docs/theme-modes)."
              }
            </fbt>,
          ],
          [
            <fbt desc="from-arvia-0 cell — theme skins label">
              {"Multiple named skins in one theme"}
            </fbt>,
            <fbt desc="from-arvia-0 cell — theme skins">
              {
                "`contract` + one `theme NAME implements` per skin. See [Contracts](/docs/contracts)."
              }
            </fbt>,
          ],
          [
            "@keyframes name { … } (raw passthrough)",
            <fbt desc="from-arvia-0 cell — keyframes">
              {
                "Still parses verbatim, unchanged — or use the new `keyframes name { … }` construct, prefixed (`arvia-kf-name`) but not hashed. See [Keyframes](/docs/keyframes)."
              }
            </fbt>,
          ],
          [
            <fbt desc="from-arvia-0 cell — component label">
              {"component { base { … } slots { … } }"}
            </fbt>,
            <fbt desc="from-arvia-0 cell — component">
              {
                "Kept — `slots { avatar { … } }` becomes a bare `avatar { … }` block (or `slot avatar { }`) directly inside `component`, sibling to `base`. See [Components](/docs/components) and [Slots](/docs/slots)."
              }
            </fbt>,
          ],
        ]}
      />
      <DocH2>
        <fbt desc="Docs content — heading: worked example">{"A worked example"}</fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — from-arvia-0: worked example intro">
          {
            "A `component` using `recipe`/`use`, `variants`/`defaults`, and `compound` moves its base styling to `composes` and its variant logic inline:"
          }
        </fbt>
      </DocP>
      <DocCode label={"0.x — card.arv"} code={OLD_CARD} />
      <DocCode label={"v2 — card.arv"} code={NEW_CARD} />
      <DocP>
        <fbt desc="Docs content — from-arvia-0: worked example usage">
          {
            "The call site is unchanged in shape — a component still returns one object keyed by slot name:"
          }
        </fbt>
      </DocP>
      <DocCode
        label={"App.tsx (0.x and v2 alike)"}
        code={`import { Card } from "./card.arv"

const s = Card({ tone: "quiet" });

<div className={s.root}>
  <div className={s.avatar} />
  <div className={s.name}>Ada Lovelace</div>
</div>`}
      />
      <DocCallout tone="info">
        <fbt desc="Docs note — from-arvia-0: composes vs use">
          {
            "`use FocusRing;` and `composes focusRing` both end up inlining the same declarations into one compiled class — the difference is that `focusRing` is now a real, standalone `style`, independently importable and reusable, rather than a `recipe` block that only existed for `use` to reference."
          }
        </fbt>
      </DocCallout>
      <DocH2>
        <fbt desc="Docs content — heading: what stays the same">{"What stays the same"}</fbt>
      </DocH2>
      <DocUl>
        <DocLi>
          <fbt desc="Docs list item — stays component">
            {
              "`component` with slots — the core differentiator, unchanged in spirit. Only `variant`/`when` moved inline and `slots { }` became bare blocks."
            }
          </fbt>
        </DocLi>
        <DocLi>
          <fbt desc="Docs list item — stays extension">
            {"The `.arv` extension, the compiler pipeline, and zero-runtime output."}
          </fbt>
        </DocLi>
        <DocLi>
          <fbt desc="Docs list item — stays states">
            {"`&`-state nesting (`&:hover`, `&:disabled`, `&[data-state]`) — unchanged."}
          </fbt>
        </DocLi>
        <DocLi>
          <fbt desc="Docs list item — stays modules">
            {
              'ES-style `import { x } from "./file.arv"`, with every top-level declaration implicitly exported — unchanged.'
            }
          </fbt>
        </DocLi>
        <DocLi>
          <fbt desc="Docs list item — stays tooling">
            {"The CLI, the Vite plugin, and the language server — point them at the same files."}
          </fbt>
        </DocLi>
      </DocUl>
      <DocH2>
        <fbt desc="Docs content — heading: related">{"Related"}</fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — from-arvia-0: related">
          {
            "[Files & imports](/docs/imports) · [Components](/docs/components) · [Contracts & theme implements](/docs/contracts)."
          }
        </fbt>
      </DocP>
    </DocArticle>
  );
}
