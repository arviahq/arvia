import { DocArticle } from "../../components/docs/DocArticle";
import { DocH2 } from "../../components/docs/DocH2";
import { DocP } from "../../components/docs/DocP";
import { DocCallout } from "../../components/docs/DocCallout";
import { DocTable } from "../../components/docs/DocTable";
import type { DocPageMeta } from "../registry";

export const diagnosticsMeta: DocPageMeta = {
  slug: "diagnostics",
  title: <fbt desc="Docs page title — Diagnostics reference">{"Diagnostics reference"}</fbt>,
  description: (
    <fbt desc="Docs page description — Diagnostics reference.">
      {"Every ARV code the compiler can emit, what it means, and how to fix it."}
    </fbt>
  ),
  nav: { section: "tooling", order: 5 },
  searchText:
    "Arvia diagnostics carry a severity and, where possible, a did-you-mean hint with a structured fix your editor can apply in one action. Errors stop the compiler from emitting CSS/JS/types for that file; warnings compile normally. The same codes appear everywhere — build output, editor squiggles, and `arvia gen`. Syntax (ARV001–ARV010) ARV001 error Unexpected character the lexer cannot start a token with. ARV002 error Unterminated /* … */ block comment. ARV003 error Bad value: an unterminated string (in a value or a raw block), or no value found where one was expected. ARV004 error Malformed selector — missing `{` after it, or a `{` with no selector before it; covers both `global \"…\"` and a `&` nesting suffix. ARV010 error General parse error — unexpected token for the current construct; the parser recovers and keeps checking the rest of the file. Imports (ARV200–ARV201) ARV200 error Circular import — file A imports file B which imports A back, directly or through a chain. ARV201 error An import's module specifier does not resolve to a file. Contracts & themes (ARV210–ARV213) ARV210 error `theme … implements X` names a contract that doesn't exist. ARV211 error A theme entry's name is not a slot declared on its contract. ARV212 error A theme entry's value doesn't match its contract slot's declared type. ARV213 error A theme is missing an assignment for one of its contract's slots. Composition (ARV220) ARV220 error `composes` (on a `style` header or a component's `base`) names a style that doesn't exist or isn't imported. Naming (ARV125) ARV125 error A `component` or `style` named `tokens` in a file that also exports theme tokens — it would collide with the generated `tokens` export. Scales (ARV230) ARV230 error A linear token scale's (`value * [from..to]`) base isn't a dimension the scale can multiply. References (ARV240) ARV240 error An unresolved reference — a token, `var`, theme slot, or `keyframes` name that isn't declared or imported. Comes with a did-you-mean fix. Self-styling (ARV250) ARV250 error A `style` block used a descendant or combinator selector (` .child`, `> .child`) — a `style` only ever styles the element it's applied to; reach into children with a `component` slot instead. Variants & when (ARV260–ARV263) ARV260 error A variant's `: default` names an arm that isn't declared on that variant. ARV261 error `when` references a variant axis that doesn't exist on the component. ARV262 error `when` references a value that isn't an arm of the named variant. ARV263 error Two conditions in the same `when` assign contradictory values to the same variant axis. Runtime vars (ARV270) ARV270 error A compile-time color function (`.darken()`, `.lighten()`) applied to a runtime `var` value; the compiler can't fold it ahead of time — use relative color syntax instead (`oklch(from var(...) ...)`). CSS checks (ARV180–ARV181) ARV180 warning Unknown CSS property name — custom properties (`--x`) are exempt. Did-you-mean fix included. ARV181 warning Value doesn't match the property's expected syntax. Skipped for values containing `var()` or unresolved refs, and tolerates `!important`. The CSS checks are configurable when you call the compiler yourself: `css: \"names\"` keeps property-name checks but skips value syntax, `css: false` disables both. The Vite plugin runs them in full.",
};

