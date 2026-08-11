import { DocArticle } from "../../components/docs/DocArticle";
import { DocH2 } from "../../components/docs/DocH2";
import { DocP } from "../../components/docs/DocP";
import { DocCallout } from "../../components/docs/DocCallout";
import { DocCode } from "../../components/docs/DocCode";
import type { DocPageMeta } from "../registry";

export const ts_projectionMeta: DocPageMeta = {
  slug: "ts-projection",
  title: <fbt desc="Docs page title — TS projection">{".d.ts shapes"}</fbt>,
  description: (
    <fbt desc="Docs page description — What each construct types to.">
      {"Exactly what TypeScript type each construct projects to, and why."}
    </fbt>
  ),
  nav: { section: "language", order: 11 },
  searchText:
    "Every .arv file compiles to a .d.ts alongside its JS. token groups collapse into tokens plus named group exports; an entry types as a var() string literal when its group has modes, plain string otherwise — decided per group, not per file. theme … implements always uses var() slot types. var → { name, set }. style → string constant when exported (compose-only styles may omit the binding). component → Props + Slots function. keyframes / global / raw → no value export. Related: Runtime API, Compiler API, TypeScript checking.",
};

export function TsProjectionPage() {
  return (
    <DocArticle meta={ts_projectionMeta}>
      <DocP>
        <fbt desc="Docs content — ts-projection: intro">
          {
            "Every `.arv` file compiles to a `.d.ts` alongside its JS — importing it is fully typed with no separate type-generation step. This page is the reference for exactly what each construct projects to."
          }
        </fbt>
      </DocP>
      <DocH2>
        <fbt desc="Docs content — heading: token">{"token"}</fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — ts-projection: token what">
          {
            "Every `token` group in a file collapses into one aggregate `tokens` const, keyed by group name — plus a named export per group when the identifier is free, and one union type per group. An entry types as a `var()` string literal when *that group* declares `modes`, or a plain `string` otherwise:"
          }
        </fbt>
      </DocP>
      <DocCode
        label={".d.ts"}
        code={`export declare const tokens: {
  readonly color: {
    readonly primary: string;
    readonly text: "var(--arvia-color-text)"; // this group has modes
  };
  readonly space: {
    readonly md: string; // no modes → plain string, even if color is moded
  };
};
export declare const color: (typeof tokens)["color"];
export declare const space: (typeof tokens)["space"];
export type ColorToken = keyof (typeof tokens)["color"];`}
      />
      <DocH2>
        <fbt desc="Docs content — heading: contract and theme">{"contract & theme implements"}</fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — ts-projection: contract">
          {
            "A `contract` produces no type of its own — it's purely a compile-time check on its implementers. Each `theme … implements` types to a const object: `className` is a string-literal (its generated class), and every slot is *always* a string-literal `var()` reference — unconditionally, unlike a `token` entry:"
          }
        </fbt>
      </DocP>
      <DocCode
        label={".d.ts"}
        code={`export declare const spotlight: {
  readonly className: "arvia-theme-spotlight";
  readonly accent: "var(--arvia-theme-spotlight-accent)";
  readonly surface: "var(--arvia-theme-spotlight-surface)";
};`}
      />
      <DocH2>
        <fbt desc="Docs content — heading: var">{"var"}</fbt>
      </DocH2>
      <DocCode
        label={".d.ts"}
        code={`export declare const accent: {
  readonly name: "--accent";
  set(v: string): import("csstype").Properties;
};`}
      />
      <DocCallout tone="info">
        <fbt desc="Docs note — ts-projection: var set">
          {
            "`set()` returns a plain style-object patch — typed with `csstype`'s `Properties` so it spreads straight into a React `style` prop — not a DOM mutation. The declared type (`<color>`, `<length>`, a union, …) narrows what `set()`'s *parameter* accepts; it doesn't change the return type."
          }
        </fbt>
      </DocCallout>
      <DocH2>
        <fbt desc="Docs content — heading: style">{"style"}</fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — ts-projection: style what">
          {
            "A `style` types as a plain string constant when it is exported — `style` has no `variant` blocks in v2. Styles used only as `composes` sources (with no context-class role) are omitted from JS and `.d.ts` because their declarations are already inlined into consumers; CSS for those classes still emits."
          }
        </fbt>
      </DocP>
      <DocCode label={".d.ts"} code={"export declare const card: string;"} />
      <DocH2>
        <fbt desc="Docs content — heading: component">{"component"}</fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — ts-projection: component what">
          {
            "A `component` always types as a function returning a `Slots` object — one `string` field per declared slot, `root` always included — plus a `Props` interface if it has any `variant`:"
          }
        </fbt>
      </DocP>
      <DocCode
        label={".d.ts"}
        code={`export type ButtonSlots = {
  root: string;
  icon: string;
};
export type ButtonProps = {
  tone?: "primary" | "danger";
  size: "sm" | "lg";
};
export declare function Button(props: ButtonProps): ButtonSlots;`}
      />
      <DocCallout tone="info">
        <fbt desc="Docs note — ts-projection: component required prop">
          {
            "A `variant` with no inline `: default` drops the `?` — its prop is required, not optional. If every variant has a default (or there are none at all), the whole `props` parameter itself becomes optional: `Button(props?: ButtonProps)`. Either way, calling it always returns the `Slots` object — never a bare string, even for a component with only `root`."
          }
        </fbt>
      </DocCallout>
      <DocH2>
        <fbt desc="Docs content — heading: keyframes">{"keyframes"}</fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — ts-projection: keyframes none">
          {
            "`keyframes` produces **no type or value export at all**. It can be referenced from another `.arv` file's value position (`animation: pulse 1s`), but there is no `import { pulse }` for application `.ts`/`.tsx` code — not even a branded string."
          }
        </fbt>
      </DocP>
      <DocH2>
        <fbt desc="Docs content — heading: global and raw">{"global & raw"}</fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — ts-projection: no exports">
          {
            'Neither `global` nor `raw` produces a value or type export. A file containing only these types as a module with no exports — import it for its side effects with `import {} from "./file.arv"`.'
          }
        </fbt>
      </DocP>
      <DocH2>
        <fbt desc="Docs content — heading: related">{"Related"}</fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — ts-projection: related">
          {
            "[Runtime API](/docs/api-runtime) · [Compiler API](/docs/api-compiler) · [TypeScript checking](/docs/typecheck)."
          }
        </fbt>
      </DocP>
    </DocArticle>
  );
}
