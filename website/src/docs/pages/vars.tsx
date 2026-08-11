import { DocArticle } from "../../components/docs/DocArticle";
import { DocH2 } from "../../components/docs/DocH2";
import { DocP } from "../../components/docs/DocP";
import { DocCallout } from "../../components/docs/DocCallout";
import { DocCode } from "../../components/docs/DocCode";
import { DocTable } from "../../components/docs/DocTable";
import type { DocPageMeta } from "../registry";

export const varsMeta: DocPageMeta = {
  slug: "vars",
  title: <fbt desc="Docs page title — Vars">{"Vars"}</fbt>,
  description: (
    <fbt desc="Docs page description — Typed runtime values.">
      {"A typed CSS custom property you set imperatively, from your own code."}
    </fbt>
  ),
  nav: { section: "language", order: 4 },
  searchText:
    'A var declares a CSS custom property with a type and an optional default, for values that change at runtime rather than at build time. var accent = <color> default #635bff; var elevation = <length>. Reference it in a style exactly like a token: border-color: accent. Importing it gives you a small typed handle: import { accent } from "./theme.arv"; accent.name === "--arvia-var-accent"; accent.set("#ff5a5f") returns a plain object — { "--arvia-var-accent": "#ff5a5f" } — meant to be spread into an inline style prop: <div style={accent.set(color)}>. There is no element parameter — set() is a pure function. The type — color, length, angle, time, number, percentage, or a union of them — narrows what set() accepts; a var with no default has no fallback in the compiled var() and must be set before it is read. Provide an inline fallback per reference instead with or: accent or color.primary. Reach for a var only for values not known until render — a per-row accent color, a drag position, a value driven by a headless UI library; a var has a runtime cost a token or variant does not, since it is a real property write rather than a compiled class swap. Related: Tokens, Contracts, Runtime API.',
};

export function VarsPage() {
  return (
    <DocArticle meta={varsMeta}>
      <DocP>
        <fbt desc="Docs content — vars: what">
          {
            "A `var` declares a CSS custom property with a type and an optional default — for values that change at runtime, not at build time:"
          }
        </fbt>
      </DocP>
      <DocCode
        label={"src/theme.arv"}
        code={`var accent = <color> default #635bff
var elevation = <length>`}
      />
      <DocP>
        <fbt desc="Docs content — vars: reference">
          {"Reference it in a style exactly like a token:"}
        </fbt>
      </DocP>
      <DocCode
        label={"src/row.arv"}
        code={`import { accent, elevation } from "./theme.arv"

style row {
  border-left: 3px solid accent
  box-shadow: 0 elevation 12px rgba(0, 0, 0, 0.12)
}`}
      />
      <DocCallout tone="warning">
        <fbt desc="Docs note — vars: no default">
          {
            "A `var` with no `default` compiles to `var(--arvia-var-elevation)` with no fallback — set it before the element renders, or the property is simply unset. Give a single reference its own fallback instead with `or`: `elevation or 4px` compiles to `var(--arvia-var-elevation, 4px)`."
          }
        </fbt>
      </DocCallout>
      <DocH2>
        <fbt desc="Docs content — heading: runtime">{"Setting it at runtime"}</fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — vars: import">
          {
            "Importing a `var` gives you a small typed handle: `.name` for the raw custom-property name (`--arvia-var-accent`), and `.set(value)` — a pure function, with no element parameter — that returns a plain object meant to be spread into an inline `style` prop:"
          }
        </fbt>
      </DocP>
      <DocCode
        label={"Row.tsx"}
        code={`import { accent } from "./theme.arv"
import { row } from "./row.arv"

function Row({ color, children }: { color: string; children: ReactNode }) {
  return (
    <div className={row} style={accent.set(color)}>
      {children}
    </div>
  );
}
// accent.set("#ff5a5f") → { "--arvia-var-accent": "#ff5a5f" }`}
      />
      <DocTable
        headers={[
          <fbt desc="vars table header — type">{"Type"}</fbt>,
          <fbt desc="vars table header — accepts">{"set() accepts"}</fbt>,
        ]}
        rows={[
          ["color", <fbt desc="vars cell — color">{"any valid CSS color string"}</fbt>],
          ["length", <fbt desc="vars cell — length">{"a length with unit, e.g. `\"12px\"`"}</fbt>],
          ["angle", <fbt desc="vars cell — angle">{"an angle, e.g. `\"45deg\"`"}</fbt>],
          ["time", <fbt desc="vars cell — time">{"a duration, e.g. `\"200ms\"`"}</fbt>],
          ["number / integer", <fbt desc="vars cell — number">{"a bare number, e.g. `1.5`"}</fbt>],
          [
            "percentage",
            <fbt desc="vars cell — percentage">{"a percentage string, e.g. `\"50%\"`"}</fbt>,
          ],
          [
            "<color> | <length>",
            <fbt desc="vars cell — union">{"any value matching one of the listed types"}</fbt>,
          ],
        ]}
      />
      <DocCallout tone="info">
        <fbt desc="Docs note — vars: type is editor-only">
          {
            "The declared type constrains what `set()` accepts in TypeScript; it doesn't change the generated CSS, which is always `var(--arvia-var-accent)` (or `var(--arvia-var-accent, <default>)` with one)."
          }
        </fbt>
      </DocCallout>
      <DocCallout tone="warning">
        <fbt desc="Docs note — vars: when to reach for one">
          {
            "Reach for a `var` only for values not known until render — a per-row accent color, a drag position, state driven by a headless UI library. A `var` has a real runtime cost (a property write) that a token or variant does not (a compiled class swap) — keep anything with a handful of fixed states in [variants](/docs/variants) instead."
          }
        </fbt>
      </DocCallout>
      <DocH2>
        <fbt desc="Docs content — heading: related">{"Related"}</fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — vars: related">
          {
            "[Tokens](/docs/tokens) · [Contracts & theme implements](/docs/contracts) · [Runtime API](/docs/api-runtime)."
          }
        </fbt>
      </DocP>
    </DocArticle>
  );
}
