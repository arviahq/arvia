import type { Span, ValueExpr } from "@arviahq/compiler";

/** A `group.name` token reference found inside a value expression. */
export interface RefHit {
  path: string[];
  span: Span;
}

/** `group.name` token refs embedded in a multi-word raw value's text, e.g.
 *  `padding: space.1 space.3` — the parser only tracks the whole value as one
 *  `raw` node, so refs inside it are recovered positionally by regex (mirrors
 *  the substitution the compiler itself does in `resolveValue`). */
const RAW_REF_RE = /\b([A-Za-z_][\w-]*)\.([\w-]+)\b/g;

/**
 * Computes the span of a substring found at `index` within `text`, whose own
 * start is `base` — `LineIndex.spanToRange` trusts `span.line`/`span.col`
 * verbatim for the start position, so regex-recovered spans need real
 * line/col info, not placeholders.
 */
export function withinSpan(base: Span, text: string, index: number, length: number): Span {
  const before = text.slice(0, index);
  const lastNewline = before.lastIndexOf("\n");
  const newlines = before.length - before.replaceAll("\n", "").length;
  const line = base.line + newlines;
  const col = lastNewline === -1 ? base.col + index : index - lastNewline;
  const start = base.start + index;
  return { start, end: start + length, line, col };
}

function refsInRaw(text: string, base: Span): RefHit[] {
  const hits: RefHit[] = [];
  RAW_REF_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = RAW_REF_RE.exec(text))) {
    hits.push({ path: [m[1]!, m[2]!], span: withinSpan(base, text, m.index, m[0].length) });
  }
  return hits;
}

/** Every `group.name` ref reachable from a value expression (raw text scan +
 *  proper `ref` nodes), in source order. */
export function refsInValue(value: ValueExpr): RefHit[] {
  switch (value.kind) {
    case "raw":
      return refsInRaw(value.text, value.span);
    case "ref":
      return value.path.length >= 2 ? [{ path: value.path, span: value.span }] : [];
    case "or":
      return [...refsInValue(value.left), ...refsInValue(value.right)];
    case "binary":
      return [...refsInValue(value.left), ...refsInValue(value.right)];
    case "call":
      return [
        ...(value.callee ? refsInValue(value.callee) : []),
        ...value.args.flatMap(refsInValue),
      ];
  }
}

/** The innermost ref whose span contains `offset`, if any. */
export function refAtOffset(value: ValueExpr, offset: number): RefHit | null {
  for (const hit of refsInValue(value)) {
    if (offset >= hit.span.start && offset <= hit.span.end) return hit;
  }
  return null;
}

/** Renders a value expression back to source-ish text for hover/detail
 *  strings — not a real unparser, just enough to show token entries. */
export function stringifyValueExpr(value: ValueExpr): string {
  switch (value.kind) {
    case "raw":
      return value.text;
    case "ref":
      return value.path.join(".");
    case "or":
      return `${stringifyValueExpr(value.left)} or ${stringifyValueExpr(value.right)}`;
    case "binary":
      return `${stringifyValueExpr(value.left)} ${value.op} ${stringifyValueExpr(value.right)}`;
    case "call":
      return `${value.name}(${value.args.map(stringifyValueExpr).join(", ")})`;
  }
}
