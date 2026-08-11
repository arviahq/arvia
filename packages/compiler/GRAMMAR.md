# Arvia grammar (v2)

Normative surface syntax for `.arv` files, reflecting the parser in
`src/parser/parser.ts`, the AST in `src/ast/nodes.ts`, and the checker/codegen
in `src/checker/checker.ts`, `src/ir/build.ts`, and `src/generators/*`. Where
compiled behavior matters more than syntax shape, the relevant AST node,
diagnostic code, or generator is named so this file stays checkable against
the source. Every claim below was verified by reading the cited file, not
inferred from intent — where the implementation is incomplete or surprising,
that's called out explicitly rather than smoothed over.

Notation: EBNF-ish. `"literal"` is a punctuation/keyword token, `ident` is an
identifier, `{ }` is zero-or-more, `[ ]` is optional, `|` is alternation.
Angle brackets in the grammar itself (e.g. `"<" ident ">"`) are literal `<`/`>`
characters in source, not meta-notation.

## Lexical notes

- Identifiers: `[A-Za-z_][A-Za-z0-9_-]*` (hyphenated — covers custom
  properties and vendor prefixes as raw values, and kebab-case names).
- A token that _starts_ with a digit lexes as kind `number` but its body still
  consumes identifier characters (letters, digits, `_`, `-`), so `2xl` and
  `space`'s scale member `2` both lex as one token — token/scale names may
  start with a digit (`token space { 2 = 8px }`). A digit-only token followed
  by `.` + digits is instead read as a decimal number (`0.5`), and a trailing
  `%` is absorbed into a number token.
- Strings: `"…"` or `'…'`, `\`-escaped, single-line only (a literal newline
  before the closing quote is a lex error, `ARV003`).
- Comments: `// line` and `/* block */`, anywhere whitespace is allowed.
- **Semicolons are optional.** Every statement-like production accepts a
  trailing `;`, but a newline (or the closing `}`) terminates it just as well
  — declaration values stop at an unnested `;`, `}`, or newline (see
  `Lexer.rawValue`). Use `;` to fit more than one statement on a line.
- Two spellings are assignment-shaped but mean different things:
  - `=` — **definitions**: token entries, contract slot types, theme entries,
    `var` declarations. Always `=`, never `:` — a token entry written
    `name: value` does not parse (`parseTokenEntry` calls `expect("eq")`
    unconditionally).
  - `:` — **CSS properties**: `property: value` inside any style body, plus
    the `variant name: default` and `when a == b` shorthands (which reuse the
    `colon`/`eqeq` tokens, not `=`).

## File structure

```
file = { top } ;
top  = import | token | contract | theme | var_decl
     | style | component | keyframes | global | atrule ;
```

