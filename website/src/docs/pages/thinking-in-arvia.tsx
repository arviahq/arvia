import { DocArticle } from "../../components/docs/DocArticle";
import { DocH2 } from "../../components/docs/DocH2";
import { DocLi } from "../../components/docs/DocLi";
import { DocP } from "../../components/docs/DocP";
import { DocUl } from "../../components/docs/DocUl";
import { DocCallout } from "../../components/docs/DocCallout";
import { DocTable } from "../../components/docs/DocTable";
import type { DocPageMeta } from "../registry";

export const thinking_in_arviaMeta: DocPageMeta = {
  slug: "thinking-in-arvia",
  title: <fbt desc="Docs page title — Thinking in Arvia">{"Thinking in Arvia"}</fbt>,
  description: (
    <fbt desc="Docs page description — The mental model behind Arvia.">
      {"The mental model: modules, one class per style, and which construct to reach for."}
    </fbt>
  ),
  nav: { section: "deep-dives", order: 0 },
  searchText:
    "Arvia is built on two ideas: an .arv file is an ordinary ES module, and a style only ever styles the element it's on — never a descendant. Everything else in the language exists to make those two ideas sufficient. Modules, not an environment Every name — a token group, a contract, a style, a component — is visible only where you import it, exactly like TypeScript. There is no ambient theme and nothing implicit: an unimported reference is a compile error. Self-styling, and where component fits in A style styles exactly the element it's put on. A component is not an exception to this — it's a bundle of several self-styling parts (slots) under one name, still only ever addressing its own slots, never reaching into another component. Two components react to each other's state today only through composes (inlining another style's declarations at compile time into one class) — a context ref for reacting to an ancestor is designed but not implemented yet. The construct ladder: global/raw for document-level rules outside any style's scope; style for one class, self-styling only, no props; + composes to splice another style's declarations in, inlined, one compiled class; component the moment you need more than one part or a prop, starting from an implicit root slot; + slot (declared by use, or slot name { }) for more parts; + variant name: default for a typed, optional-by-default choice; + when for styling a specific combination of variant values. Tokens, contracts, and vars form a similar small ladder for values: a token is a fixed compile-time constant; a contract plus theme implements blocks are named, coexisting, compile-time-resolved skins, always exposed as var() references from TS; a var is a real runtime CSS custom property, set imperatively, for values no compile-time construct can know ahead of render. Trust the output Class names are hashed from the file path and declared name, not from style content, so editing a declaration changes only the CSS. composes is the one exception worth internalizing precisely: it flattens at compile time rather than joining two classes, so the composing construct's own declarations always win a conflict through plain declaration order, not through any cascade-layer machinery. See Composition for the full mechanics, and Components for the multi-part construct.",
};

