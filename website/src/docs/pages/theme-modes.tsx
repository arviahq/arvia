import { DocArticle } from "../../components/docs/DocArticle";
import { DocP } from "../../components/docs/DocP";
import { DocCallout } from "../../components/docs/DocCallout";
import { DocCode } from "../../components/docs/DocCode";
import type { DocPageMeta } from "../registry";

export const theme_modesMeta: DocPageMeta = {
  slug: "theme-modes",
  title: <fbt desc="Docs page title — Theme modes (moved)">{"Theme modes (moved into token)"}</fbt>,
  description: (
    <fbt desc="Docs page description — Now part of the token block itself.">
      {
        "modes: and @dark moved from the ambient theme block onto an ordinary, imported token block."
      }
    </fbt>
  ),
  nav: { section: "migrate", order: 7 },
  searchText:
    "Light/dark switching didn't disappear in v2 — it moved from the removed ambient theme { } mega-block onto an ordinary, imported token block. Declare modes: light | dark inside a token block, then give any entry a per-mode override with @mode = value, inline on that entry. token color { modes: light | dark; text = #18181b @dark = #f4f4f5; } Exactly two modes named light and dark compile to a single light-dark() value on :root driven by color-scheme, with a data-arvia-theme attribute for manual override — see Tokens for the full mode-compilation reference and generated CSS. Related: Tokens, Contracts and theme implements.",
};

export function ThemeModesPage() {
  return (
    <DocArticle meta={theme_modesMeta}>
      <DocCallout tone="info">
        <fbt desc="Docs note — theme-modes: moved">
          {
            "Light/dark switching didn't disappear in v2 — it moved from the removed ambient `theme { }` mega-block onto an ordinary, imported [`token`](/docs/tokens) block. The shape is almost identical, just nested one level differently and explicitly imported like everything else."
          }
        </fbt>
      </DocCallout>
      <DocCode
        label={"0.x"}
        code={`theme {
  modes: light | dark;

  color {
    text = #18181b;
    @dark { text = #f4f4f5; }
  }
}`}
      />
      <DocCode
        label={"v2"}
        code={`token color {
  modes: light | dark
  text = #18181b @dark = #f4f4f5
}`}
      />
      <DocP>
        <fbt desc="Docs content — theme-modes: pointer">
          {
            "See [Tokens](/docs/tokens) for the full mode-compilation reference — including exactly when it collapses to `light-dark()` versus a `@media`/attribute fallback, and the generated CSS shape."
          }
        </fbt>
      </DocP>
      <DocP>
        <fbt desc="Docs content — theme-modes: related">
          {"[Tokens](/docs/tokens) · [Contracts & theme implements](/docs/contracts)."}
        </fbt>
      </DocP>
    </DocArticle>
  );
}
