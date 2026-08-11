import { describe, expect, it } from "vitest";
import { compile } from "../src/index.js";

const compileOk = (source: string) => {
  const result = compile(source, { filename: "test.arv" });
  expect(result.diagnostics.filter((d) => d.severity === "error")).toEqual([]);
  return result;
};

describe("light/dark theme → color-scheme + light-dark()", () => {
  it("collapses mode-varying color tokens into a single light-dark() on :root", () => {
    const { css } = compileOk(`token color {
  modes: light | dark
  text = #111 @dark = #eee
}`);
    expect(css).toContain("color-scheme: light dark");
    expect(css).toContain("light-dark(#111, #eee)");
  });

  it("emits invariant tokens once, plainly", () => {
    const { css } = compileOk(`token color {
  modes: light | dark
  brand = #635bff
  text = #111 @dark = #eee
}`);
    expect(css).toContain("--arvia-color-brand: #635bff");
    expect(css).toContain("light-dark(#111, #eee)");
  });

  it("attribute blocks flip color-scheme", () => {
    const { css } = compileOk(`token color {
  modes: light | dark
  text = #111 @dark = #eee
}`);
    expect(css).toContain('[data-arvia-theme="light"]');
    expect(css).toContain('[data-arvia-theme="dark"]');
  });

  it("falls back for non-color-scheme mode names", () => {
    const { css } = compileOk(`token color {
  modes: day | night
  text = #111 @night = #eee
}`);
    expect(css).toContain('[data-arvia-theme="day"]');
    expect(css).toContain('[data-arvia-theme="night"]');
    expect(css).not.toContain("light-dark(");
  });
});
