import { DocArticle } from "../../components/docs/DocArticle";
import { DocH2 } from "../../components/docs/DocH2";
import { DocP } from "../../components/docs/DocP";
import { DocCallout } from "../../components/docs/DocCallout";
import { DocCode } from "../../components/docs/DocCode";
import { DocTable } from "../../components/docs/DocTable";
import type { DocPageMeta } from "../registry";

export const compilationMeta: DocPageMeta = {
  slug: "compilation",
  title: <fbt desc="Docs page title — How compilation works">{"How compilation works"}</fbt>,
  description: (
    <fbt desc="Docs page description — The compilation pipeline in depth.">
      {"The pipeline from .arv source to CSS, JS, and types — and why HMR is instant."}
    </fbt>
  ),
  nav: { section: "deep-dives", order: 1 },
  searchText:
    "Nothing in Arvia is magic, and this page proves it: we follow one file through the compiler and read what comes out. Understanding the output makes debugging trivial — DevTools shows you class names you can decode at a glance. The pipeline: lexer, parser, checker, IR builder, emitters (CSS, JS, .d.ts). Class names and the hash: development uses Component_variant_value_slot_hash; production uses short identifier-safe hashes. Path-based hashing keeps HMR CSS-only for style edits. The generated JavaScript uses a specialization ladder: zero-variant components return a frozen slot map with no runtime import; small variant cartesians (≤64 combos) precompute a combo table (Name_T / Name_axes) with when compounds baked in; larger products import v or h from @arviahq/runtime/recipe. Tables are Object.freeze'd with /*#__PURE__*/; repeated class strings are hoisted; minify mode compresses combo keys to indices. Compose-only styles may omit a JS export (CSS still emits). Token JS exports only when the file declares token blocks — named group exports plus tokens. Determinism and instant HMR as before.",
};

