import { describe, expect, it } from "vitest";
import { compile } from "../src/index.js";

describe("states v2", () => {
  it("emits hover states on the owning class", () => {
    const { css, diagnostics } = compile(
      `style X {
  color: black
  &:hover { color: red }
}`,
      { filename: "s.arv" },
    );
    expect(diagnostics.filter((d) => d.severity === "error")).toEqual([]);
    expect(css).toMatch(/\.X_\w+:hover/);
    expect(css).toContain("color: red");
  });

  it("emits Sass-style prefix nests before the owning class", () => {
    const { css, diagnostics } = compile(
      `style Chevron {
  opacity: 0.55
  [data-open=true] & {
    transform: rotate(180deg)
  }
  .toolbar &:hover {
    opacity: 1
  }
}`,
      { filename: "prefix.arv" },
    );
    expect(diagnostics.filter((d) => d.severity === "error")).toEqual([]);
    expect(css).toMatch(/\[data-open=true\] \.Chevron_\w+/);
    expect(css).toContain("transform: rotate(180deg)");
    expect(css).toMatch(/\.toolbar \.Chevron_\w+:hover/);
  });

  it("emits compound prefix nests without a descendant combinator", () => {
    const { css, diagnostics } = compile(
      `style X {
  [data-active=true]& { color: red }
}`,
      { filename: "compound.arv" },
    );
    expect(diagnostics.filter((d) => d.severity === "error")).toEqual([]);
    expect(css).toMatch(/\[data-active=true\]\.X_\w+/);
  });

  it("expands every & in a nest, including sibling forms", () => {
    const { css, diagnostics } = compile(
      `component Menu {
  base {
    group {
      display: flex
      & + & { margin-top: 8px }
    }
  }
}`,
      { filename: "sibling.arv" },
    );
    expect(diagnostics.filter((d) => d.severity === "error")).toEqual([]);
    expect(css).toMatch(/\.Menu_group_\w+ \+ \.Menu_group_\w+/);
  });

  it("group hover targets slots from component root", () => {
    const { css, diagnostics } = compile(
      `component Card {
  base {
    display: flex
    icon { opacity: 0.5 }
    &:hover {
      icon { opacity: 1 }
    }
  }
}`,
      { filename: "c.arv" },
    );
    expect(diagnostics.filter((d) => d.severity === "error")).toEqual([]);
    expect(css).toMatch(/:hover/);
  });
});
