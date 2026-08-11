import { lazy, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { LineIndex, type CompileResult, type ThemeEnv } from "@arviahq/compiler";
import { headingText } from "../lib/render-prose";
import { CodeBlock } from "./code-block.arv";
import { Playground as PlaygroundStyles } from "./playground.arv";
import { highlightCode } from "./highlight";
import { useSiteTheme } from "../site-theme";
import type { ArviaMarker } from "./MonacoArvia";
import { SyntheticPreview } from "../playground/runtime/SyntheticPreview";
import { BuildClient, type BuildResponse } from "../playground/runtime/worker-client";
import { getThemeEnv } from "../playground/theme-env";
import defaultSource from "../playground/components/showcase-product-card.arv?raw";
import defaultApp from "../playground/components/showcase-product-card.app.txt?raw";
import { TemplateMenu } from "./TemplateMenu";

// Monaco is heavy — load it only when the playground renders.
const MonacoArvia = lazy(() => import("./MonacoArvia"));

export const DEFAULT_SOURCE = defaultSource;
export const DEFAULT_APP = defaultApp;

type OutputTab = "preview" | "css" | "js" | "types";
type EditorFile = "arv" | "tsx";

export interface PlaygroundTemplate {
  id: string;
  label: ReactNode;
  source: string;
  /** Optional React App.tsx; Preact is derived via import rewrite. */
  app?: string;
  /** Optional Vue SFC App.vue for the same demo. */
  appVue?: string;
}

export interface PlaygroundTemplateGroup {
  label: ReactNode;
  items: PlaygroundTemplate[];
}

interface LastGood {
  css: string;
  js: string;
  dts: string;
  meta: CompileResult["meta"];
}

function dotsOf(block: ReturnType<typeof CodeBlock>) {
  return (
    <span className={block.dots} aria-hidden>
      <span className={block.dotRed} />
      <span className={block.dotAmber} />
      <span className={block.dotGreen} />
    </span>
  );
}

/** Compact two-pane playground with a synthetic (in-host) preview — used on
 *  the homepage. The full IDE with real code execution is `PlaygroundIDE`. */
export function Playground(
  props: {
    /** Pane height in px — editor, output, and preview all match. */
    height?: number;
    /** Theme environment so sources can reference site tokens (color.*, space.*…). */
    env?: ThemeEnv;
    /** CSS compiled alongside `env` — injected into the preview so hashed names (keyframes) resolve. */
    baseCss?: string;
    /** When set, a template select replaces the "editable" header label. */
    templates?: PlaygroundTemplateGroup[];
    /** Initial editor source (e.g. a snippet shared via URL); overrides templates. */
    initialSource?: string;
    /** Initial App.tsx (paired showcase demos / DocPlayground). */
    initialApp?: string;
  } = {},
) {
  const pg = PlaygroundStyles();
  const editorBlock = CodeBlock();
  const outputBlock = CodeBlock();
  const siteTheme = useSiteTheme();
  const height = props.height ?? 300;
  // Homepage / docs embeds omit env — seed the site theme so `color.primary`
  // resolves (to `var(--arvia-…)`). Compiling with that env also emits the
  // `:root` custom properties into `css`, so we only inject `baseCss` when the
  // caller supplies extra theme/globals (full IDE).
  const themeEnv = props.env ?? getThemeEnv();
  const themeCss = props.baseCss ?? "";
  const outputTabs = [
    { id: "preview" as const, label: <fbt desc="Playground output tab label">{"preview"}</fbt> },
    { id: "css" as const, label: <fbt desc="Playground output tab label">{"css"}</fbt> },
    { id: "js" as const, label: <fbt desc="Playground output tab label">{"js"}</fbt> },
    { id: "types" as const, label: <fbt desc="Playground output tab label">{"types"}</fbt> },
  ];
  const clickMe = headingText(<fbt desc="Playground preview button label">{"Click me"}</fbt>);
  const sampleText = headingText(
    <fbt desc="Playground preview placeholder text">
      {"The quick brown fox jumps over the lazy dog"}
    </fbt>,
  );
  const emptyPreviewHint = headingText(
    <fbt desc="Playground empty preview hint">{"define a component or style to preview it"}</fbt>,
  );

  const firstTemplate = props.templates?.[0]?.items[0];
  const [source, setSource] = useState(
    props.initialSource ?? firstTemplate?.source ?? DEFAULT_SOURCE,
  );
  const [templateId, setTemplateId] = useState(
    props.initialSource ? "" : (firstTemplate?.id ?? ""),
  );
  const [file, setFile] = useState<EditorFile>("arv");
  const [editedTsx, setEditedTsx] = useState<string | null>(() => {
    if (props.initialApp) return props.initialApp;
    if (props.initialSource) return null;
    if (firstTemplate?.app) return firstTemplate.app;
    if (!props.templates) return DEFAULT_APP;
    return null;
  });
  const [tab, setTab] = useState<OutputTab>("preview");
  const [outputHtml, setOutputHtml] = useState<string | null>(null);
  const [build, setBuild] = useState<BuildResponse | null>(null);

  function selectTemplate(id: string) {
    const template = (props.templates ?? []).flatMap((g) => g.items).find((t) => t.id === id);
    if (!template) return;
    setTemplateId(id);
    setSource(template.source);
    setEditedTsx(template.app ?? null);
    setFile("arv");
  }

  // Compilation runs in a worker — the same compiler that runs in Vite.
  const clientRef = useRef<BuildClient | null>(null);
  useEffect(() => {
    const client = new BuildClient(setBuild);
    clientRef.current = client;
    return () => {
      client.dispose();
      clientRef.current = null;
    };
  }, []);

  useEffect(() => {
    clientRef.current?.request({
      framework: "react",
      arvSource: source,
      appSource: editedTsx,
      labels: { clickMe, sampleText },
      env: themeEnv,
    });
  }, [source, editedTsx, themeEnv, clickMe, sampleText]);

  const lastGood = useRef<LastGood>({ css: "", js: "", dts: "", meta: { ...emptyMeta } });
  if (build && build.css !== null) {
    lastGood.current = {
      css: build.css,
      js: build.designJs ?? "",
      dts: build.dts ?? "",
      meta: build.meta,
    };
  }
  const { css, js, dts, meta } = lastGood.current;
  const errors = (build?.diagnostics ?? []).filter((d) => d.severity === "error");

  // App.tsx follows the compiled component until the user edits it by hand.
  const tsx = editedTsx ?? build?.appSource ?? "";

  useEffect(() => {
    if (tab === "preview") return;
    setOutputHtml(null);
    const code = tab === "css" ? css : tab === "js" ? js : dts;
    const lang = tab === "css" ? "css" : tab === "js" ? "javascript" : "tsx";
    let cancelled = false;
    highlightCode(code || (tab === "css" ? "/* empty */" : "// empty"), lang, siteTheme)
      .then((html) => {
        if (!cancelled) setOutputHtml(html);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [tab, css, js, dts, siteTheme]);

  // Compiler diagnostics become real editor squiggles.
  const markers = useMemo<ArviaMarker[]>(() => {
    const index = new LineIndex(source);
    return errors.map((d) => {
      const range = index.spanToRange(d.span);
      return {
        startLineNumber: range.start.line,
        startColumn: range.start.col,
        endLineNumber: range.end.line,
        endColumn: range.end.col,
        message: d.hint ? `${d.message} (${d.hint})` : d.message,
      };
    });
  }, [source, errors]);

  useEffect(() => {
    let cancelled = false;
    import("./MonacoArvia").then((mod) => {
      if (!cancelled) mod.setMarkersOnCurrentModels(markers);
    });
    return () => {
      cancelled = true;
    };
  }, [markers]);

  return (
    <div className={pg.root}>
      <div className={editorBlock.root} style={{ margin: 0 }}>
        <div className={editorBlock.header}>
          {dotsOf(editorBlock)}
          <span className={pg.tabs} style={{ marginLeft: 0 }}>
            {(
              [
                ["arv", "App.arv"],
                ["tsx", "App.tsx"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={pg.tab}
                data-active={file === id}
                onClick={() => setFile(id)}
              >
                {label}
              </button>
            ))}
          </span>
          {props.templates ? (
            <TemplateMenu
              groups={props.templates}
              value={templateId}
              onChange={selectTemplate}
              sharedOptionLabel={
                props.initialSource ? (
                  <fbt desc="Playground template select — snippet loaded from URL">
                    {"shared snippet"}
                  </fbt>
                ) : undefined
              }
            />
          ) : (
            <span className={pg.headerLabel}>
              <fbt desc="Playground editor header label">{"editable"}</fbt>
            </span>
          )}
        </div>
        <div className={editorBlock.body} style={{ overflow: "hidden" }}>
          <div className={pg.editor} style={{ height }}>
            <Suspense
              fallback={
                <pre style={{ margin: 0, padding: 14, fontSize: 13, lineHeight: 1.6 }}>
                  {file === "arv" ? source : tsx}
                </pre>
              }
            >
              <MonacoArvia
                path={file === "arv" ? "App.arv" : "App.tsx"}
                language={file === "arv" ? "arvia" : "typescript"}
                value={file === "arv" ? source : tsx}
                onChange={file === "arv" ? setSource : setEditedTsx}
                theme={siteTheme}
                markers={markers}
                height={height}
              />
            </Suspense>
          </div>
        </div>
        {errors.length > 0 ? (
          <ul className={pg.diagnostics}>
            {errors.slice(0, 3).map((d, i) => (
              <li key={i}>
                {d.line}:{d.col} {d.code} — {d.message}
                {d.hint ? ` (${d.hint})` : ""}
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      <div className={outputBlock.root} style={{ margin: 0 }}>
        <div className={outputBlock.header}>
          {dotsOf(outputBlock)}
          <fbt desc="Playground output pane header">{"output"}</fbt>
          <span className={pg.tabs}>
            {outputTabs.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                className={pg.tab}
                data-active={tab === id}
                onClick={() => setTab(id)}
              >
                {label}
              </button>
            ))}
          </span>
        </div>
        {tab === "preview" ? (
          <div className={pg.preview} style={{ height }}>
            <style>{themeCss ? `${themeCss}\n${css}` : css}</style>
            <SyntheticPreview
              meta={meta}
              app={tsx}
              css={css}
              sampleText={sampleText}
              emptyHint={emptyPreviewHint}
              clickMe={clickMe}
            />
          </div>
        ) : (
          <div className={outputBlock.body} style={{ margin: 0 }}>
            <div className={pg.output} style={{ height }}>
              {outputHtml ? (
                <div dangerouslySetInnerHTML={{ __html: outputHtml }} />
              ) : (
                <pre style={{ margin: 0, padding: 16 }}>
                  {tab === "css" ? css : tab === "js" ? js : dts}
                </pre>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const emptyMeta: CompileResult["meta"] = {
  components: [],
  tokens: [],
  styles: [],
};
