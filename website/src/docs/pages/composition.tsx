import { DocArticle } from "../../components/docs/DocArticle";
import { DocH2 } from "../../components/docs/DocH2";
import { DocP } from "../../components/docs/DocP";
import { DocCallout } from "../../components/docs/DocCallout";
import { DocCode } from "../../components/docs/DocCode";
import type { DocPageMeta } from "../registry";

export const compositionMeta: DocPageMeta = {
  slug: "composition",
  title: <fbt desc="Docs page title — Composition">{"Composition"}</fbt>,
  description: (
    <fbt desc="Docs page description — How composes and cascade order work.">
      {
        "composes has no cascade order to manage — it's inlined at compile time. Here's what does need ordering, and how."
      }
    </fbt>
  ),
  nav: { section: "language", order: 9 },
  searchText:
    "composes has no cascade-order problem to solve: it inlines the composed style's declarations directly into the composing style's one compiled class at compile time (see Styles), composed declarations first — so there is only ever one class, and the composing style's own declarations always win a property collision by plain CSS source order, regardless of import order or bundler chunking. What genuinely does need ordering is a component's variant and when classes, since those really are separate classes concatenated at call time. Within one component, Arvia emits CSS in a fixed order — base rules, then each variant's arms in declaration order, then each when in declaration order — so a later-declared when or variant rule always wins a tie over base, purely from source order; no layers are needed for this because it all lives in one component's output. Separately, an opt-in, project-wide bucket system keeps whole-project ordering stable regardless of which files a bundler happens to process first: @layer arvia.tokens, arvia.reset, arvia.base, arvia.components, arvia.utilities — enabled with a layers build option, wrapping aggregated token/global CSS in arvia.base, each component's CSS in arvia.components, and plain (variant-less) styles in arvia.utilities; arvia.tokens and arvia.reset are reserved positions for your own project CSS to opt into. This bucket system is orthogonal to composes and to a single component's internal ordering — it only matters once you're bundling many files together and want cross-file order to stop depending on import graph shape. Related: Styles, Components, CSS output.",
};

export function CompositionPage() {
  return (
    <DocArticle meta={compositionMeta}>
      <DocP>
        <fbt desc="Docs content — composition: composes no order problem">
          {
            "`composes` doesn't have a cascade-order problem to manage: it [inlines the composed style's declarations](/docs/styles#composes) directly into the composing style's one compiled class at compile time, composed declarations first. There's only ever one class — so the composing style's own declarations always win a property collision by plain CSS source order, no matter what order files were imported or bundled in:"
          }
        </fbt>
      </DocP>
      <DocCode
        label={"generated CSS"}
        lang={"css"}
        code={`.button_c3d4 {
  outline: none;             /* from focusRing, composed first */
  display: inline-flex;
  padding: 8px 16px;
  background: #635bff;
}`}
      />
      <DocH2>
        <fbt desc="Docs content — heading: variant order">{"variant & when order"}</fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — composition: variant order what">
          {
            "What *does* need ordering is a [`component`](/docs/components)'s `variant` and `when` classes — those really are separate classes, concatenated onto the base class at call time. Arvia emits a component's CSS in one fixed, deterministic order: `base` rules first, then each `variant`'s arms in the order you declared them, then each `when` in the order you declared it:"
          }
        </fbt>
      </DocP>
      <DocCode
        label={"src/button.arv"}
        code={`component Button {
  base { background: color.primary }

  variant tone: primary {
    primary {}
    danger  { background: color.danger }
  }

  when tone == danger {
    root { font-weight: 700 }
  }
}`}
      />
      <DocP>
        <fbt desc="Docs content — composition: variant order result">
          {
            "Since every rule here is a single class selector — equal specificity — later source order always wins a tie: `when`'s `font-weight` and `danger`'s `background` both beat `base`, purely because they're written after it in the same file's output. No cross-file layering is needed for this; it's all one component's CSS, emitted in one deterministic pass."
          }
        </fbt>
      </DocP>
      <DocH2>
        <fbt desc="Docs content — heading: project layers">{"Project-wide layers (opt-in)"}</fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — composition: project layers what">
          {
            "Separately, once you're bundling a whole project, an opt-in `layers` build option wraps the aggregated output in a fixed, five-bucket `@layer` chain — so cross-file order stays stable no matter which files a bundler happens to process first:"
          }
        </fbt>
      </DocP>
      <DocCode
        label={"global.css (layers: true)"}
        lang={"css"}
        code={`@layer arvia.tokens, arvia.reset, arvia.base, arvia.components, arvia.utilities;

@layer arvia.base {
  /* aggregated token custom properties, global { }, and raw { } CSS */
}

@layer arvia.utilities {
  /* every variant-less style, project-wide */
}`}
      />
      <DocP>
        <fbt desc="Docs content — composition: project layers detail">
          {
            "Each component's own CSS is wrapped in `arvia.components` in its per-component stylesheet. `arvia.tokens` and `arvia.reset` are reserved positions in the ordering — nothing generated is placed there automatically, but your own project CSS can opt in by wrapping itself in the matching `@layer` name."
          }
        </fbt>
      </DocP>
      <DocCallout tone="info">
        <fbt desc="Docs note — composition: layers orthogonal">
          {
            "This bucket system is unrelated to `composes` (which needs no ordering at all) and to a single component's internal variant/`when` order (which is already deterministic on its own). It only matters once multiple files' CSS is aggregated together and you want the result to stop depending on import-graph or bundler-chunking shape."
          }
        </fbt>
      </DocCallout>
      <DocH2>
        <fbt desc="Docs content — heading: related">{"Related"}</fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — composition: related">
          {
            "[Styles](/docs/styles) · [Components](/docs/components) · [CSS output](/docs/css-output)."
          }
        </fbt>
      </DocP>
    </DocArticle>
  );
}