export function DiagnosticsPage() {
  return (
    <DocArticle meta={diagnosticsMeta}>
      <DocP>
        <fbt desc="Docs content — diagnostics: opening">
          {
            "Arvia diagnostics carry a severity and, where possible, a did-you-mean hint with a structured fix your editor can apply in one action. Errors stop the compiler from emitting CSS/JS/types for that file; warnings compile normally. The same codes appear everywhere — build output, editor squiggles, and `arvia gen`."
          }
        </fbt>
      </DocP>
      <DocH2>
        <fbt desc="Docs content — heading: diag syntax">{"Syntax (ARV001–ARV010)"}</fbt>
      </DocH2>
      <DocTable
        headers={[
          "Code",
          <fbt desc="Docs table header — severity">{"Severity"}</fbt>,
          <fbt desc="Docs table header — diag meaning">{"Meaning"}</fbt>,
        ]}
        rows={[
          [
            "ARV001",
            <fbt desc="Docs table cell — severity error">{"error"}</fbt>,
            <fbt desc="Docs table cell — diag 001">
              {"Unexpected character — something the lexer cannot start a token with."}
            </fbt>,
          ],
          [
            "ARV002",
            <fbt desc="Docs table cell — severity error">{"error"}</fbt>,
            <fbt desc="Docs table cell — diag 002">{"Unterminated `/* … */` block comment."}</fbt>,
          ],
          [
            "ARV003",
            <fbt desc="Docs table cell — severity error">{"error"}</fbt>,
            <fbt desc="Docs table cell — diag 003">
              {
                "Bad value: an unterminated string — in a declaration value or a `raw { }` block — or no value found where one was expected."
              }
            </fbt>,
          ],
          [
            "ARV004",
            <fbt desc="Docs table cell — severity error">{"error"}</fbt>,
            <fbt desc="Docs table cell — diag 004">
              {
                'Malformed selector — missing `{` after it, or a `{` with no selector before it. Covers both `global "…"` and a `&` nesting suffix.'
              }
            </fbt>,
          ],
          [
            "ARV010",
            <fbt desc="Docs table cell — severity error">{"error"}</fbt>,
            <fbt desc="Docs table cell — diag 010">
              {
                "General parse error — unexpected token for the current construct. The message names exactly what was expected; the parser recovers and keeps checking the rest of the file."
              }
            </fbt>,
          ],
        ]}
      />
      <DocH2>
        <fbt desc="Docs content — heading: diag imports">{"Imports (ARV200–ARV201)"}</fbt>
      </DocH2>
      <DocTable
        headers={[
          "Code",
          <fbt desc="Docs table header — severity">{"Severity"}</fbt>,
          <fbt desc="Docs table header — diag meaning">{"Meaning"}</fbt>,
        ]}
        rows={[
          [
            "ARV200",
            <fbt desc="Docs table cell — severity error">{"error"}</fbt>,
            <fbt desc="Docs table cell — diag 200">
              {
                "Circular import — file A imports file B which imports A back, directly or through a longer chain."
              }
            </fbt>,
          ],
          [
            "ARV201",
            <fbt desc="Docs table cell — severity error">{"error"}</fbt>,
            <fbt desc="Docs table cell — diag 201">
              {"An import's module specifier doesn't resolve to a file."}
            </fbt>,
          ],
        ]}
      />
      <DocH2>
        <fbt desc="Docs content — heading: diag contracts">
          {"Contracts & themes (ARV210–ARV213)"}
        </fbt>
      </DocH2>
      <DocTable
        headers={[
          "Code",
          <fbt desc="Docs table header — severity">{"Severity"}</fbt>,
          <fbt desc="Docs table header — diag meaning">{"Meaning"}</fbt>,
        ]}
        rows={[
          [
            "ARV210",
            <fbt desc="Docs table cell — severity error">{"error"}</fbt>,
            <fbt desc="Docs table cell — diag 210">
              {"`theme … implements X` names a contract that doesn't exist."}
            </fbt>,
          ],
          [
            "ARV211",
            <fbt desc="Docs table cell — severity error">{"error"}</fbt>,
            <fbt desc="Docs table cell — diag 211">
              {"A theme entry's name is not a slot declared on its contract."}
            </fbt>,
          ],
          [
            "ARV212",
            <fbt desc="Docs table cell — severity error">{"error"}</fbt>,
            <fbt desc="Docs table cell — diag 212">
              {"A theme entry's value doesn't match its contract slot's declared type."}
            </fbt>,
          ],
          [
            "ARV213",
            <fbt desc="Docs table cell — severity error">{"error"}</fbt>,
            <fbt desc="Docs table cell — diag 213">
              {"A theme is missing an assignment for one of its contract's slots."}
            </fbt>,
          ],
        ]}
      />
      <DocH2>
        <fbt desc="Docs content — heading: diag composition">{"Composition (ARV220)"}</fbt>
      </DocH2>
      <DocTable
        headers={[
          "Code",
          <fbt desc="Docs table header — severity">{"Severity"}</fbt>,
          <fbt desc="Docs table header — diag meaning">{"Meaning"}</fbt>,
        ]}
        rows={[
          [
            "ARV220",
            <fbt desc="Docs table cell — severity error">{"error"}</fbt>,
            <fbt desc="Docs table cell — diag 220">
              {
                "`composes` — on a `style` header or a component's `base` — names a style that doesn't exist or isn't imported."
              }
            </fbt>,
          ],
        ]}
      />
      <DocH2>
        <fbt desc="Docs content — heading: diag naming">{"Naming (ARV125)"}</fbt>
      </DocH2>
      <DocTable
        headers={[
          "Code",
          <fbt desc="Docs table header — severity">{"Severity"}</fbt>,
          <fbt desc="Docs table header — diag meaning">{"Meaning"}</fbt>,
        ]}
        rows={[
          [
            "ARV125",
            <fbt desc="Docs table cell — severity error">{"error"}</fbt>,
            <fbt desc="Docs table cell — diag 125">
              {
                "A `component` or `style` named `tokens` in a file that also exports theme tokens — it would collide with the generated `tokens` export."
              }
            </fbt>,
          ],
        ]}
      />
      <DocH2>
        <fbt desc="Docs content — heading: diag scales">{"Scales (ARV230)"}</fbt>
      </DocH2>
      <DocTable
        headers={[
          "Code",
          <fbt desc="Docs table header — severity">{"Severity"}</fbt>,
          <fbt desc="Docs table header — diag meaning">{"Meaning"}</fbt>,
        ]}
        rows={[
          [
            "ARV230",
            <fbt desc="Docs table cell — severity error">{"error"}</fbt>,
            <fbt desc="Docs table cell — diag 230">
              {
                "A linear token scale's (`value * [from..to]`) base isn't a dimension the scale can multiply."
              }
            </fbt>,
          ],
        ]}
      />
      <DocH2>
        <fbt desc="Docs content — heading: diag references">{"References (ARV240)"}</fbt>
      </DocH2>
      <DocTable
        headers={[
          "Code",
          <fbt desc="Docs table header — severity">{"Severity"}</fbt>,
          <fbt desc="Docs table header — diag meaning">{"Meaning"}</fbt>,
        ]}
        rows={[
          [
            "ARV240",
            <fbt desc="Docs table cell — severity error">{"error"}</fbt>,
            <fbt desc="Docs table cell — diag 240">
              {
                "An unresolved reference — a token, `var`, theme slot, or `keyframes` name that isn't declared or imported. Comes with a did-you-mean fix."
              }
            </fbt>,
          ],
        ]}
      />
      <DocH2>
        <fbt desc="Docs content — heading: diag self-styling">{"Self-styling (ARV250)"}</fbt>
      </DocH2>
      <DocTable
        headers={[
          "Code",
          <fbt desc="Docs table header — severity">{"Severity"}</fbt>,
          <fbt desc="Docs table header — diag meaning">{"Meaning"}</fbt>,
        ]}
        rows={[
          [
            "ARV250",
            <fbt desc="Docs table cell — severity error">{"error"}</fbt>,
            <fbt desc="Docs table cell — diag 250">
              {
                "A `style` block used a descendant or combinator selector (`& .child`, `& > .child`) — a `style` only ever styles the element it's applied to. Reach into children with a `component` slot instead."
              }
            </fbt>,
          ],
        ]}
      />
      <DocH2>
        <fbt desc="Docs content — heading: diag variants">{"Variants & when (ARV260–ARV263)"}</fbt>
      </DocH2>
      <DocTable
        headers={[
          "Code",
          <fbt desc="Docs table header — severity">{"Severity"}</fbt>,
          <fbt desc="Docs table header — diag meaning">{"Meaning"}</fbt>,
        ]}
        rows={[
          [
            "ARV260",
            <fbt desc="Docs table cell — severity error">{"error"}</fbt>,
            <fbt desc="Docs table cell — diag 260">
              {"A variant's `: default` names an arm that isn't declared on that variant."}
            </fbt>,
          ],
          [
            "ARV261",
            <fbt desc="Docs table cell — severity error">{"error"}</fbt>,
            <fbt desc="Docs table cell — diag 261">
              {"`when` references a variant axis that doesn't exist on the component."}
            </fbt>,
          ],
          [
            "ARV262",
            <fbt desc="Docs table cell — severity error">{"error"}</fbt>,
            <fbt desc="Docs table cell — diag 262">
              {"`when` references a value that isn't an arm of the named variant."}
            </fbt>,
          ],
          [
            "ARV263",
            <fbt desc="Docs table cell — severity error">{"error"}</fbt>,
            <fbt desc="Docs table cell — diag 263">
              {
                "Two conditions in the same `when` assign contradictory values to the same variant axis."
              }
            </fbt>,
          ],
        ]}
      />
      <DocH2>
        <fbt desc="Docs content — heading: diag runtime vars">{"Runtime vars (ARV270)"}</fbt>
      </DocH2>
      <DocTable
        headers={[
          "Code",
          <fbt desc="Docs table header — severity">{"Severity"}</fbt>,
          <fbt desc="Docs table header — diag meaning">{"Meaning"}</fbt>,
        ]}
        rows={[
          [
            "ARV270",
            <fbt desc="Docs table cell — severity error">{"error"}</fbt>,
            <fbt desc="Docs table cell — diag 270">
              {
                "A compile-time color function (`.darken()`, `.lighten()`) applied to a runtime `var` value — the compiler can't fold it ahead of time. Use relative color syntax instead: `oklch(from var(...) ...)`."
              }
            </fbt>,
          ],
        ]}
      />
      <DocH2>
        <fbt desc="Docs content — heading: diag css">{"CSS checks (ARV180–ARV181)"}</fbt>
      </DocH2>
      <DocTable
        headers={[
          "Code",
          <fbt desc="Docs table header — severity">{"Severity"}</fbt>,
          <fbt desc="Docs table header — diag meaning">{"Meaning"}</fbt>,
        ]}
        rows={[
          [
            "ARV180",
            <fbt desc="Docs table cell — severity warning">{"warning"}</fbt>,
            <fbt desc="Docs table cell — diag 180">
              {
                "Unknown CSS property name (`colr:`) — custom properties (`--x`) are exempt. Did-you-mean fix included."
              }
            </fbt>,
          ],
          [
            "ARV181",
            <fbt desc="Docs table cell — severity warning">{"warning"}</fbt>,
            <fbt desc="Docs table cell — diag 181">
              {
                "Value doesn't match the property's expected syntax (`display: 12px`). Skipped for values containing `var()` and unresolved refs, and tolerates `!important`."
              }
            </fbt>,
          ],
        ]}
      />
      <DocCallout tone="tip">
        <fbt desc="Docs note — diagnostics: css option">
          {
            'The CSS checks are configurable when you call the compiler yourself: `css: "names"` keeps property-name checks but skips value syntax, `css: false` disables both. The Vite plugin runs them in full.'
          }
        </fbt>
      </DocCallout>
    </DocArticle>
  );
}
