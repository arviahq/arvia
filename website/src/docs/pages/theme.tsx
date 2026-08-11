import { DocArticle } from "../../components/docs/DocArticle";
import { DocP } from "../../components/docs/DocP";
import { DocCallout } from "../../components/docs/DocCallout";
import { DocCode } from "../../components/docs/DocCode";
import type { DocPageMeta } from "../registry";

export const themeMeta: DocPageMeta = {
  slug: "theme",
  title: (
    <fbt desc="Docs page title — Theme (mega-block removed)">{"Mega theme block (removed)"}</fbt>
  ),
  description: (
    <fbt desc="Docs page description — Split into token/contract/theme in v2.">
      {
        "The single ambient theme { } block doesn't exist in v2 — it split into token, contract, and theme implements."
      }
    </fbt>
  ),
  nav: { section: "migrate", order: 6 },
  searchText:
    "A single ambient theme { color { } space { } } block referenced with no import, anywhere in the project, does not exist in v2 — writing it is a hard parse error. Design values split into three explicit, imported pieces: token declares one named group of values at a time, imported wherever referenced; contract declares a typed shape with no values; theme NAME implements CONTRACT fills that shape in, one instance per named skin. theme { color { primary = #635bff; } space { 2 = 8px; } } becomes token color { primary = #635bff; } token space = 4px * [0..8]; each imported explicitly. Related: Tokens, Contracts and theme implements, Coming from Arvia 0.x.",
};

export function ThemePage() {
  return (
    <DocArticle meta={themeMeta}>
      <DocCallout tone="warning">
        <fbt desc="Docs note — theme: removed">
          {
            "A single ambient `theme { }` block, referenced with no import anywhere in the project, doesn't exist in v2 — writing it is a hard parse error. Design values split into three explicit, imported pieces: [`token`](/docs/tokens) for named value groups, [`contract` + `theme … implements`](/docs/contracts) for named, coexisting skins."
          }
        </fbt>
      </DocCallout>
      <DocCode
        label={"0.x"}
        code={`theme {
  color {
    primary = #635bff;
  }
  space { 2 = 8px; 4 = 16px; }
}`}
      />
      <DocCode
        label={"v2"}
        code={`token color {
  primary = #635bff
}

token space = 4px * [0..8]`}
      />
      <DocP>
        <fbt desc="Docs content — theme: import required">
          {
            'Every file that references `color.primary` or `space.2` now imports it explicitly: `import { color, space } from "./tokens.arv"`. If some of your values varied by a mode/skin, see [Contracts](/docs/contracts) for the `contract` + `theme … implements` replacement.'
          }
        </fbt>
      </DocP>
      <DocP>
        <fbt desc="Docs content — theme: related">
          {
            "[Tokens](/docs/tokens) · [Contracts & theme implements](/docs/contracts) · [Coming from Arvia 0.x](/docs/from-arvia-0)."
          }
        </fbt>
      </DocP>
    </DocArticle>
  );
}
