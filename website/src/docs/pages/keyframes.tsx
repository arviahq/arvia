import { DocArticle } from "../../components/docs/DocArticle";
import { DocH2 } from "../../components/docs/DocH2";
import { DocP } from "../../components/docs/DocP";
import { DocCallout } from "../../components/docs/DocCallout";
import { DocCode } from "../../components/docs/DocCode";
import type { DocPageMeta } from "../registry";

export const keyframesMeta: DocPageMeta = {
  slug: "keyframes",
  title: <fbt desc="Docs page title — Keyframes">{"Keyframes"}</fbt>,
  description: (
    <fbt desc="Docs page description — Named animations.">
      {
        "A first-class, referenceable-by-name construct — with a fixed compiled name, not a per-file hash."
      }
    </fbt>
  ),
  nav: { section: "language", order: 10 },
  searchText:
    'keyframes is a first-class, top-level construct: keyframes pulse { from { opacity: 1; } to { opacity: 0.45; } }. It is importable by name from another .arv file and referenced with a plain identifier in a value: import { pulse } from "./motion.arv"; style badge { animation: pulse duration.fast; }. Arvia resolves the identifier the same way it resolves a token reference, substituting the compiled name in the animation value. The compiled CSS name is a fixed prefix plus the literal name — arvia-kf-pulse — not a per-file hash, so two different files that both declare keyframes pulse produce the exact same CSS name and will collide if both ship in the same stylesheet; keep keyframe names project-unique. keyframes also has no TypeScript or JavaScript projection at all: it can be referenced from another .arv file\'s value position, but there is no binding to import into application TS/TSX code. A raw @keyframes at-rule still parses and compiles too, verbatim, with no import story and no prefix — both forms work today, with no diagnostic steering you toward one or the other. Related: Styles, Tokens, CSS output.',
};

export function KeyframesPage() {
  return (
    <DocArticle meta={keyframesMeta}>
      <DocP>
        <fbt desc="Docs content — keyframes: what">
          {
            "`keyframes` is a first-class, top-level construct — importable by name from another `.arv` file and referenced with a plain identifier, not a string:"
          }
        </fbt>
      </DocP>
      <DocCode
        label={"src/motion.arv"}
        code={`keyframes pulse {
  from { opacity: 1 }
  to { opacity: 0.45 }
}`}
      />
      <DocP>
        <fbt desc="Docs content — keyframes: reference">
          {
            "Import it and use it in an `animation` declaration from another `.arv` file. Arvia resolves the identifier the same way it resolves a token reference, substituting the compiled name:"
          }
        </fbt>
      </DocP>
      <DocCode
        label={"src/badge.arv"}
        code={`import { pulse } from "./motion.arv"
import { duration } from "./tokens.arv"

style badge {
  animation: pulse duration.fast
}`}
      />
      <DocCallout tone="warning">
        <fbt desc="Docs note — keyframes: not hashed">
          {
            "The compiled `@keyframes` name is a fixed prefix plus your literal name — `pulse` becomes `arvia-kf-pulse` — **not** a per-file hash. Two different files that both declare `keyframes pulse` produce the exact same CSS name and will collide if both ship in the same stylesheet, so keep keyframe names project-unique, the same discipline a plain global `@keyframes` always required."
          }
        </fbt>
      </DocCallout>
      <DocCallout tone="warning">
        <fbt desc="Docs note — keyframes: no ts binding">
          {
            "`keyframes` has no TypeScript/JavaScript projection at all — it can be referenced from another `.arv` file's value position, but there is no way to `import { pulse }` into application `.ts`/`.tsx` code; no binding is ever emitted for it."
          }
        </fbt>
      </DocCallout>
      <DocCallout tone="info">
        <fbt desc="Docs note — keyframes: raw still works">
          {
            "A raw `@keyframes` at-rule (the generic [at-rule](#) escape hatch) still parses and compiles too, verbatim — with your literal author-written name (no `arvia-kf-` prefix) and no import story. Both forms work today; there's no diagnostic steering you toward the `keyframes` keyword."
          }
        </fbt>
      </DocCallout>
      <DocH2>
        <fbt desc="Docs content — heading: related">{"Related"}</fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — keyframes: related">
          {"[Styles](/docs/styles) · [Tokens](/docs/tokens) · [CSS output](/docs/css-output)."}
        </fbt>
      </DocP>
    </DocArticle>
  );
}
