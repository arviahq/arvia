import type { ElementType, ReactNode } from "react";
import type { CompileResult } from "@arviahq/compiler";
import { childTagFor, previewTagFor, slotSampleText } from "./app-snippets";

type MetaComponent = CompileResult["meta"]["components"][number];

interface AppNode {
  tag: string;
  /** Resolved className string, if any. */
  className: string | undefined;
  text: string;
  children: AppNode[];
}

interface AppUsage {
  root: AppNode;
}

function classForComponent(
  component: MetaComponent,
  slot: string,
  overrides: Record<string, string>,
  css: string,
): string {
  const classes = [`${component.name}_${slot}_${component.hash}`];
  const activePairs: string[] = [];
  for (const variant of component.variants) {
    const override = overrides[variant.name];
    const value =
      override && variant.values.includes(override) ? override : component.defaults[variant.name];
    if (value) {
      activePairs.push(`${variant.name}_${value}`);
      classes.push(`${component.name}_${variant.name}_${value}_${slot}_${component.hash}`);
    }
  }

  const comboRe = new RegExp(`\\.${component.name}_(.+?)_${slot}_${component.hash}\\b`, "g");
  for (const m of css.matchAll(comboRe)) {
    const middle = m[1] ?? "";
    let rest = middle;
    let pairs = 0;
    while (rest) {
      const pair = activePairs.find((p) => rest === p || rest.startsWith(`${p}_`));
      if (!pair) {
        pairs = 0;
        break;
      }
      rest = rest === pair ? "" : rest.slice(pair.length + 1);
      pairs += 1;
    }
    if (pairs >= 2) classes.push(`${component.name}_${middle}_${slot}_${component.hash}`);
  }

  return [...new Set(classes)].join(" ");
}

function parsePropsObject(args: string): Record<string, string> {
  const props: Record<string, string> = {};
  for (const m of args.matchAll(/([A-Za-z_$][\w$]*)\s*:\s*["']([^"']*)["']/g)) {
    props[m[1] ?? ""] = m[2] ?? "";
  }
  return props;
}

/** Resolve `styles.media` / `buy.root` to a concrete class string. */
function resolveClassExpr(
  expr: string,
  app: string,
  meta: CompileResult["meta"],
  css: string,
  primary: MetaComponent,
  primaryOverrides: Record<string, string>,
  primaryBinding: string,
): string | undefined {
  const [id, slot = "root"] = expr.split(".");
  if (!id) return undefined;

  if (id === primaryBinding || id === "styles") {
    return primary.slots.includes(slot)
      ? classForComponent(primary, slot, primaryOverrides, css)
      : undefined;
  }

  const assign = app.match(
    new RegExp(`(?:const|let)\\s+${id}\\s*=\\s*([A-Za-z_][\\w]*)\\s*\\(([^)]*)\\)`),
  );
  if (!assign) return undefined;
  const comp = meta.components.find((c) => c.name === assign[1]);
  if (!comp || !comp.slots.includes(slot)) return undefined;
  return classForComponent(comp, slot, parsePropsObject(assign[2] ?? ""), css);
}

function findClose(source: string, tag: string, from: number): number {
  let depth = 1;
  let i = from;
  const open = new RegExp(`<${tag}\\b[^>]*>`, "g");
  const close = new RegExp(`</${tag}\\s*>`, "g");
  while (depth > 0 && i < source.length) {
    open.lastIndex = i;
    close.lastIndex = i;
    const o = open.exec(source);
    const c = close.exec(source);
    if (!c) return source.length;
    if (o && o.index < c.index) {
      // Self-closing opens don't nest further; treat as leaf.
      if (/\/\s*>$/.test(o[0])) {
        i = o.index + o[0].length;
        continue;
      }
      depth += 1;
      i = o.index + o[0].length;
    } else {
      depth -= 1;
      i = c.index + c[0].length;
      if (depth === 0) return i;
    }
  }
  return source.length;
}

function parseJsxTree(
  source: string,
  app: string,
  meta: CompileResult["meta"],
  css: string,
  primary: MetaComponent,
  primaryOverrides: Record<string, string>,
  primaryBinding: string,
): AppNode[] {
  const nodes: AppNode[] = [];
  let i = 0;
  while (i < source.length) {
    const next = source.indexOf("<", i);
    if (next === -1) {
      const text = source
        .slice(i)
        .replace(/\{[^}]*\}/g, " ")
        .replace(/\s+/g, " ")
        .trim();
      if (text) nodes.push({ tag: "#text", className: undefined, text, children: [] });
      break;
    }
    if (next > i) {
      const raw = source.slice(i, next);
      if (!/^\s*\{/.test(raw)) {
        const text = raw
          .replace(/\{[^}]*\}/g, " ")
          .replace(/\s+/g, " ")
          .trim();
        if (text) nodes.push({ tag: "#text", className: undefined, text, children: [] });
      }
    }
    if (source.startsWith("</", next)) break;

    const open = source.slice(next).match(/^<([A-Za-z][\w]*)([^>]*?)(\/)?>/);
    if (!open) {
      i = next + 1;
      continue;
    }
    const tag = open[1] ?? "div";
    const attrs = open[2] ?? "";
    const selfClosing = Boolean(open[3]) || /\/\s*$/.test(attrs);
    const classExpr = attrs.match(/className=\{([A-Za-z_][\w.]*)\}/)?.[1];
    const className = classExpr
      ? resolveClassExpr(classExpr, app, meta, css, primary, primaryOverrides, primaryBinding)
      : undefined;
    const afterOpen = next + open[0].length;

    if (selfClosing) {
      nodes.push({ tag, className, text: "", children: [] });
      i = afterOpen;
      continue;
    }

    const closeEnd = findClose(source, tag, afterOpen);
    const closeOpen = source.lastIndexOf(`</${tag}`, closeEnd);
    const inner = source.slice(afterOpen, closeOpen === -1 ? closeEnd : closeOpen);
    const children = parseJsxTree(inner, app, meta, css, primary, primaryOverrides, primaryBinding);
    const text =
      children.length === 0
        ? inner
            .replace(/\{[^}]*\}/g, " ")
            .replace(/\s+/g, " ")
            .trim()
        : "";
    nodes.push({ tag, className, text, children });
    i = closeEnd;
  }
  return nodes;
}

