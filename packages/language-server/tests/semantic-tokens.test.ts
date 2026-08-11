import { describe, expect, it } from "vitest";
import { getSemanticTokens, semanticTokensLegend } from "../src/semantic-tokens.js";
import { analysisOf } from "./helpers.js";

interface Decoded {
  text: string;
  type: string;
  mods: string[];
}

/** Unpacks the LSP quintuple array back into readable tokens. */
function decode(source: string, data: number[]): Decoded[] {
  const lines = source.split("\n");
  const out: Decoded[] = [];
  let line = 0;
  let char = 0;
  for (let i = 0; i < data.length; i += 5) {
    line += data[i]!;
    char = data[i] === 0 ? char + data[i + 1]! : data[i + 1]!;
    const length = data[i + 2]!;
    const mods: string[] = [];
    for (let bit = 0; bit < semanticTokensLegend.tokenModifiers.length; bit++) {
      if (data[i + 4]! & (1 << bit)) mods.push(semanticTokensLegend.tokenModifiers[bit]!);
    }
    out.push({
      text: lines[line]!.slice(char, char + length),
      type: semanticTokensLegend.tokenTypes[data[i + 3]!]!,
      mods,
    });
  }
  return out;
}

const SOURCE = `token color {
  primary = #635bff
}

style Surface { background: white }

keyframes spin { from { opacity: 0 } }

component Button {
  slot icon {}
  base composes Surface {
    color: color.primary
    animation: spin 1s
    icon { display: flex }
    &:hover { icon { opacity: 1 } }
  }
  variant tone: primary {
    primary { color: red }
  }
}`;

describe("semantic tokens", () => {
  const analysis = analysisOf(SOURCE);
  const tokens = decode(SOURCE, getSemanticTokens(analysis).data);
  const find = (text: string, type: string) =>
    tokens.filter((t) => t.text === text && t.type === type);

  it("classifies declarations with the declaration modifier", () => {
    expect(find("Button", "class")[0]!.mods).toContain("declaration");
    expect(find("Surface", "variable")[0]!.mods).toEqual(["declaration", "readonly"]);
    expect(find("color", "namespace")).toHaveLength(1); // token group
    expect(find("primary", "variable")[0]!.mods).toEqual(["declaration", "readonly"]);
  });

  it("distinguishes slots, variants and values contextually", () => {
    // `icon`: slot declaration + slot block + cross-slot state target.
    const icons = find("icon", "property");
    expect(icons.length).toBe(3);
    expect(icons[0]!.mods).toContain("declaration");

    expect(find("tone", "enum").length).toBe(1); // declaration
    // `primary` as variant arm: declaration only — distinct from the token
    // entry/ref classified as variable.
    expect(find("primary", "enumMember").length).toBe(1);
  });

  it("classifies refs by target kind", () => {
    expect(find("color.primary", "variable")[0]!.mods).toEqual(["readonly"]);
    expect(find("Surface", "function")).toHaveLength(1); // composes use site
  });

  it("emits position-sorted delta-encoded data", () => {
    const data = getSemanticTokens(analysis).data;
    expect(data.length % 5).toBe(0);
    for (let i = 0; i < data.length; i += 5) {
      expect(data[i]).toBeGreaterThanOrEqual(0); // line deltas never negative
    }
  });

  it("range requests return the subset", () => {
    const start = SOURCE.indexOf("style Surface");
    const end = SOURCE.indexOf("keyframes spin");
    const ranged = decode(SOURCE, getSemanticTokens(analysis, { start, end }).data);
    expect(ranged.map((t) => t.text)).toEqual(["Surface"]);
  });

  it("survives files with parse errors (recovered AST)", () => {
    const broken = analysisOf("component X { color red }\ncomponent Y { base { color: red } }");
    const decoded = decode(broken.source, getSemanticTokens(broken).data);
    expect(decoded.some((t) => t.text === "Y" && t.type === "class")).toBe(true);
  });
});
