import { describe, expect, it } from "vitest";
import { SyntheticPreview } from "./SyntheticPreview";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const productApp = `import { ProductCard, Badge, Button } from "./App.arv";

const styles = ProductCard();
const badge = Badge({ tone: "success" });
const buy = Button({ tone: "primary" });
const wish = Button({ tone: "ghost" });

export default function App() {
  return (
    <article className={styles.root}>
      <div className={styles.media}>📦</div>
      <div className={styles.content}>
        <div>
          <div className={styles.title}>Design System Kit</div>
          <div className={styles.price}>$49</div>
          <div className={styles.meta}>
            <span className={badge.root}>In stock</span>
          </div>
        </div>
        <div className={styles.actions}>
          <button type="button" className={buy.root}>
            Add to cart
          </button>
          <button type="button" className={wish.root}>
            Save
          </button>
        </div>
      </div>
    </article>
  );
}
`;

describe("SyntheticPreview product card", () => {
  it("does not leak raw closing tags into the markup", () => {
    const meta = {
      components: [
        {
          name: "ProductCard",
          hash: "abc",
          slots: ["root", "media", "content", "title", "price", "meta", "actions"],
          variants: [],
          defaults: {},
        },
        {
          name: "Badge",
          hash: "badge",
          slots: ["root"],
          variants: [{ name: "tone", values: ["success", "warning"] }],
          defaults: { tone: "success" },
        },
        {
          name: "Button",
          hash: "btn",
          slots: ["root"],
          variants: [{ name: "tone", values: ["primary", "ghost"] }],
          defaults: { tone: "primary" },
        },
      ],
      styles: [],
    };
    const html = renderToStaticMarkup(
      createElement(SyntheticPreview, {
        meta: meta as never,
        app: productApp,
        css: ".ProductCard_root_abc{container-type:inline-size}",
        sampleText: "Sample",
        emptyHint: "Empty",
        clickMe: "Click",
      }),
    );
    // Closing tags must not leak as text (escaped) — nested </div></div> is fine.
    expect(html).not.toMatch(/&lt;\/\w+/);
    expect(html).toContain("Design System Kit");
    expect(html).toContain("$49");
    expect(html).toContain("Add to cart");
    expect(html).toContain("ProductCard_media_abc");
    expect(html).toContain("Badge_root_badge");
    expect(html).toContain("Button_root_btn");
  });
});
