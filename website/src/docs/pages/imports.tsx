import { DocArticle } from "../../components/docs/DocArticle";
import { DocH2 } from "../../components/docs/DocH2";
import { DocP } from "../../components/docs/DocP";
import { DocCallout } from "../../components/docs/DocCallout";
import { DocCode } from "../../components/docs/DocCode";
import type { DocPageMeta } from "../registry";

export const importsMeta: DocPageMeta = {
  slug: "imports",
  title: <fbt desc="Docs page title — Imports">{"Files & imports"}</fbt>,
  description: (
    <fbt desc="Docs page description — The module system.">
      {"An .arv file is a module. Import what you use — nothing is ambient."}
    </fbt>
  ),
  nav: { section: "language", order: 0 },
  searchText:
    'An .arv file is an ordinary ES module. Every top-level declaration — token, contract, theme, var, style, keyframes — is implicitly exported under its own name; there is no export keyword. import { button } from "./button.arv"; import { color, space } from "./tokens.arv". Relative paths only, extension required. The braces are required even when importing nothing. Pull in a file purely for its global rules or top-level at-rules with an empty-braces import: import {} from "./reset.arv";. There is no global environment — a name is visible only if you import it, exactly like TypeScript. (The one exception: the Vite plugin\'s theme option seeds every file\'s checker with the shared theme\'s tokens, so token refs resolve without an import — see Installation — but you still need one import somewhere for its CSS to ship.) An unimported reference is a compile error with a did-you-mean suggestion, the same as a genuinely unknown name. Import cycles (A imports B which imports A, directly or through composes) are a compile error. Related: Tokens, Contracts & theme implements, From Arvia 0.x.',
};

export function ImportsPage() {
  return (
    <DocArticle meta={importsMeta}>
      <DocP>
        <fbt desc="Docs content — imports: what">
          {
            "An `.arv` file is an ordinary ES module. You import what you need from other files, and every top-level declaration is implicitly exported — there is no `export` keyword:"
          }
        </fbt>
      </DocP>
      <DocCode
        label={"src/tokens.arv"}
        code={`token color {
  primary = #635bff
  text = #18181b
}`}
      />
      <DocCode
        label={"src/button.arv"}
        code={`import { color } from "./tokens.arv"

style button {
  background: color.primary
  color: white
}`}
      />
      <DocP>
        <fbt desc="Docs content — imports: usage">
          {"Import it from your app the same way, with a relative path and the `.arv` extension:"}
        </fbt>
      </DocP>
      <DocCode
        label={"App.tsx"}
        code={`import { button } from "./button.arv"

<button className={button}>Save</button>`}
      />
      <DocCallout tone="info">
        <fbt desc="Docs note — imports: no ambient">
          {
            "Arvia has no general global environment. Every name — a token group, a style, a `keyframes` — is visible only where you import it, exactly like TypeScript. Referencing a name you haven't imported is a compile error with a did-you-mean suggestion, the same as a genuinely unknown one. The one built-in exception is the shared theme file: the Vite plugin's `theme` option seeds every `.arv` file's checker with its tokens, so `color.primary` resolves without an import — see [Installation](/docs/installation)."
          }
        </fbt>
      </DocCallout>
      <DocH2>
        <fbt desc="Docs content — heading: side-effect imports">{"Side-effect imports"}</fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — imports: side-effect">
          {
            "A file can also produce plain CSS with no named export at all — `global` blocks and top-level at-rules like `@font-face`. Pull one in purely for those side effects with an empty-braces import, once, from your entry point — the braces are required even when you're not importing any name:"
          }
        </fbt>
      </DocP>
      <DocCode
        label={"src/main.tsx"}
        code={`import {} from "./reset.arv"
import {} from "./tokens.arv"`}
      />
      <DocCallout tone="warning">
        <fbt desc="Docs note — imports: cycles">
          {
            "A cycle — file A imports B, which imports A back, whether through a plain import or through `composes` — is a compile error. Keep tokens and shared styles at the bottom of your dependency graph, and everything else flows one direction from there."
          }
        </fbt>
      </DocCallout>
      <DocH2>
        <fbt desc="Docs content — heading: related">{"Related"}</fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — imports: related">
          {
            "[Tokens](/docs/tokens) · [Contracts & theme implements](/docs/contracts) · [Coming from Arvia 0.x](/docs/from-arvia-0)."
          }
        </fbt>
      </DocP>
    </DocArticle>
  );
}
