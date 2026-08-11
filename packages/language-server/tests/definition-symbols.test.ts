import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { afterAll, describe, expect, it } from "vitest";
import { getDefinition } from "../src/definition.js";
import { toLspDiagnostics } from "../src/diagnostics.js";
import { getDocumentSymbols } from "../src/symbols.js";
import { WorkspaceState } from "../src/workspace.js";
import { analysisOf, at } from "./helpers.js";

const tempDirs: string[] = [];
afterAll(() => {
  for (const dir of tempDirs) rmSync(dir, { recursive: true, force: true });
});

function tempWorkspace(): { dir: string; workspace: WorkspaceState } {
  const dir = mkdtempSync(path.join(os.tmpdir(), "arvia-ls-def-"));
  tempDirs.push(dir);
  return { dir, workspace: new WorkspaceState(dir) };
}

describe("go-to-definition", () => {
  it("token ref → entry in the same file's token block", () => {
    const { workspace } = tempWorkspace();
    const source = `token color {
  primary = #111
}
component X { base { color: color.primary } }`;
    const analysis = analysisOf(source);
    const location = getDefinition(analysis, at(source, "color.primary"), workspace);
    expect(location).not.toBeNull();
    // Lands on the `primary` entry name on line 1.
    expect(location!.range.start.line).toBe(1);
  });

  it("token ref → theme.arv in a parent directory (monorepo walk-up)", () => {
    const { dir, workspace } = tempWorkspace();
    mkdirSync(path.join(dir, "app", "src", "components"), { recursive: true });
    const themePath = path.join(dir, "app", "src", "theme.arv");
    writeFileSync(themePath, "token color {\n  primary = #123456\n}\n");
    const file = path.join(dir, "app", "src", "components", "button.arv");
    const source = "component Button { base { background: color.primary } }";
    const analysis = analysisOf(source, { filename: file, env: workspace.envFor(file) });

    const location = getDefinition(analysis, at(source, "color.primary"), workspace);
    expect(location).not.toBeNull();
    expect(location!.uri).toBe(pathToFileURL(themePath).toString());
    expect(location!.range.start.line).toBe(1); // `primary` line in theme.arv
  });

  it("local token shadows the theme for definition", () => {
    const { workspace } = tempWorkspace();
    const source = `token m {
  pad = 1px
}
component Chip { tokens { m { pad = 6px } } base { padding: m.pad } }`;
    const analysis = analysisOf(source);
    const location = getDefinition(analysis, at(source, "m.pad"), workspace);
    expect(location).not.toBeNull();
    expect(location!.range.start.line).toBe(3); // the component's tokens block
  });

  it("composes → style declaration; when condition → variant/arm declaration", () => {
    const { workspace } = tempWorkspace();
    const source = `style Surface { background: white }
component X {
  base composes Surface {}
  variant tone {
    a {}
    b {}
  }
  when tone == b {
    color: red
  }
}`;
    const analysis = analysisOf(source);

    const styleLoc = getDefinition(analysis, at(source, "Surface", 2), workspace);
    expect(styleLoc!.range.start.line).toBe(0);

    const armLoc = getDefinition(analysis, source.indexOf("tone == b") + 8, workspace);
    expect(armLoc!.range.start.line).toBe(5); // `b {}` inside variant
  });
});

describe("document symbols", () => {
  it("builds the outline tree", () => {
    const source = `token color {
  primary = #111
}
style truncate { overflow: hidden }
component Button {
  slot root {}
  slot icon {}
  variant tone {
    a {}
    b {}
  }
}`;
    const symbols = getDocumentSymbols(analysisOf(source));
    expect(symbols.map((s) => s.name)).toEqual(["color", "truncate", "Button"]);
    const button = symbols[2]!;
    expect(button.children!.map((c) => c.name)).toEqual(["root", "icon", "tone"]);
    expect(button.children![2]!.children!.map((c) => c.name)).toEqual(["a", "b"]);
  });
});

describe("diagnostic ranges", () => {
  it("covers the full offending span, not a guessed width", () => {
    const source = `token color {
  primary = #111
}
component X { base { background: color.primry } }`;
    const analysis = analysisOf(source);
    const [diag] = toLspDiagnostics(analysis);
    expect(diag).toBeDefined();
    const refStart = source.split("\n")[3]!.indexOf("color.primry");
    expect(diag!.range.start).toEqual({ line: 3, character: refStart });
    expect(diag!.range.end).toEqual({ line: 3, character: refStart + "color.primry".length });
    expect(diag!.code).toBe("ARV240");
    expect(diag!.message).toContain("unknown reference");
  });
});
