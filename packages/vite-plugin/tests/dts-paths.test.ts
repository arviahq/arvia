import path from "node:path";
import { describe, expect, it } from "vitest";
import { arbitraryDtsPathFor } from "@arviahq/compiler";

describe("arbitraryDtsPathFor", () => {
  it("maps button.arv → button.d.arv.ts next to the source", () => {
    expect(arbitraryDtsPathFor(path.join("/proj/src", "button.arv"))).toBe(
      path.join("/proj/src", "button.d.arv.ts"),
    );
  });

  it("maps a nested file", () => {
    expect(arbitraryDtsPathFor(path.join("/proj/src/components", "stack.arv"))).toBe(
      path.join("/proj/src/components", "stack.d.arv.ts"),
    );
  });

  it("preserves path casing", () => {
    expect(arbitraryDtsPathFor(path.join("/proj/src/UI", "MyCard.arv"))).toBe(
      path.join("/proj/src/UI", "MyCard.d.arv.ts"),
    );
  });
});