These nine keywords (plus a leading `@` for a top-level at-rule) are the
**entire** top-level keyword set (`parser.ts`'s `TOP_KEYWORDS`). There is no
`recipe`, `use`, `slots`, `defaults`, `compound`, or mega `theme { }` (without
`implements`) fallback anywhere in the parser — a file using pre-v2 syntax
does not parse; see [No legacy compatibility mode](#no-legacy-compatibility-mode-yet)
below, which is a correction to earlier drafts of this document.

Every top-level `import`, `token`, `contract`, `theme`, `var`, `style`,
`component`, and `keyframes` declaration is **implicitly exported** — there is
no `export` keyword. A file with only `global`/`atrule` top-level items
compiles to CSS-only output; see [Global styles](#global-styles) for what that
means for its generated `.d.ts`/`.js`.

## Imports

```
import      = "import" "{" [ import_name { "," import_name } [","] ] "}"
              "from" string ;
import_name = ident [ "as" ident ] ;
```

```arv
import { color, space, FocusRing } from "./theme.arv"
import { Button as PrimaryButton } from "./button.arv"
import {} from "./reset.arv"
```

- The `{ }` braces are **required** even when importing nothing — `parseImport`
  unconditionally expects `lbrace` right after the `import` keyword, so there
  is no bareword `import "./file.arv"` form. To pull in a file purely for its
  CSS side effects (a `global`/`raw`-only file), write `import {} from "./file.arv"`.
- The path resolves relative to the importing file; extension resolution is
  handled by the module resolver (`src/resolve/modules.ts`).
- A cycle in the import graph is a compile error (`ARV200`); an unresolvable
  specifier is `ARV201`.
- There is no wildcard/namespace import and no default export — every binding
  is named.

## Tokens

```
token         = "token" ident ( "=" scale | "{" token_block_item* "}" ) ;
token_block_item
              = modes_sugar | token_entry ;
modes_sugar   = "modes" ":" ident { "|" ident } [";"] ;
token_entry   = ident "=" value { mode_value } [ doc ] [";"] ;
mode_value    = "@" ident "=" value ;
doc           = "doc" string ;
```

```
scale        = linear_scale | enum_scale | oklch_scale ;
linear_scale = value "*" "[" number ".." number "]" ;
enum_scale   = "[" value { "," value } "]" "as" "[" ident { "," ident } "]" ;
oklch_scale  = "oklch-scale" "(" number arrow number
               { "," ident ":" number } ")" ;                     // arrow: "->" or "→"
```

```arv
token space = 4px * [0..12]                          // space.0 … space.12
token radius = [2px, 4px, 8px, 999px] as [sm, md, lg, full]

token color {
  modes: light | dark
  primary = #635bff
  text = #18181b @dark = #f4f4f5                      // inline per-mode override
  surface = #ffffff doc "Card and panel backgrounds"
}
```

- `token NAME = scale` is the flat form: one token group generated from an
  expression, no braces.
- `token NAME { … }` is the block form: `modes: a | b` declares which modes
  exist **for this group**; an entry may add its own `@mode = value` suffix.
  **There is no group-level `@mode { entries }` override block** — only the
  inline per-entry `@mode = value` suffix shown above exists in the grammar.
- Mode names from every group are also unioned into a file-wide `env.modes` /
  `themeModes` list used when choosing the light-dark vs attribute emission
  strategy (see [Mode compilation](#mode-compilation)). Whether a _given_
  group's CSS references and `.d.ts` entries become `var()` vs literals is
  decided by **`env.groupModes[group]`** — only that group declaring `modes`
  — see [.d.ts shapes](../../website/src/docs/pages/ts-projection.tsx).
- A bare CSS-typed value (`#635bff`, `4px`, `12`, `100ms`, `45deg`) infers a
  type (`<color>`, `<length>`, `<number>`, `<time>`, `<angle>`, `<percentage>`,
  `<integer>`) used to check `contract`/`var` compatibility.
- A group with no modes at all compiles every reference to it (`color.primary`)
  straight to its literal value, inline, wherever it's used — no custom
  property. A group with modes compiles each reference to `var(--arvia-<group>-<name>)`
  and additionally emits the `:root`/media/attribute declarations described in
  [Mode compilation](#mode-compilation) below. `doc` strings feed editor
  hovers and the generated token catalog.

### Mode compilation

When any group has modes (`modedThemeVars` non-empty and `themeModes` set),
`src/generators/css/emit.ts` picks one of two strategies from the file-wide
`themeModes` list (only **moded** groups participate — unmoded groups stay
literal):

- **Exactly two modes named `light` and `dark`** (in that order): each color
  token collapses to one `:root` declaration using `light-dark()` plus
  `color-scheme: light dark`, so it follows the OS scheme with zero extra
  rules; a non-color mode-varying value (e.g. a `box-shadow`) instead keeps a
  `@media (prefers-color-scheme: dark)` override. Either way, an explicit
  `[data-arvia-theme="light"]` / `[data-arvia-theme="dark"]` attribute
  override (which also flips `color-scheme`) lets the page switch manually.
- **Any other mode shape** (three-plus modes, or names other than
  `light`/`dark`): a `:root` block with the first mode's values, a
  `@media (prefers-color-scheme: dark)` override for the second mode's
  differing values, and one `[data-arvia-theme="<mode>"]` block per mode with
  only the values that differ from the default.

## Contracts and themes

```
contract      = "contract" ident "{" { contract_slot } "}" ;
contract_slot = ident "=" type [";"] ;
theme         = "theme" ident "implements" ident "{" { theme_entry } "}" ;
theme_entry   = ident "=" value [";"] ;
type          = type_atom { "|" type_atom } ;
type_atom     = "<" ident ">" ;
```

```arv
contract Mode {
  text = <color>
  surface = <color>
}

theme light implements Mode {
  text = #18181b
  surface = #ffffff
}

theme dark implements Mode {
  text = #f4f4f5
  surface = #18181b
}
```

- A `contract` declares named, typed slots — a structural shape, no values.
  **It compiles to nothing by itself** — no `.d.ts` interface, no runtime
  value; `src/generators/dts/emit.ts` never reads `ir` for contracts. It only
  exists to be checked against by `theme … implements`.
- `theme NAME implements CONTRACT` must assign every slot exactly once;
  a missing slot (`ARV213`), an unknown contract (`ARV210`), a slot absent
  from the contract (`ARV211`), or a value of the wrong CSS type (`ARV212`)
  are compile errors.
- Each `theme` compiles to a CSS class (`.arvia-theme-<name>`, one custom
  property per slot named `--arvia-theme-<name>-<slot>`) and a matching TS/JS
  object: `{ className: "arvia-theme-<name>", <slot>: "var(--arvia-theme-<name>-<slot>)" }`.
  **Every slot is always a `var()` string, unconditionally** — there is no
  special case for a contract with only one implementer; `dts/emit.ts` and
  `js/emit.ts` both always wrap every theme slot in `var(...)`.

## Vars

```
var_decl = "var" ident "=" type [ "default" value ] [";"] ;
```

```arv
var progress = <percentage> default 0%
var accent = <color>
```

- `var` is the only _runtime_-settable value in the language; every other
  construct resolves entirely at compile time.
- Compiles to a CSS custom property (`--arvia-var-<name>`) and this exact TS
  shape (`dts/emit.ts`): `{ readonly name: "--arvia-var-<name>"; set(v: T): import("csstype").Properties }`
  — no element parameter, and the type is csstype's `Properties`, not React's
  `CSSProperties` (structurally close, not the same import). `T` is
  `` `${number}%` `` for `<percentage>`, `number` for `<number>`/`<integer>`,
  and `string` for everything else (including `<color>`/`<length>`). At
  runtime, `.set(v)` returns a plain `{ [cssVarName]: v }` object meant to be
  spread into an inline `style` prop.
- Reference a var like a token (`progress`); provide an inline fallback for
  an unset var with `or`: `accent or color.primary` → `var(--arvia-var-accent, <resolved color.primary>)`.
  A declared `default` becomes the `var()` fallback automatically when no
  `or` is written.
- A compile-time color function (`.darken()`, `.lighten()`) cannot apply to a
  var's value (`ARV270` — use relative color syntax, `oklch(from var(...) …)`).

## Styles

```
style        = "style" ident [ composes ] "{" { style_item } "}" ;
composes     = "composes" ident { "," ident } ;
style_item   = decl | nest | context | raw | atrule ;
decl         = ident ":" value [";"] ;
nest         = [ raw_selector ] "&" [ raw_selector ] "{" { style_item } "}" ;
context      = "$" "{" path "}" raw_middle "&" "{" { decl } "}" ;
path         = ident { "." ident } ;
raw          = "raw" "{" css_text "}" ;
```

```arv
import { color } from "./theme.arv"
import { focusRing } from "./focus-ring.arv"

style button composes focusRing {
  display: inline-flex
  background: color.primary

  &:hover { filter: brightness(1.05) }
}
```

- `composes` is a **header clause**, written after the name and before `{` —
  not a statement inside the body. It always names other `style`s (which
  never have variants, so there's nothing to forward).
- **`composes` inlines, it does not concatenate classes.** `ir/build.ts`'s
  `buildStyleDecl` splices the composed style's declarations/states/at-rules
  in _before_ the composing style's own, all under `button`'s single compiled
  class — `button` still exports exactly one class name (`export const button
= "button_<hash>"`), never a space-joined pair. Because the composing
  style's own declarations are appended after the composed ones inside the
  _same_ CSS rule, they win any same-property conflict via plain CSS
  declaration order — no cascade layers or specificity games needed. If the
  composed style (`focusRing`) is also imported and used directly elsewhere,
  its CSS is emitted a second time under its own class; nothing is
  deduplicated across the two.
- A `style` has exactly one class — no `slot`, `variant`, or `when` inside a
  `style` body (that is what `component` is for). It only ever styles the
  element it is put on: no descendant/combinator selector past `&`, checked —
  `ARV250`.
- `nest` (`&` / `[sel] &`) states this element with a pseudo-class, attribute
  selector, combinator suffix, or an ancestor/compound prefix before `&`
  (Sass-style: `[data-open=true] &` → `[data-open=true] .this`):

```arv
style chevron {
  opacity: 0.55

  [data-open=true] & {
    transform: rotate(180deg)
  }

  .toolbar &:hover {
    opacity: 1
  }
}
```

  Compiles to `[data-open=true] .chevron_<hash>` and
  `.toolbar .chevron_<hash>:hover`. A trailing space before `&` is the
  descendant combinator; omit it for a compound selector
  (`[data-open=true]&` → `[data-open=true].chevron_<hash>`). Every `&` in
  the nest is replaced by the owning class, so `& + &` becomes
  `.this + .this`.
- `context` (`${Path} middle & { … }`) restyles this element when another
  in-scope style or component slot matches — see
  [Context refs](#context-refs).

### Context refs

```arv
style card {
  padding: space.4
}

style cardTitle {
  color: color.text

  ${card}:hover & {
    color: color.primary
  }
}
```

`${Path}` is any dotted identifier path naming a `style` or a
`component` / `component.slot` **in scope**: declared in the same file, or
explicitly imported (aliases honored). Names that merely exist in a shared
`env` from another file are **not** visible until imported. `middle` is
selector suffix text up to `&` (including a trailing space when you write
`${card}:hover &` for the descendant combinator, or a bare `${card} &`).
`&` is this element.

`middle` must not contain `,` `{` `}` `;` (**ARV281**) — those would split
or escape the emitted selector list. The context body may only contain
declarations (**ARV282**); nests, at-rules, and slots are rejected for now.

Compiles to:

```css
.card_<hash > :hover .cardTitle_<hash > {
  color: …;
}
```

Compound (no space before `&`) attaches to the context class on the same
element:

```arv
${card}.active& { … }
```

→ `.card_<hash>.active.cardTitle_<hash> { … }`

- Bare `${Card}` resolves to the component's `root` slot class;
  `${Card.icon}` resolves to that slot.
- Unknown or out-of-scope paths are **ARV280**. Path segments beyond
  `Component.slot` are rejected the same way (no deeper paths today).
- Context refs are the group-hover / ancestor-state pattern that self-styling
  forbids writing as `& .child` from the parent (ARV250).

## Components

```
component      = "component" ident "{" { component_item } "}" ;
component_item = base | variant | when | slot_decl | local_tokens
               | raw | decl | nest | context | atrule | slotblock ;

base           = "base" [ composes ] "{" { body_item } "}" ;
body_item      = decl | nest | context | slotblock | raw | atrule ;
slotblock      = ident "{" { style_item } "}" ;                    // slot styled inline, declared by use
slot_decl      = "slot" ident "{" { style_item } "}" ;             // explicit registration

variant        = "variant" ident [ ":" ident ] "{" { arm } "}" ;
arm            = ident "{" { body_item } "}" ;
when           = "when" condition { "&&" condition } "{" { body_item } "}" ;
condition      = ident "==" ident ;

local_tokens   = "tokens" "{" { token_entry | token_group } "}" ;
token_group    = ident "{" { token_entry } "}" ;
```

```arv
import { color, space, radius } from "./theme.arv"

component Button {
  slot icon { flex-shrink: 0 }               // explicit registration

  base {
    display: inline-flex
    align-items: center
    gap: space.2
    padding: space.2 space.4
    border-radius: radius.md
    background: color.primary

    label { font-weight: 600 }               // declared by use — no prior slot needed

    &:hover { icon { transform: translateX(2px) } }
  }

  variant tone: primary {
    primary { background: color.primary }
    danger  { background: color.danger }
  }

  variant size {
    sm { padding: space.1 space.3 }
    lg { padding: space.3 space.5 }
  }

  when tone == danger && size == sm {
    root { font-weight: 700; text-transform: uppercase }
  }
}
```

- Every component has an implicit `root` slot. A bare `ident { … }` — at the
  component's top level, inside `base`, inside a `variant` arm, or inside a
  `when` — styles that slot, creating it if it doesn't already exist
  (`ir/build.ts`'s `collectSlots`, called "declared by use"). `slot NAME { … }`
  pre-registers a slot (its body may be empty, `slot icon {}`) without
  requiring it to be referenced elsewhere.
- **Scoping is component-local and unchecked.** A slot block only ever
  addresses _this_ component's own slots — there's no `Other.slot { … }`
  addressing syntax at all (a slotblock name is a single bare identifier, not
  a dotted path). This is a structural fact (the grammar has no path form
  here), not something the checker separately validates — there's no
  dedicated diagnostic for it. To style based on another component's state,
  the language's intended mechanism is a [context ref](#context-refs).
- `variant NAME: default { arms }` declares the axis and its default value
  inline — a variant with no `: default` is a required prop. There is no
  separate `defaults { }` block in the grammar at all (v1's mega-block does
  not parse).
- `when cond && cond { … }` applies only when every listed
  `variant == value` condition matches; conditions reference a declared
  variant/arm (`ARV261`/`ARV262`) and can't contradict each other
  (`ARV263`). There is no `compound { }` block in the grammar.
- `base [composes A, B] { … }` composes other (variant-less) styles into the
  component's `root` slot, inlined the same way a `style`'s `composes` is
  (see [Styles](#styles) — declarations spliced in, one class out, no
  space-joined pair).
- `tokens { … }` declares component-local tokens (flat or grouped), visible
  only inside this component, shadowing the shared theme by name.
- At runtime, a component always exports `Name(props?) → { [slot]: string }`.
  The emitter specializes the body ([How compilation works](../../website/src/docs/pages/compilation.tsx)):
  - **No variants / `when`:** return a frozen slot map; no runtime import.
  - **Cartesian product ≤ 64:** precomputed combo table (`Name_T`); `when`
    compounds baked into each row; no runtime import.
  - **Larger:** import `v` or `h` from `@arviahq/runtime/recipe` and pass base /
    variant / compound tables. Variants and `when`s remain separate CSS classes
    joined at call time — the opposite of `composes`, which inlines at compile
    time into a single class. Don't conflate the two.

## Keyframes

```
keyframes = "keyframes" ident "{" { step } "}" ;
step      = ident "{" { decl } "}" ;                                // ident: "from" | "to" | "50%"
```

```arv
keyframes pulse {
  from { opacity: 1 }
  to   { opacity: 0.45 }
}
```

- `keyframes NAME { … }` is a first-class, top-level declaration and the only
  way to name an animation for reference from a `value` (`animation: pulse …`)
  inside the _same compiled project_ — the checker resolves it exactly like a
  token/var reference (`ARV240` if unresolved).
- **The compiled `@keyframes` name is `arvia-kf-<NAME>` — a fixed prefix, not
  a per-file hash.** (`checker.ts`: `env.keyframes[item.name] = \`arvia-kf-${item.name}\`\`.)
  Two different files that both declare `keyframes pulse` produce the exact
  same CSS `@keyframes arvia-kf-pulse` name and will collide/shadow each other
  if both ship in the same stylesheet — keep keyframe names project-unique for
  now, the same discipline a global `@keyframes` always required.
- **`keyframes` has no TypeScript/JavaScript projection at all** — it never
  appears in `dts/emit.ts` or `js/emit.ts`'s output loops. It can be imported
  and referenced from _another `.arv` file_ (compile-time value resolution),
  but there is no way to `import { pulse } from "./motion.arv"` into an
  application `.ts`/`.tsx` file — there is no binding to import.
- A raw `@keyframes` at-rule (the generic [at-rule](#at-rules) form) also
  parses and compiles wherever a declaration can go, verbatim, with its
  literal author-written name (no `arvia-kf-` prefix, no import story). There
  is currently no diagnostic steering you toward the `keyframes` keyword
  instead — both forms are simply both supported today.

## Global styles

```
global = "global" string "{" { style_item } "}" ;
```

```arv
global "*" {
  box-sizing: border-box
}

global "body" {
  margin: 0
  background: color.surface
}
```

- `global "selector" { … }` is the **only** form the parser accepts — it
  requires a string token immediately after the `global` keyword
  (`parseGlobal`'s `this.expect("string")`). A selector-nested legacy shape
  (`global { selector { } }`, no string) does **not** parse.
- One string selector per block; write more `global` blocks for more
  selectors. Rules are not scoped — the selector lands in the stylesheet
  exactly as written.
- `global` (and a `raw` block used outside a `style`/`component`, if any)
  produces no TS/JS binding. A file whose only top-level items are
  `global`/`atrule` compiles its `.d.ts`/`.js` to `export {};` — import it
  with `import {} from "./file.arv"` purely for the CSS side effect.

## Raw CSS

```
raw = "raw" "{" css_text "}" ;
```

```arv
style card {
  background: color.surface

  raw {
    @supports (backdrop-filter: blur(4px)) {
      backdrop-filter: blur(4px);
    }
  }
}
```

- `raw { … }` is a brace-delimited escape hatch for CSS text the structured
  grammar can't express. **It is verbatim, brace-balanced text — not a
  template literal.** There is no `${}` interpolation of any kind (the lexer's
  `rawBlockBody` only tracks nested `{`/`}` and quoted strings; a literal `$`
  is just a character). Any token/var/theme reference you want inside a `raw`
  block must already be a literal by the time you write it.
- `raw` is only valid inside a `style` body or a `component` body (`base`, a
  slot, a variant arm, `when`) — **it is not a top-level keyword** (`raw` is
  absent from `TOP_KEYWORDS`); there is no bare top-level `raw { }`. Inside a
  component it's scoped under that construct's class, exactly like a raw
  at-rule.

## At-rules

```
atrule      = "@" ident [ raw_prelude ] ( "{" atrule_body "}" | ";" ) ;
atrule_body = { decl | nested_rule | atrule | component | style } ;
nested_rule = raw_selector "{" atrule_body "}" ;
```

- Any at-rule (`@media`, `@supports`, `@container`, `@layer`, `@font-face`,
  statement forms like `@import "…";`, …) is valid wherever a declaration can
  go — top level, `global`, `style`, or anywhere in `component`. Token refs
  inside the prelude (`breakpoint.md`) inline to their literal value.
- At the **top level only**, an at-rule's body may directly contain a nested
  `component`/`style` declaration, and `ir/build.ts` specifically unwraps that
  shape to give the nested construct an extra `@`-prelude layer around its
  emitted CSS (e.g. `@layer utilities { style button { … } }` wraps `button`'s
  compiled rule in `@layer utilities { … }`). Nesting a `component`/`style`
  declaration inside an at-rule that is itself inside a `style`/`component`
  body is not a validated part of the surface — the parser does not reject
  it, but nothing in the IR builder currently gives it a defined meaning
  there.
- A handful of "descriptor" at-rules (`@font-face`, `@page`, `@property`, …)
  never get their declarations wrapped in a class even when authored inside a
  component, because their body isn't made of element styles — see
  `DESCRIPTOR_AT_RULES` in `generators/css/emit.ts`.

## Values

```
value    = value_or { "or" value_or } ;
value_or = value_prim ;
value_prim = ref | call | raw_css ;
ref      = ident { "." ident } ;                                    // token / var / theme / keyframes name
call     = ref "(" [ value { "," value } ] ")" ;                    // color.primary.darken(10%)
raw_css  = /* verbatim CSS text up to `;`, `}`, or newline */ ;
```

- A dotted `ref` resolves against (in order tried by `values.ts`'s
  `resolveValue`) local component `tokens`, an imported `theme … implements`
  instance (`Theme.slot`), an imported `var` (bare name, or `name.method(...)`),
  an imported `token` group (`group.name`), or an imported `keyframes` name.
  An unresolvable ref is `ARV240`.
- A single bare identifier starting with an uppercase letter (no further path
  segments) is also accepted as a one-segment `ref` when the following token
  ends the value — this is the path for referencing an imported `theme`
  instance or `keyframes` name directly, with no slot/dot.
- `a or b` provides a fallback: when `a` is a `var`, this becomes
  `var(--…, <b>)`; otherwise it just resolves to `a`.
- `+ - * /` between two dimensioned values fold at compile time when units
  match (or one side is unitless); otherwise they emit a `calc(...)`.
- Anything that isn't a recognized ref/call is passed through as literal CSS
  text (with any `ref`-shaped substrings inside it still substituted) —
  this is how ordinary CSS function calls like `translateX(2px)` or
  `rgba(0,0,0,.5)` come through unmodified.

## No legacy-compatibility mode (yet)

Earlier drafts of this grammar (and of the parallel website docs) assumed the
compiler recovers pre-v2 syntax — `recipe`, `use`, `slots { }`, `defaults { }`,
`compound { }`, `@mode { }` group overrides, a mega `theme { }` without
`implements` — behind a deprecation warning (`ARV300`–`ARV307`). **None of
that exists in `packages/compiler/src` today.** `TOP_KEYWORDS` and
`parseComponentItem`'s keyword switch are the complete, closed set of
constructs the parser accepts; anything outside them is a hard parse error,
not a recovered-with-a-warning legacy path. If a deprecation/fixit story for
migrating v1 files is wanted, it needs to be built — this file only documents
what parses today.

## Deliberate omissions

Not parse errors to work around — features the language leaves out on
purpose:

- **`!important`.** There is no dedicated syntax or checker support for it —
  it would have to be written as part of a raw/unstructured value and simply
  passed through as literal text.
- **Parametric mixins.** `composes` (on a `style` header or `base`) takes a
  bare name, never arguments — there is no way to write a reusable fragment
  that takes a value and interpolates it into several declarations. Model the
  varying part as a `variant`, a `var`, or a token instead.
- **String selectors outside `global`.** Arbitrary selector text (`raw_selector`)
  only appears in `global "…"`. Everywhere else — `style`, `component`, `raw`
  — selection is either a slot name, `&` plus a suffix, or a `context` ref
  (currently inert, see above); there is no way to write
  `".some-class:not(.other) > span"`-style selectors inside a component or
  style body.
- **Descendant styling from `style`.** A `style` only ever styles the element
  it's applied to (checked — `ARV250`); reaching into a child requires a
  `component` slot.
- **Runtime style objects / dynamic selectors.** Every construct except `var`
  resolves entirely at compile time — there's no equivalent of computing a
  class name or a selector string in JS and feeding it back in.
