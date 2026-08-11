import { describe, expect, it } from "vitest";
import { parse } from "../src/parser/parser.js";
import type { ComponentDecl, TokenDecl } from "../src/ast/nodes.js";

const KITCHEN_SINK = `
token color {
  primary = #635bff
  danger = #e5484d
}
token space = 4px * [0..4]

contract Mode {
  text = <color>
}
theme light implements Mode {
  text = #111
}

import { FocusRing } from "./focus.arv"

global "html, body" {
  margin: 0
}

style Surface {
  border: 1px solid #e5e5e5
  &:hover {
    border-color: #d0d0d0
  }
}

component Button {
  base composes Surface {
    display: inline-flex
    padding: space.4
    icon {
      flex-shrink: 0
    }
    &:focus-visible {
      outline: 2px solid color.primary
    }
  }

  slot icon { }

  variant size: sm {
    sm { padding: space.1 }
    md { padding: space.2 }
  }

  when size == sm {
    icon { opacity: 0.8 }
  }
}

keyframes pulse {
  from { opacity: 1 }
  to { opacity: 0.4 }
}

var progress = <percentage> default 0%
`;

describe("parser v2", () => {
  it("parses kitchen sink", () => {
    const { ast, diagnostics } = parse(KITCHEN_SINK, "kitchen.arv");
    expect(diagnostics.filter((d) => d.severity === "error")).toEqual([]);
    const kinds = ast.items.map((i) => i.kind);
    expect(kinds).toContain("token");
    expect(kinds).toContain("contract");
    expect(kinds).toContain("theme");
    expect(kinds).toContain("import");
    expect(kinds).toContain("global");
    expect(kinds).toContain("style");
    expect(kinds).toContain("component");
    expect(kinds).toContain("keyframes");
    expect(kinds).toContain("var");
  });

  it("parses token scale", () => {
    const { ast, diagnostics } = parse(`token space = 4px * [0..12]`, "t.arv");
    expect(diagnostics).toEqual([]);
    const tok = ast.items.find((i): i is TokenDecl => i.kind === "token")!;
    expect(tok.scale?.kind).toBe("linear");
  });

  it("parses component variant default and when", () => {
    const { ast, diagnostics } = parse(
      `
component Tag {
  base { display: inline-flex }
  variant tone {
    info { color: blue }
    danger { color: red }
  }
  variant size: sm {
    sm { font-size: 12px }
    md { font-size: 14px }
  }
  when tone == danger && size == sm {
    font-weight: 600
  }
}
`,
      "tag.arv",
    );
    expect(diagnostics.filter((d) => d.severity === "error")).toEqual([]);
    const c = ast.items.find((i): i is ComponentDecl => i.kind === "component")!;
    const variants = c.items.filter((i) => i.kind === "variant");
    expect(variants).toHaveLength(2);
    expect(variants.find((v) => v.kind === "variant" && v.name === "size")!).toMatchObject({
      defaultArm: "sm",
    });
    expect(c.items.some((i) => i.kind === "when")).toBe(true);
  });

  it("parses style composes", () => {
    const { ast, diagnostics } = parse(
      `
style FocusRing { outline: none }
style Panel composes FocusRing { padding: 8px }
`,
      "s.arv",
    );
    expect(diagnostics).toEqual([]);
    const panel = ast.items.find((i) => i.kind === "style" && i.name === "Panel");
    expect(panel).toMatchObject({ kind: "style", composes: ["FocusRing"] });
  });

  it("parses global string selector", () => {
    const { ast, diagnostics } = parse(`global "body" { margin: 0 }`, "g.arv");
    expect(diagnostics).toEqual([]);
    expect(ast.items[0]).toMatchObject({ kind: "global", selector: "body" });
  });
});