export function CompilationPage() {
  return (
    <DocArticle meta={compilationMeta}>
      <DocP>
        <fbt desc="Docs content — compilation: opening">
          {
            "Nothing in Arvia is magic, and this page proves it: we follow one file through the compiler and read what comes out. Understanding the output makes debugging trivial — DevTools shows you class names you can decode at a glance."
          }
        </fbt>
      </DocP>
      <DocH2>
        <fbt desc="Docs content — heading: pipeline">{"The pipeline"}</fbt>
      </DocH2>
      <DocTable
        headers={[
          <fbt desc="Docs table header — stage">{"Stage"}</fbt>,
          <fbt desc="Docs table header — stage what">{"What it does"}</fbt>,
        ]}
        rows={[
          [
            <fbt desc="Docs table cell — lexer">{"Lexer"}</fbt>,
            <fbt desc="Docs table cell — lexer what">
              {
                "Tokenizes the source. CSS values and selectors are captured as raw text, so any value the browser accepts passes through."
              }
            </fbt>,
          ],
          [
            <fbt desc="Docs table cell — parser">{"Parser"}</fbt>,
            <fbt desc="Docs table cell — parser what">
              {
                "Builds the syntax tree, with error recovery — one mistake produces one diagnostic, not a cascade."
              }
            </fbt>,
          ],
          [
            <fbt desc="Docs table cell — checker">{"Checker"}</fbt>,
            <fbt desc="Docs table cell — checker what">
              {
                "Validates everything nameable: token refs, `composes` targets, slots, variants, `when` conditions, CSS property names and value syntax. Produces did-you-mean fixes."
              }
            </fbt>,
          ],
          [
            <fbt desc="Docs table cell — ir">{"IR builder"}</fbt>,
            <fbt desc="Docs table cell — ir what">
              {
                "Flattens the tree: `composes` is inlined, token references resolved, slots materialized, class names assigned."
              }
            </fbt>,
          ],
          [
            <fbt desc="Docs table cell — emitters">{"Emitters"}</fbt>,
            <fbt desc="Docs table cell — emitters what">
              {
                "Three independent generators write the CSS, the JS module, and the `.d.ts` declarations from the same IR."
              }
            </fbt>,
          ],
        ]}
      />
      <DocP>
        <fbt desc="Docs content — compilation: errors stop emission">
          {
            "Errors stop emission — a file with an error produces diagnostics and no artifacts, so a broken component can never ship half-styled. Warnings (unknown CSS property ARV180, suspicious value syntax ARV181) emit normally."
          }
        </fbt>
      </DocP>
      <DocH2>
        <fbt desc="Docs content — heading: hash">{"Class names and the hash"}</fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — compilation: hash lead-in">
          {
            "In development, every class follows `Component_variant_value_slot_hash` — readable names you can decode in DevTools at a glance. The 6-character hash is FNV-1a over the file's project-relative path plus the component name — crucially, not over the styles:"
          }
        </fbt>
      </DocP>
      <DocCode
        label={"the scheme"}
        lang={"css"}
        code={`.Button_root_0p4oom { }                       /* base, root slot */
.Button_icon_0p4oom { }                       /* base, icon slot */
.Button_size_lg_root_0p4oom { }               /* variant: size = lg, root slot */
.Button_size_sm_tone_danger_root_0p4oom { }   /* when: size == sm && tone == danger, root slot */`}
      />
      <DocP>
        <fbt desc="Docs content — compilation: hash consequences">
          {
            "Path-based hashing has two consequences. Components with the same name in different files never collide. And editing styles never changes a class name — which is the foundation of the HMR story below. The trade-off: moving or renaming a file changes its hashes, which only matters if you cache generated CSS across deploys keyed by class name."
          }
        </fbt>
      </DocP>
      <DocP>
        <fbt desc="Docs content — compilation: production minified names">
          {
            "Production builds (`vite build`) trade readability for size: each class collapses to a short, identifier-safe hash like `.k3j9f1a2` — a leading letter plus a base36 tail. The hash still covers the full per-class descriptor (slot, variant, value, or `when` match) over the same path-based identity, never the styles, so the determinism and HMR guarantees here hold in both modes; the CSS source map keeps DevTools jump-to-source working. These short names are collision-resistant via a wide hash rather than provably unique."
          }
        </fbt>
      </DocP>
      <DocH2>
        <fbt desc="Docs content — heading: generated js">{"The generated JavaScript"}</fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — compilation: js lead-in">
          {
            "The call site never changes — you always get `Name(props?) → { [slot]: string }`. What the compiler emits underneath is a *specialization ladder*: the cheapest form that still covers the component's variants and `when` blocks."
          }
        </fbt>
      </DocP>
      <DocTable
        headers={[
          <fbt desc="Docs table header — specialization when">{"When"}</fbt>,
          <fbt desc="Docs table header — specialization emit">{"Emit"}</fbt>,
        ]}
        rows={[
          [
            <fbt desc="Docs table cell — static when">{"No variants / `when`"}</fbt>,
            <fbt desc="Docs table cell — static emit">
              {
                "Return a frozen slot map inline — no tables, no `@arviahq/runtime` import."
              }
            </fbt>,
          ],
          [
            <fbt desc="Docs table cell — combo when">
              {"Cartesian product ≤ 64 (including `when`)"}
            </fbt>,
            <fbt desc="Docs table cell — combo emit">
              {
                "Precomputed combo table (`Name_T` + `Name_axes`); compounds baked into each row; still no runtime import."
              }
            </fbt>,
          ],
          [
            <fbt desc="Docs table cell — recipe when">{"Larger product"}</fbt>,
            <fbt desc="Docs table cell — recipe emit">
              {
                "Shared helpers from `@arviahq/runtime/recipe`: `v` (variants only) or `h` (variants + compounds)."
              }
            </fbt>,
          ],
        ]}
      />
      <DocCode
        label={"static (zero variants)"}
        lang={"js"}
        code={`export function Badge(){
  return /*#__PURE__*/Object.freeze({root:"Badge_root_0p4oom"});
}`}
      />
      <DocCode
        label={"combo table (abridged)"}
        lang={"js"}
        code={`const Button_T = /*#__PURE__*/Object.freeze({
  "sm|primary": /*#__PURE__*/Object.freeze({ root: "…" }),
  "lg|danger": /*#__PURE__*/Object.freeze({ root: "…" }),
  // …
});
const Button_axes = ["size", "tone"];
const Button_defaults = { size: "sm", tone: "primary" };

export function Button(props) {
  const p = props ?? {};
  return Button_T[Button_axes.map((a) => p[a] ?? Button_defaults[a]).join("|")];
}`}
      />
      <DocCode
        label={"shared recipe (large cartesian)"}
        lang={"js"}
        code={`import { h } from "@arviahq/runtime/recipe";

const Button_base = /*#__PURE__*/Object.freeze({ root: "…", icon: "…" });
const Button_variants = /*#__PURE__*/Object.freeze({ /* … */ });
const Button_compounds = /*#__PURE__*/Object.freeze([ /* when matchers */ ]);
const Button_defaults = /*#__PURE__*/Object.freeze({ size: "md", tone: "primary" });

export function Button(props) {
  return h(Button_base, Button_variants, Button_compounds, Button_defaults,
           ["root", "icon"], props);
}`}
      />
      <DocP>
        <fbt desc="Docs content — compilation: helper algorithm">
          {
            "On the recipe path, `v` / `h` walk each slot: start from the base class; add the class for each variant's effective value (prop or `: default`); then — for `h` — add every matching `when`. String concatenation throughout. Tables and frozen maps are marked `/*#__PURE__*/` so bundlers can tree-shake unused components; repeated class strings in a file are hoisted to shared consts. Production `minify` also compresses combo-table keys to numeric indices (`Name_idx`)."
          }
        </fbt>
      </DocP>
      <DocCallout tone="info">
        <fbt desc="Docs note — compilation: zero styling runtime">
          {
            "There is still no style injection or theme object at runtime — only class-name lookups. The shared recipe helpers are tiny, monomorphic string joiners used only when a component is too combinatorial for a table."
          }
        </fbt>
      </DocCallout>
      <DocP>
        <fbt desc="Docs content — compilation: dce and tokens">
          {
            "Styles that exist only as `composes` sources (declarations already inlined into consumers) omit a JS/`.d.ts` export; their CSS still ships. Token JS/`tokens` exports appear only in files that declare `token` blocks — each group also gets a named export when the identifier is free (`export const color = …` alongside `tokens`)."
          }
        </fbt>
      </DocP>
      <DocH2>
        <fbt desc="Docs content — heading: generated dts">{"The generated declarations"}</fbt>
      </DocH2>
      <DocCode
        label={"generated .d.ts"}
        code={`export type ButtonProps = {
  size?: "sm" | "md" | "lg";
  tone: "primary" | "danger";    // no ": default" arm → required
};

export type ButtonSlots = { root: string; icon: string; };

export declare function Button(props: ButtonProps): ButtonSlots;`}
      />
      <DocP>
        <fbt desc="Docs content — compilation: dts encoding">
          {
            "Note the encoding of the rules you have met elsewhere: a variant's `: default` arm decides optionality, and slots become the return type. Responsive and container styling stay plain nested `@media`/`@container` CSS (see [Responsive](/docs/responsive)) — they don't add extra props or object-shaped values here. In dev, these declarations are served virtually by the TypeScript plugin; `arvia gen` writes them to disk when you want them material."
          }
        </fbt>
      </DocP>
      <DocH2>
        <fbt desc="Docs content — heading: why hmr instant">{"Why HMR is instant"}</fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — compilation: hmr css only">
          {
            "Put the pieces together: class names do not depend on style content, so editing a padding produces a JS module byte-identical to the previous one. The Vite plugin compares, sees only CSS changed, and swaps the stylesheet through a phantom <file>`.arv`.css module — no JS re-execution, no React re-render, styles update in place."
          }
        </fbt>
      </DocP>
      <DocP>
        <fbt desc="Docs content — compilation: hmr theme edits">
          {
            "Edit the theme file instead and the equation flips: tokens are inlined everywhere (or feed every `var()`), so any file may be stale — the plugin resets its caches and triggers a full reload. Structural component edits (new variant, new slot) change the JS too and update the module graph normally."
          }
        </fbt>
      </DocP>
      <DocCallout tone="tip">
        <fbt desc="Docs note — compilation: determinism">
          {
            "Determinism is a design goal: same input, same bytes out, no timestamps. Generated artifacts diff cleanly in CI, and build caches hit reliably."
          }
        </fbt>
      </DocCallout>
    </DocArticle>
  );
}
