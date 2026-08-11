import type { CompileResult } from "@arviahq/compiler";
import type { FrameworkId } from "./frameworks";

/** Label strings for generated snippets — fbt-resolved on the main thread
 *  and shipped to the worker (fbt can't run there). */
export interface SnippetLabels {
  clickMe: string;
  sampleText: string;
}

type Meta = CompileResult["meta"];

/** Interactive-looking components preview as a button, everything else as a div. */
export function previewTagFor(css: string): "button" | "div" {
  return /cursor:\s*pointer/.test(css) ? "button" : "div";
}

const SLOT_SAMPLES: Record<string, string> = {
  icon: "→",
  media: "📦",
  title: "Design System Kit",
  price: "$49",
  meta: "In stock",
  header: "Header",
  body: "Body copy goes here.",
  footer: "Footer",
  description: "Short supporting description.",
  message: "Something needs your attention.",
  hint: "Optional hint text",
  value: "1,240",
  label: "Label",
  actions: "Action",
  fill: " ",
  checkbox: "☐",
  remove: "×",
  qty: "1",
  features: "• Unlimited projects\n• Priority support",
  cta: "Get started",
  name: "Pro",
  plan: "Pro",
  brand: "Arvia",
  nav: "Docs",
};

export function slotSampleText(slot: string, labels: SnippetLabels): string {
  if (slot === "label") return labels.clickMe;
  if (slot in SLOT_SAMPLES) return SLOT_SAMPLES[slot]!;
  return slot.charAt(0).toUpperCase() + slot.slice(1);
}

export function childTagFor(slot: string): string {
  return slot === "icon" || slot === "label" || slot === "checkbox" || slot === "remove"
    ? "span"
    : "div";
}

interface Usage {
  componentName: string;
  props: string;
  tag: string;
  rootText: string;
  /** Inline style on the root — e.g. width stage for container queries. */
  rootStyle: string | null;
  children: { tag: string; slot: string; text: string }[];
}

function usageFor(meta: Meta, css: string, labels: SnippetLabels): Usage | null {
  const component = meta.components[0];
  if (!component) return null;

  const variant = component.variants[0];
  const defaultArm =
    variant && variant.name in component.defaults
      ? component.defaults[variant.name]
      : variant?.values[0];
  const props =
    variant && defaultArm != null && variant.values.length > 0
      ? `{ ${variant.name}: "${defaultArm}" }`
      : "";

  const childSlots = component.slots.filter((s) => s !== "root");
  const tag = previewTagFor(css);
  // Slotless surfaces/boxes need visible copy; bare buttons keep "Click me".
  let rootText = "";
  if (childSlots.length === 0) {
    rootText = tag === "button" ? labels.clickMe : labels.sampleText;
  } else if (tag === "button" && childSlots.every((s) => s === "icon")) {
    rootText = labels.clickMe;
  }

  // `container-type: inline-size` zeroes intrinsic width — stage the preview.
  const rootStyle = /container-type\s*:/.test(css) ? '{ width: "min(420px, 100%)" }' : null;

  return {
    componentName: component.name,
    props,
    tag,
    rootText,
    rootStyle,
    children: childSlots.map((slot) => ({
      tag: childTagFor(slot),
      slot,
      text: slotSampleText(slot, labels),
    })),
  };
}

/** Default app source per framework — a real, runnable module with a default
 *  export, regenerated from the compiled meta until the user edits it. */
export function defaultAppSource(
  framework: FrameworkId,
  meta: Meta,
  css: string,
  labels: SnippetLabels,
): string {
  const usage = usageFor(meta, css, labels);
  if (framework === "vue") return vueSnippet(usage, meta, labels);
  return tsxSnippet(usage, meta, labels);
}

function tsxSnippet(usage: Usage | null, meta: Meta, labels: SnippetLabels): string {
  if (!usage) {
    const style = meta.styles[0];
    if (!style) {
      return `// define a component or style to see its usage
export default function App() {
  return null;
}
`;
    }
    return `import { ${style.name} } from "./App.arv";

export default function App() {
  return <p className={${style.name}}>${labels.sampleText}</p>;
}
`;
  }

  const rootText = usage.rootText ? `\n      ${usage.rootText}` : "";
  const children = usage.children
    .map((c) => `\n      <${c.tag} className={styles.${c.slot}}>${c.text}</${c.tag}>`)
    .join("");
  const styleAttr = usage.rootStyle ? ` style={${usage.rootStyle}}` : "";

  return `import { ${usage.componentName} } from "./App.arv";

const styles = ${usage.componentName}(${usage.props});

export default function App() {
  return (
    <${usage.tag} className={styles.root}${styleAttr}>${rootText}${children}
    </${usage.tag}>
  );
}
`;
}

function vueSnippet(usage: Usage | null, meta: Meta, labels: SnippetLabels): string {
  if (!usage) {
    const style = meta.styles[0];
    if (!style) {
      return `<script setup lang="ts">
// define a component or style to see its usage
</script>

<template>
  <span></span>
</template>
`;
    }
    return `<script setup lang="ts">
import { ${style.name} } from "./App.arv";
</script>

<template>
  <p :class="${style.name}">${labels.sampleText}</p>
</template>
`;
  }

  const rootText = usage.rootText ? `\n    ${usage.rootText}` : "";
  const children = usage.children
    .map((c) => `\n    <${c.tag} :class="styles.${c.slot}">${c.text}</${c.tag}>`)
    .join("");
  // Plain CSS width — avoids quote nesting in Vue :style object literals.
  const styleAttr = usage.rootStyle ? ` style="width: min(420px, 100%)"` : "";

  return `<script setup lang="ts">
import { ${usage.componentName} } from "./App.arv";

const styles = ${usage.componentName}(${usage.props});
</script>

<template>
  <${usage.tag} :class="styles.root"${styleAttr}>${rootText}${children}
  </${usage.tag}>
</template>
`;
}
