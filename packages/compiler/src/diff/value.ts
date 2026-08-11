import type { ValueExpr } from "../ast/nodes.js";

/** Stable source-like rendering of a value (token refs keep their path). */
export function formatValueExpr(value: ValueExpr): string {
  switch (value.kind) {
    case "raw":
      return value.text.trim();
    case "ref":
      return value.path.join(".");
    case "or":
      return `${formatValueExpr(value.left)} or ${formatValueExpr(value.right)}`;
    case "binary":
      return `${formatValueExpr(value.left)} ${value.op} ${formatValueExpr(value.right)}`;
    case "call": {
      const args = value.args.map(formatValueExpr).join(", ");
      if (value.callee) return `${formatValueExpr(value.callee)}.${value.name}(${args})`;
      return `${value.name}(${args})`;
    }
  }
}
