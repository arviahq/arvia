import { DocArticle } from "../../components/docs/DocArticle";
import { DocH2 } from "../../components/docs/DocH2";
import { DocP } from "../../components/docs/DocP";
import { DocCallout } from "../../components/docs/DocCallout";
import { DocCode } from "../../components/docs/DocCode";
import type { DocPageMeta } from "../registry";

export const tokensMeta: DocPageMeta = {
  slug: "tokens",
  title: <fbt desc="Docs page title — Tokens">{"Tokens"}</fbt>,
  description: (
    <fbt desc="Docs page description — Named design values.">
      {"Named values grouped into scales, imported wherever you need them."}
    </fbt>
  ),
  nav: { section: "language", order: 1 },
  searchText:
    'A token block declares one named group of values. token color { primary = #635bff; text = #18181b; } Import it into another file by its group name — import { color } from "./tokens.arv" — and reference any value with group.name: background: color.primary. Generate a scale instead of listing every value: token space = 4px * [0..8] multiplies a base across a numeric range (space.0…space.8); token radius = [4px, 8px, 999px] as [sm, md, full] pairs a value list with a name list; token color = oklch-scale(0.98 -> 0.32, hue: 264, steps: 10) generates a lightness ramp. Add a description with doc, shown on hover in the editor and in the generated token catalog: primary = #635bff doc "Brand primary — CTAs and links". Light & dark: declare modes on a group and give any entry a per-mode override — text = #18181b @dark = #f4f4f5 — and Arvia collapses it to a single light-dark() value on :root, driven by color-scheme, with a [data-arvia-theme] attribute to switch manually; entries with no override stay single values. A group with no modes inlines straight into the CSS — no custom property, no runtime. From application code, every token group in a file is also available as one aggregate tokens object for the rare case you need a literal value in JS. Related: Contracts & theme implements, Token docs, Vars.',
};

export function TokensPage() {
  return (
    <DocArticle meta={tokensMeta}>
      <DocP>
        <fbt desc="Docs content — tokens: what">
          {
            "A `token` block declares one named group of values — colors, spacing, radii, whatever groups make sense for your system:"
          }
        </fbt>
      </DocP>
      <DocCode
        label={"src/tokens.arv"}
        code={`token color {
  primary = #635bff
  text = #18181b
}

token radius {
  md = 8px
}`}
      />
      <DocP>
        <fbt desc="Docs content — tokens: import and reference">
          {
            "Import a group by name from another file and reach any value with `group.name`. Token names can start with digits, so a scale like `space.4` reads naturally:"
          }
        </fbt>
      </DocP>
      <DocCode
        label={"src/button.arv"}
        code={`import { color, radius } from "./tokens.arv"

style button {
  background: color.primary
  border-radius: radius.md
}`}
      />
      <DocH2>
        <fbt desc="Docs content — heading: scales">{"Generating a scale"}</fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — tokens: scales what">
          {
            "Listing every entry by hand gets old for a numeric scale. Multiply a base value across a range instead:"
          }
        </fbt>
      </DocP>
      <DocCode label={"src/tokens.arv"} code={`token space = 4px * [0..8]`} />
      <DocP>
        <fbt desc="Docs content — tokens: scales linear result">
          {"That's `space.0` through `space.8`, each a multiple of `4px` — `space.4` is `16px`."}
        </fbt>
      </DocP>
      <DocP>
        <fbt desc="Docs content — tokens: scales named">
          {"Pair a value list with a name list when the scale isn't a straight multiple:"}
        </fbt>
      </DocP>
      <DocCode
        label={"src/tokens.arv"}
        code={`token radius = [4px, 8px, 999px] as [sm, md, full]`}
      />
      <DocP>
        <fbt desc="Docs content — tokens: scales oklch">
          {"Or generate a lightness ramp in one line for a numbered color scale:"}
        </fbt>
      </DocP>
      <DocCode
        label={"src/tokens.arv"}
        code={`token gray = oklch-scale(0.98 -> 0.32, hue: 264, steps: 10)`}
      />
      <DocH2>
        <fbt desc="Docs content — heading: documenting">{"Documenting a token"}</fbt>
      </DocH2>
      <DocCode
        label={"src/tokens.arv"}
        code={`token color {
  primary = #635bff doc "Brand primary — CTAs and links"
}`}
      />
      <DocCallout tone="tip">
        <fbt desc="Docs note — tokens: doc string">
          {
            "The description shows on hover wherever the token is referenced, and feeds the generated catalog — see [Token docs](/docs/token-docs)."
          }
        </fbt>
      </DocCallout>
      <DocH2>
        <fbt desc="Docs content — heading: light and dark">{"Light & dark"}</fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — tokens: modes what">
          {
            "Declare `modes` on a group, then give any entry a per-mode override with `@mode`. Entries with no override stay a single value:"
          }
        </fbt>
      </DocP>
      <DocCode
        label={"src/tokens.arv"}
        code={`token color {
  modes: light | dark
  brand = #635bff
  text = #18181b @dark = #f4f4f5
  surface = #ffffff @dark = #09090b
}`}
      />
      <DocP>
        <fbt desc="Docs content — tokens: modes compiles to">
          {
            "A mode-varying entry collapses to one `light-dark()` value on `:root`, driven by `color-scheme` — so the page follows the OS scheme by default. Set `data-arvia-theme` on `<html>` to switch manually:"
          }
        </fbt>
      </DocP>
      <DocCode
        label={"generated CSS (excerpt)"}
        lang={"css"}
        code={`:root {
  color-scheme: light dark;
  --arvia-color-brand: #635bff;
  --arvia-color-text: light-dark(#18181b, #f4f4f5);
  --arvia-color-surface: light-dark(#ffffff, #09090b);
}
[data-arvia-theme="light"] { color-scheme: light; }
[data-arvia-theme="dark"] { color-scheme: dark; }`}
      />
      <DocCallout tone="info">
        <fbt desc="Docs note — tokens: inlined">
          {
            "A group with no `modes` inlines every entry straight into the compiled CSS — no custom property, no runtime lookup. `modes` is the one thing that turns a token into a `var()` — everything else about referencing it stays identical."
          }
        </fbt>
      </DocCallout>
      <DocH2>
        <fbt desc="Docs content — heading: from app code">{"From application code"}</fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — tokens: js export">
          {
            "Every token group in a file is also available from TypeScript as one aggregate `tokens` object — for the rare case you need a literal value in JS, not in a style:"
          }
        </fbt>
      </DocP>
      <DocCode
        label={"App.tsx"}
        code={`import { tokens } from "./tokens.arv"

canvasCtx.fillStyle = tokens.color.brand`}
      />
      <DocH2>
        <fbt desc="Docs content — heading: related">{"Related"}</fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — tokens: related">
          {
            "[Contracts & theme implements](/docs/contracts) for coexisting named skins · [Token docs](/docs/token-docs) · [Vars](/docs/vars) for values that change at runtime."
          }
        </fbt>
      </DocP>
    </DocArticle>
  );
}