export function ThinkingInArviaPage() {
  return (
    <DocArticle meta={thinking_in_arviaMeta}>
      <DocP>
        <fbt desc="Docs content — thinking: opening">
          {
            "Arvia is built on two ideas: an `.arv` file is an ordinary ES module, and a style only ever styles the element it's on — never a descendant. Everything else in the language exists to make those two ideas sufficient."
          }
        </fbt>
      </DocP>
      <DocH2>
        <fbt desc="Docs content — heading: modules">{"Modules, not an environment"}</fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — thinking: modules">
          {
            "Every name — a token group, a `contract`, a `style`, a `component` — is visible only where you import it, exactly like TypeScript. There is no ambient theme and nothing implicit: an unimported reference is a compile error, not a lookup into some shared global scope."
          }
        </fbt>
      </DocP>
      <DocP>
        <fbt desc="Docs content — thinking: why modules">
          {
            "This makes an `.arv` file's dependencies fully legible from its import list — reading the top of a file tells you everything it can possibly reference."
          }
        </fbt>
      </DocP>
      <DocH2>
        <fbt desc="Docs content — heading: self-styling">
          {"Self-styling — and where component fits in"}
        </fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — thinking: self-styling">
          {
            "A [`style`](/docs/styles) styles exactly the element it's put on, full stop — no descendant selector, no reaching into a child, checked at compile time (`ARV250`)."
          }
        </fbt>
      </DocP>
      <DocP>
        <fbt desc="Docs content — thinking: component not an exception">
          {
            "A [`component`](/docs/components) is not an exception to this rule — it's a *bundle of several self-styling parts* (slots) under one name. Each slot is still only ever addressed from inside its own component; there's no `Other.slot { … }` syntax to reach into a different component's part. Two components reacting to each other's state use [`composes`](/docs/composition) (splice declarations at compile time) or a [context ref](/docs/styles) (`${Card}:hover &`) so the child styles itself when the ancestor matches."
          }
        </fbt>
      </DocP>
      <DocH2>
        <fbt desc="Docs content — heading: ladder">{"The construct ladder"}</fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — thinking: ladder lead-in">
          {
            "Reach for the least amount of construct that expresses what you need, and add on top as requirements grow:"
          }
        </fbt>
      </DocP>
      <DocTable
        headers={[
          <fbt desc="Docs table header — rung">{"Rung"}</fbt>,
          <fbt desc="Docs table header — adds">{"What it adds"}</fbt>,
        ]}
        rows={[
          [
            "global / raw",
            <fbt desc="Docs table cell — global raw">
              {"Document-level rules, outside any style's scope."}
            </fbt>,
          ],
          [
            "style",
            <fbt desc="Docs table cell — style">{"One class, self-styling only, no props."}</fbt>,
          ],
          [
            "+ composes",
            <fbt desc="Docs table cell — composes">
              {"Another style's declarations, spliced in at compile time — still one class."}
            </fbt>,
          ],
          [
            "component",
            <fbt desc="Docs table cell — component">
              {
                "A second element (implicit `root` slot) or a prop — the moment `style` isn't enough."
              }
            </fbt>,
          ],
          [
            "+ slot",
            <fbt desc="Docs table cell — slot">
              {"More parts, declared by use or pre-registered with `slot name { }`."}
            </fbt>,
          ],
          [
            "+ variant : default",
            <fbt desc="Docs table cell — variant">
              {"A typed choice from the call site, optional by default."}
            </fbt>,
          ],
          [
            "+ when",
            <fbt desc="Docs table cell — when">
              {"Styles for one specific combination of variant values."}
            </fbt>,
          ],
        ]}
      />
      <DocH2>
        <fbt desc="Docs content — heading: value ladder">{"Tokens, contracts, and vars"}</fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — thinking: value ladder">
          {"Values form a similar small ladder, ordered by how late they're decided:"}
        </fbt>
      </DocP>
      <DocUl>
        <DocLi>
          <fbt desc="Docs list item — token">
            {
              "A [`token`](/docs/tokens) is a fixed compile-time constant — inlined when its group has no modes, a `var()` when it does."
            }
          </fbt>
        </DocLi>
        <DocLi>
          <fbt desc="Docs list item — contract">
            {
              "A [`contract`](/docs/contracts) plus `theme … implements` blocks give you named, coexisting, author-chosen skins — every slot resolves at compile time to a `var()` reference on that theme's class, always, not just once two themes coexist."
            }
          </fbt>
        </DocLi>
        <DocLi>
          <fbt desc="Docs list item — var">
            {
              "A [`var`](/docs/vars) is a real, runtime-settable CSS custom property — the one value in the language nothing else resolves at compile time."
            }
          </fbt>
        </DocLi>
      </DocUl>
      <DocH2>
        <fbt desc="Docs content — heading: trust the output">{"Trust the output"}</fbt>
      </DocH2>
      <DocP>
        <fbt desc="Docs content — thinking: trust output">
          {
            "Class names are hashed from the file path and declared name — never from style content — so editing a declaration changes only the CSS, byte for byte leaving the JS alone."
          }
        </fbt>
      </DocP>
      <DocCallout tone="warning">
        <fbt desc="Docs note — thinking: composes flattens">
          {
            "`composes` is the one exception worth internalizing precisely: it **flattens at compile time** rather than joining two classes at runtime. The composing construct still exports exactly one class, with the composed style's declarations spliced in first — so the composing construct's own declarations always win a same-property conflict through plain CSS declaration order, not through any cascade-layer or specificity mechanism. See [Composition](/docs/composition) for the full mechanics, and [Components](/docs/components) for how `variant`/`when` classes, by contrast, genuinely do join at runtime."
          }
        </fbt>
      </DocCallout>
    </DocArticle>
  );
}
