import { describe, expect, it } from "vitest";
import { compile, compileDts, compileWithImports } from "../src/index.js";

async function load(js: string, name: string): Promise<unknown> {
  const url = `data:text/javascript;base64,${Buffer.from(js).toString("base64")}`;
  const mod = (await import(url)) as Record<string, unknown>;
  if (!(name in mod)) throw new Error(`generated module has no export '${name}'`);
  return mod[name];
}

const MODED = `token color {
  modes: light | dark
  accent = #635bff doc "Primary accent"
  surface = #ffffff @dark = #16161a
}
token space {
  1 = 4px
  2 = 8px
}`;

const SINGLE = `token color {
  accent = #635bff
}
token font {
  2xl = 32px
}`;

describe("theme tokens export", () => {
  it("moded groups export var() refs; non-moded groups stay literals", async () => {
    const { js, diagnostics } = compile(MODED, { filename: "theme.arv" });
    expect(diagnostics.filter((d) => d.severity === "error")).toEqual([]);
    const tokens = (await load(js!, "tokens")) as Record<string, Record<string, string>>;
    expect(tokens.color!.accent).toBe("var(--arvia-color-accent)");
    expect(tokens.color!.surface).toBe("var(--arvia-color-surface)");
    expect(tokens.space!["1"]).toBe("4px");
    expect(tokens.space!["2"]).toBe("8px");
  });

  it("exports per-group named bindings for tree-shaking", () => {
    const { js } = compile(MODED, { filename: "theme.arv" });
    expect(js).toContain("export const color = ");
    expect(js).toContain("export const space = ");
    expect(js).toMatch(
      /export const tokens = \/\*#__PURE__\*\/Object\.freeze\(\{ color, space \}\)/,
    );
  });

  it("single-mode themes export resolved literal values", async () => {
    const { js } = compile(SINGLE, { filename: "theme.arv" });
    const tokens = (await load(js!, "tokens")) as Record<string, Record<string, string>>;
    expect(tokens.color!.accent).toBe("#635bff");
    expect(tokens.font!["2xl"]).toBe("32px");
  });

  it("moded themes type tokens as var() literals with docs and group unions", () => {
    const { dts } = compile(MODED, { filename: "theme.arv" });
    expect(dts).toContain('readonly accent: "var(--arvia-color-accent)";');
    expect(dts).toContain("/** Primary accent */");
    expect(dts).toContain('export type ColorToken = keyof (typeof tokens)["color"];');
    // Non-moded `space` group projects as string literals in the type surface.
    expect(dts).toMatch(/readonly "1": string;/);
  });

  it("single-mode themes type token values as string", () => {
    const { dts } = compile(SINGLE, { filename: "theme.arv" });
    expect(dts).toContain("readonly accent: string;");
    expect(dts).toContain('readonly "2xl": string;');
  });

  it("compileDts on a theme file matches full compilation", () => {
    for (const source of [MODED, SINGLE]) {
      const full = compile(source, { filename: "theme.arv" });
      const fast = compileDts(source, { filename: "theme.arv" });
      expect(fast.dts).toBe(full.dts);
    }
  });

  it("files without theme tokens keep the empty module shape", () => {
    const { js, dts } = compile(`global "body" { margin: 0 }`, { filename: "g.arv" });
    expect(js).toContain("export {};");
    expect(dts).toContain("export {};");
  });

  it("component files that import theme tokens do not re-export them", () => {
    const files: Record<string, string> = {
      "/proj/theme.arv": MODED,
      "/proj/button.arv": `import { color } from "./theme.arv"
component Button { base { color: color.accent } }`,
    };
    const { js, dts, diagnostics } = compileWithImports(files["/proj/button.arv"]!, {
      filename: "/proj/button.arv",
      readFile: (p) => files[p] ?? null,
    });
    expect(diagnostics.filter((d) => d.severity === "error")).toEqual([]);
    expect(js).not.toContain("export const tokens");
    expect(js).not.toContain("export const color");
    expect(dts).not.toContain("export declare const tokens");
  });

  it("breakpoint and container-size are ordinary token groups", () => {
    const { js } = compile(
      `token breakpoint { md = 768px }
token container-size { sm = 480px }`,
      { filename: "theme.arv" },
    );
    expect(js).toContain("export const tokens");
    expect(js).toContain('"breakpoint"');
    expect(js).toContain('"container-size"');
  });

  it("ARV125: component or style named 'tokens' conflicts with the export", () => {
    const componentClash = compile(`token color { a = red }\ncomponent tokens {}`, {
      filename: "theme.arv",
    });
    expect(componentClash.diagnostics.map((d) => d.code)).toContain("ARV125");

    const styleClash = compile(`token color { a = red }\nstyle tokens { color: red }`, {
      filename: "theme.arv",
    });
    expect(styleClash.diagnostics.map((d) => d.code)).toContain("ARV125");

    const noTheme = compile(`component tokens {}`, { filename: "x.arv" });
    expect(noTheme.diagnostics.map((d) => d.code)).not.toContain("ARV125");
  });
});
