import { describe, expect, it } from "vitest";
import { compile, compileWithImports } from "../src/index.js";

describe("checker v2", () => {
  it("ARV240: unknown token ref", () => {
    const { diagnostics } = compile(
      `token color { primary = #fff }
style X { color: color.primry }`,
      { filename: "t.arv" },
    );
    expect(diagnostics.some((d) => d.code === "ARV240")).toBe(true);
  });

  it("ARV210: unknown contract", () => {
    const { diagnostics } = compile(`theme light implements Missing { text = #111 }`, {
      filename: "t.arv",
    });
    expect(diagnostics.some((d) => d.code === "ARV210")).toBe(true);
  });

  it("ARV213: missing contract slot", () => {
    const { diagnostics } = compile(
      `contract Mode { text = <color>; background = <color> }
theme light implements Mode { text = #111 }`,
      { filename: "t.arv" },
    );
    expect(diagnostics.some((d) => d.code === "ARV213")).toBe(true);
  });

  it("ARV220: unknown compose target", () => {
    const { diagnostics } = compile(`style X composes Missing { color: red }`, {
      filename: "t.arv",
    });
    expect(diagnostics.some((d) => d.code === "ARV220")).toBe(true);
  });

  it("ARV250: descendant selectors rejected in style", () => {
    const { diagnostics } = compile(
      `style X {
  & .child { color: red }
}`,
      { filename: "t.arv" },
    );
    expect(diagnostics.some((d) => d.code === "ARV250")).toBe(true);
  });

  it("ARV280: unknown context reference", () => {
    const { diagnostics, css } = compile(
      `style title {
  \${missing}:hover & { color: blue }
}`,
      { filename: "t.arv" },
    );
    const d = diagnostics.find((x) => x.code === "ARV280");
    expect(d).toBeDefined();
    expect(d?.severity).toBe("error");
    expect(d?.message).toMatch(/unknown context reference/);
    expect(css).toBeNull();
  });

  it("ARV281: rejects selector injection in context middle", () => {
    const { diagnostics, css } = compile(
      `style card { padding: 8px }
style evil {
  \${card}, body & { color: red }
}`,
      { filename: "t.arv" },
    );
    const d = diagnostics.find((x) => x.code === "ARV281");
    expect(d).toBeDefined();
    expect(d?.severity).toBe("error");
    expect(css).toBeNull();
  });

  it("ARV282: context bodies may only contain declarations", () => {
    const { diagnostics, css } = compile(
      `style card { padding: 8px }
style title {
  \${card}:hover & {
    color: blue
    &:focus { color: green }
  }
}`,
      { filename: "t.arv" },
    );
    const d = diagnostics.find((x) => x.code === "ARV282");
    expect(d).toBeDefined();
    expect(d?.severity).toBe("error");
    expect(css).toBeNull();
  });

  it("ARV280: unimported names are out of scope even if present in env", () => {
    const card = compile(`style card { padding: 8px }`, { filename: "/proj/card.arv" });
    expect(card.diagnostics.filter((d) => d.severity === "error")).toHaveLength(0);
    const { diagnostics, css } = compile(
      `style title {
  \${card}:hover & { color: blue }
}`,
      { filename: "/proj/title.arv", env: card.env },
    );
    const d = diagnostics.find((x) => x.code === "ARV280");
    expect(d).toBeDefined();
    expect(d?.severity).toBe("error");
    expect(css).toBeNull();
  });

  it("context refs resolve imported styles via compileWithImports", () => {
    const files: Record<string, string> = {
      "/proj/card.arv": `style card { padding: 8px }`,
      "/proj/title.arv": `import { card } from "./card.arv"
style title {
  \${card}:hover & { color: blue }
}`,
    };
    const { diagnostics, css } = compileWithImports(files["/proj/title.arv"]!, {
      filename: "/proj/title.arv",
      readFile: (p) => files[p] ?? null,
    });
    expect(diagnostics.filter((d) => d.severity === "error")).toHaveLength(0);
    expect(css).toMatch(/\.card_\w+:hover \.title_\w+/);
  });

  it("context refs honor import aliases", () => {
    const files: Record<string, string> = {
      "/proj/card.arv": `style card { padding: 8px }`,
      "/proj/title.arv": `import { card as Panel } from "./card.arv"
style title {
  \${Panel}:hover & { color: blue }
}`,
    };
    const { diagnostics, css } = compileWithImports(files["/proj/title.arv"]!, {
      filename: "/proj/title.arv",
      readFile: (p) => files[p] ?? null,
    });
    expect(diagnostics.filter((d) => d.severity === "error")).toHaveLength(0);
    expect(css).toMatch(/\.card_\w+:hover \.title_\w+/);
  });

  it("context refs emit ancestor selectors in style bodies", () => {
    const { diagnostics, css } = compile(
      `style card { padding: 8px }
style title {
  color: red
  \${card}:hover & { color: blue }
}`,
      { filename: "t.arv" },
    );
    expect(diagnostics.filter((d) => d.severity === "error")).toHaveLength(0);
    expect(css).toMatch(/\.card_\w+:hover \.title_\w+/);
    expect(css).toMatch(/color:\s*blue/);
  });

  it("context refs compound without space before &", () => {
    const { diagnostics, css } = compile(
      `style card { padding: 8px }
style title {
  \${card}.active& { color: blue }
}`,
      { filename: "t.arv" },
    );
    expect(diagnostics.filter((d) => d.severity === "error")).toHaveLength(0);
    expect(css).toMatch(/\.card_\w+\.active\.title_\w+/);
  });

  it("context refs resolve component root and slots", () => {
    const { diagnostics, css } = compile(
      `component Card {
  base {
    padding: 8px
    icon { flex-shrink: 0 }
  }
}
style badge {
  \${Card}:hover & { opacity: 0.5 }
  \${Card.icon}:focus & { outline: 1px solid red }
}`,
      { filename: "t.arv" },
    );
    expect(diagnostics.filter((d) => d.severity === "error")).toHaveLength(0);
    expect(css).toMatch(/\.Card_root_\w+:hover \.badge_\w+/);
    expect(css).toMatch(/\.Card_icon_\w+:focus \.badge_\w+/);
  });

  it("context refs work inside component bodies", () => {
    const { diagnostics, css } = compile(
      `style card { display: flex }
component Box {
  base {
    color: black
    \${card}:hover & { color: blue }
  }
}`,
      { filename: "t.arv" },
    );
    expect(diagnostics.filter((d) => d.severity === "error")).toHaveLength(0);
    expect(css).toMatch(/\.card_\w+:hover \.Box_root_\w+/);
  });

  it("context refs with bare space middle emit descendant selectors", () => {
    const { diagnostics, css } = compile(
      `style card { padding: 8px }
style title {
  \${card} & { color: blue }
}`,
      { filename: "t.arv" },
    );
    expect(diagnostics.filter((d) => d.severity === "error")).toHaveLength(0);
    expect(css).toMatch(/\.card_\w+ \.title_\w+/);
  });

  it("same-named styles in different files do not collide in the registry", () => {
    const a = compile(`style panel { color: red }`, { filename: "/proj/a.arv" });
    const b = compile(`style panel { color: blue }`, {
      filename: "/proj/b.arv",
      env: a.env,
    });
    expect(b.diagnostics.filter((d) => d.severity === "error")).toHaveLength(0);
    expect(a.env.styleClassesByFile["/proj/a.arv"]?.panel).toBeTruthy();
    expect(b.env.styleClassesByFile["/proj/b.arv"]?.panel).toBeTruthy();
    expect(a.env.styleClassesByFile["/proj/a.arv"]!.panel).not.toBe(
      b.env.styleClassesByFile["/proj/b.arv"]!.panel,
    );

    const files: Record<string, string> = {
      "/proj/a.arv": `style panel { color: red }`,
      "/proj/b.arv": `style panel { color: blue }`,
      "/proj/use.arv": `import { panel as PanelA } from "./a.arv"
import { panel as PanelB } from "./b.arv"
style x {
  \${PanelA} & { outline: 1px solid red }
  \${PanelB} & { outline: 1px solid blue }
}`,
    };
    const { diagnostics, css } = compileWithImports(files["/proj/use.arv"]!, {
      filename: "/proj/use.arv",
      readFile: (p) => files[p] ?? null,
    });
    expect(diagnostics.filter((d) => d.severity === "error")).toHaveLength(0);
    expect(css).toMatch(/\.panel_\w+ \.x_\w+/);
    const red = css!.match(/\.panel_(\w+) \.x_\w+ \{[^}]*outline:\s*1px solid red/)?.[1];
    const blue = css!.match(/\.panel_(\w+) \.x_\w+ \{[^}]*outline:\s*1px solid blue/)?.[1];
    expect(red).toBeTruthy();
    expect(blue).toBeTruthy();
    expect(red).not.toBe(blue);
  });

  it("ARV263: contradictory when", () => {
    const { diagnostics } = compile(
      `component Tag {
  variant size: sm { sm {} md {} }
  when size == sm && size == md { color: red }
}`,
      { filename: "t.arv" },
    );
    expect(diagnostics.some((d) => d.code === "ARV263")).toBe(true);
  });

  it("ARV125: tokens name clash", () => {
    const { diagnostics } = compile(
      `token color { a = red }
component tokens {}`,
      { filename: "t.arv" },
    );
    expect(diagnostics.some((d) => d.code === "ARV125")).toBe(true);
  });

  it("ARV181: skips values that project to var() (moded tokens)", () => {
    const { diagnostics } = compile(
      `token color {
  modes: light | dark
  accent = #635bff @dark = #8b85ff
}
style X { color: color.accent }`,
      { filename: "t.arv", css: "syntax" },
    );
    expect(diagnostics.filter((d) => d.code === "ARV181")).toEqual([]);
  });

  it("merges env from prior compile only for imported names", () => {
    const files: Record<string, string> = {
      "/proj/theme.arv": `token color { primary = #635bff }`,
      "/proj/x.arv": `import { color } from "./theme.arv"
style X { color: color.primary }`,
      "/proj/y.arv": `style Y { color: color.primary }`,
    };
    const ok = compileWithImports(files["/proj/x.arv"]!, {
      filename: "/proj/x.arv",
      readFile: (p) => files[p] ?? null,
    });
    expect(ok.diagnostics.filter((d) => d.severity === "error")).toEqual([]);
    expect(ok.css).toContain("#635bff");

    const missing = compileWithImports(files["/proj/y.arv"]!, {
      filename: "/proj/y.arv",
      readFile: (p) => files[p] ?? null,
    });
    expect(missing.diagnostics.some((d) => d.code === "ARV240")).toBe(true);
  });

  it("does not resolve ambient env without an import", () => {
    const theme = compile(`token color { primary = #635bff }`, { filename: "theme.arv" });
    const { diagnostics } = compile(`style X { color: color.primary }`, {
      filename: "x.arv",
      env: theme.env,
    });
    expect(diagnostics.some((d) => d.code === "ARV240")).toBe(true);
  });
});
