import { DocArticle } from "../../components/docs/DocArticle";
import { DocH2 } from "../../components/docs/DocH2";
import { DocP } from "../../components/docs/DocP";
import { DocCallout } from "../../components/docs/DocCallout";
import { DocCode } from "../../components/docs/DocCode";
import { DocTable } from "../../components/docs/DocTable";
import type { DocPageMeta } from "../registry";

export const api_runtimeMeta: DocPageMeta = {
  slug: "api-runtime",
  title: <fbt desc="Docs page title — Runtime API">{"Runtime API"}</fbt>,
  description: (
    <fbt desc="Docs page description — What a compiled .arv exports.">
      {"What importing a compiled .arv file gives you at runtime."}
    </fbt>
  ),
  nav: { section: "api", order: 0 },
  searchText:
    "Importing a compiled .arv file gives you plain JavaScript. A component becomes a function: ComponentName(props?) returns an object with one class-name string per slot. props is optional; each variant is a key whose value is a plain string from its union. A style becomes a string constant when exported — compose-only styles may omit the JS binding. A theme/token file exports tokens plus named group exports (color, space, …). Moded groups type/return var() strings; unmoded groups stay literals. Large components may import h/v/varSet from @arviahq/runtime/recipe; most components need no import. virtual:arvia/tokens re-exports the theme. Related: Compiler API, How compilation works, Components.",
};

export function ApiRuntimePage() {
  return (
    <DocArticle meta={api_runtimeMeta}>
      <DocP>
        <fbt desc="Docs content — api-runtime: intro">
          {
            "Importing a compiled `.arv` file gives you plain JavaScript — no framework, no style injection. Here's what each construct exports."
          }
        </fbt>
      </DocP>
      <DocH2>
        <fbt desc="Docs content — heading: component function">{"The component function"}</fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — api-runtime: component">
          {
            "A component becomes a function. Call it with optional props; it returns an object with one class-name string per slot:"
          }
        </fbt>
      </DocP>
      <DocCode
        label={"usage"}
        code={`import { Button } from "./button.arv";

const s = Button({ tone: "danger" });
// s.root  → "Button_root_x Button_tone_danger_root_x"
// s.icon  → "Button_icon_x"   (one key per slot)

<button className={s.root}>
  <span className={s.icon}>★</span>
</button>;`}
      />
      <DocP>
        <fbt desc="Docs content — api-runtime: props">
          {
            "Each variant is a prop whose value is a string union. Responsive behavior lives in CSS — nest `@media`/`@container` in the component (see [Responsive](/docs/responsive)) rather than passing per-breakpoint props:"
          }
        </fbt>
      </DocP>
      <DocCode
        label={"props"}
        code={`Button({ size: "lg", tone: "danger" });
// every variant value is a plain string from its union`}
      />
      <DocCallout tone="info">
        <fbt desc="Docs note — api-runtime: specialization">
          {
            "How that function is implemented depends on the component — static freeze, a precomputed combo table, or shared `v`/`h` helpers from `@arviahq/runtime/recipe`. The public shape is identical either way. See [How compilation works](/docs/compilation)."
          }
        </fbt>
      </DocCallout>
      <DocH2>
        <fbt desc="Docs content — heading: styles and tokens">{"Styles and tokens"}</fbt>
      </DocH2>
      <DocCode
        label={"exports"}
        code={`// A \`style truncate { … }\` exports a string (unless it's compose-only):
import { truncate } from "./utils.arv"; // "truncate_x"

// A token file exports the aggregate object and named groups:
import { tokens, color } from "./theme.arv";
tokens.color.primary; // "#635bff" — or "var(--arvia-color-primary)" when that group has modes
color.primary;        // same binding, tree-shake-friendly`}
      />
      <DocP>
        <fbt desc="Docs content — api-runtime: tokens virtual">
          {
            "With the Vite plugin, you can also import without hard-coding the theme path: `import { tokens, color } from \"virtual:arvia/tokens\"`, or a single group as `import color from \"virtual:arvia/tokens/color\"`."
          }
        </fbt>
      </DocP>
      <DocH2>
        <fbt desc="Docs content — heading: exports table">{"What each construct exports"}</fbt>
      </DocH2>
      <DocTable
        headers={[
          <fbt desc="API runtime table header — construct">{"Construct"}</fbt>,
          <fbt desc="API runtime table header — export">{"Export"}</fbt>,
        ]}
        rows={[
          [
            "component Name",
            <fbt desc="API runtime cell — component">
              {"`Name(props?)` → `{ [slot]: string }`, plus `NameProps` and `NameSlots` types."}
            </fbt>,
          ],
          [
            "style name",
            <fbt desc="API runtime cell — style">
              {
                "`name` — a class-name `string`, omitted from JS/`.d.ts` when the style is only used via `composes` (CSS still emits)."
              }
            </fbt>,
          ],
          [
            "token groups",
            <fbt desc="API runtime cell — tokens">
              {
                "`tokens` plus per-group named exports (`color`, …) when the file declares `token` blocks; per-group key types like `ColorToken`."
              }
            </fbt>,
          ],
        ]}
      />
      <DocCallout tone="info">
        <fbt desc="Docs note — api-runtime: pure">
          {
            "Generated component functions are pure string lookups and concatenation — no style injection, no React context, no theme object at call time. The only shared runtime is `@arviahq/runtime/recipe` (`h`, `v`, `varSet`), imported only when a file needs it."
          }
        </fbt>
      </DocCallout>
      <DocP>
        <fbt desc="Docs content — api-runtime: related">
          {
            "Related: [Compiler API](/docs/api-compiler) · [How compilation works](/docs/compilation) · [Components](/docs/components)."
          }
        </fbt>
      </DocP>
    </DocArticle>
  );
}