function parseUsage(
  app: string,
  meta: CompileResult["meta"],
  css: string,
  primary: MetaComponent,
): AppUsage | null {
  const assign = app.match(
    new RegExp(`(?:const|let)\\s+([A-Za-z_][\\w]*)\\s*=\\s*${primary.name}\\s*\\(([^)]*)\\)`),
  );
  if (!assign) return null;
  const binding = assign[1] ?? "styles";
  const primaryOverrides = parsePropsObject(assign[2] ?? "");

  const rootMatch = app.match(
    new RegExp(`<([a-zA-Z][\\w]*)\\s[^>]*className=\\{${binding}\\.root\\}[^>]*(?:\\/>|>)`),
  );
  if (!rootMatch || rootMatch.index == null) return null;

  const tag = rootMatch[1] ?? "div";
  const start = rootMatch.index;
  if (/\/>$/.test(rootMatch[0])) {
    return {
      root: {
        tag,
        className: classForComponent(primary, "root", primaryOverrides, css),
        text: "",
        children: [],
      },
    };
  }
  const afterOpen = start + rootMatch[0].length;
  const closeEnd = findClose(app, tag, afterOpen);
  const closeOpen = app.lastIndexOf(`</${tag}`, closeEnd);
  const inner = app.slice(afterOpen, closeOpen === -1 ? closeEnd : closeOpen);
  return {
    root: {
      tag,
      className: classForComponent(primary, "root", primaryOverrides, css),
      text: "",
      children: parseJsxTree(inner, app, meta, css, primary, primaryOverrides, binding),
    },
  };
}

/** Renders what the app source describes — an approximation in the host React
 *  app (used on the homepage, where the real-execution iframe isn't worth its
 *  CDN + iframe cost). Falls back to one instance per first-variant value. */
export function SyntheticPreview({
  meta,
  app,
  css,
  sampleText,
  emptyHint,
  clickMe,
}: {
  meta: CompileResult["meta"];
  app: string;
  css: string;
  sampleText: string;
  emptyHint: string;
  clickMe: string;
}) {
  const component = meta.components[0];
  if (!component) {
    const style = meta.styles[0];
    if (style) {
      const text = app.match(/>([^<{]+)</)?.[1]?.trim();
      return (
        <p className={style.className} style={{ margin: 0 }}>
          {text || sampleText}
        </p>
      );
    }
    return <span style={{ opacity: 0.6, fontSize: 13 }}>{emptyHint}</span>;
  }

  const needsWidthStage = /container-type/.test(css);

  const renderNode = (node: AppNode, key: string): ReactNode => {
    if (node.tag === "#text") return node.text;

    const Tag = (/^[a-z][a-z0-9]*$/.test(node.tag) ? node.tag : "div") as ElementType;
    const isRoot =
      node.className?.includes(`_${component.hash}`) &&
      node.className.split(/\s+/).some((c) => c.endsWith(`_root_${component.hash}`));

    return (
      <Tag
        key={key}
        type={node.tag === "button" ? "button" : undefined}
        className={node.className}
        style={isRoot && needsWidthStage ? { width: "min(360px, 100%)" } : undefined}
      >
        {node.text || null}
        {node.children.map((child, i) => renderNode(child, `${key}-${i}`))}
      </Tag>
    );
  };

  const usage = parseUsage(app, meta, css, component);
  if (usage) return renderNode(usage.root, "usage");

  const defaultTag = previewTagFor(css);
  const labels = { clickMe, sampleText };
  const children = component.slots
    .filter((s) => s !== "root")
    .map((slot) => ({
      tag: childTagFor(slot),
      className: classForComponent(component, slot, {}, css),
      text: slotSampleText(slot, labels),
      children: [] as AppNode[],
    }));
  const text =
    children.length === 0
      ? defaultTag === "button"
        ? clickMe
        : sampleText
      : defaultTag === "button" && children.every((c) => c.tag === "span")
        ? clickMe
        : "";
  const fallback: AppNode = {
    tag: defaultTag,
    className: classForComponent(component, "root", {}, css),
    text,
    children,
  };

  const firstVariant = component.variants[0];
  if (!firstVariant || firstVariant.values.length === 0) {
    return renderNode(fallback, component.name);
  }
  return (
    <>
      {firstVariant.values.map((value) => {
        const overrides = { [firstVariant.name]: value };
        const node: AppNode = {
          tag: defaultTag,
          className: classForComponent(component, "root", overrides, css),
          text,
          children: component.slots
            .filter((s) => s !== "root")
            .map((slot) => ({
              tag: childTagFor(slot),
              className: classForComponent(component, slot, overrides, css),
              text: slotSampleText(slot, labels),
              children: [],
            })),
        };
        return renderNode(node, value);
      })}
    </>
  );
}
