import { DocArticle } from "../../components/docs/DocArticle";
import { DocH2 } from "../../components/docs/DocH2";
import { DocP } from "../../components/docs/DocP";
import { DocCallout } from "../../components/docs/DocCallout";
import { DocCode } from "../../components/docs/DocCode";
import type { DocPageMeta } from "../registry";

export const globalMeta: DocPageMeta = {
  slug: "global",
  title: <fbt desc="Docs page title — Global & raw">{"global & raw"}</fbt>,
  description: (
    <fbt desc="Docs page description — Document-level CSS.">
      {
        "Document-level CSS that isn't scoped to a component — resets, body styles, and verbatim CSS."
      }
    </fbt>
  ),
  nav: { section: "language", order: 14 },
  searchText:
    'global "selector" { } writes CSS for a selector that lives outside any component\'s scoping — html, body, resets, third-party class hooks. global "body" { margin: 0; font-family: system.sans; } global "*, *::before, *::after" { box-sizing: border-box; } The selector is always a quoted string; global { sel { } } without a string does not parse. raw { } drops in verbatim CSS text with no processing at all — no scoping, no interpolation, no ${} expressions, exactly what you write. raw { @font-face { font-family: "Inter"; src: url("/fonts/inter.woff2") format("woff2"); } } Neither global nor raw produces any exported binding, so a file containing only these needs a side-effect import to run: import {} from "./reset.arv". Related: Imports, Composition.',
};

export function GlobalPage() {
  return (
    <DocArticle meta={globalMeta}>
      <DocP>
        <fbt desc="Docs content — global: what">
          {
            '`global "selector" { }` writes CSS for a selector that lives outside any component\'s scoping — `html`, `body`, resets, or hooking into a third-party class name.'
          }
        </fbt>
      </DocP>
      <DocCode
        label={"src/reset.arv"}
        code={`global "body" {
  margin: 0
  font-family: system.sans
}

global "*, *::before, *::after" {
  box-sizing: border-box
}`}
      />
      <DocCallout tone="info">
        <fbt desc="Docs note — global: string selector required">
          {
            "The selector is always a quoted string. `global { sel { } }` without a string does not parse in v2."
          }
        </fbt>
      </DocCallout>
      <DocH2>
        <fbt desc="Docs content — heading: raw">{"raw — verbatim CSS"}</fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — global: raw what">
          {
            "`raw { }` drops in verbatim CSS text with no processing at all — no scoping, no token resolution, and no `${}` interpolation. Whatever is between the braces is emitted exactly as written."
          }
        </fbt>
      </DocP>
      <DocCode
        label={"src/fonts.arv"}
        code={`raw {
  @font-face {
    font-family: "Inter";
    src: url("/fonts/inter.woff2") format("woff2");
  }
}`}
      />
      <DocCallout tone="warning">
        <fbt desc="Docs note — global: no interpolation">
          {
            "There's no `${}` interpolation inside `raw { }` — you can't splice in a token or var reference. For CSS driven by a token, use `global` with property declarations instead."
          }
        </fbt>
      </DocCallout>
      <DocP>
        <fbt desc="Docs content — global: side effect import">
          {
            'Neither `global` nor `raw` produces an exported binding. A file containing only these needs a side-effect import to actually run: `import {} from "./reset.arv"`.'
          }
        </fbt>
      </DocP>
      <DocH2>
        <fbt desc="Docs content — heading: related">{"Related"}</fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — global: related">
          {"[Imports](/docs/imports) · [Composition](/docs/composition)."}
        </fbt>
      </DocP>
    </DocArticle>
  );
}
