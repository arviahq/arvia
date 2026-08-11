import { useEffect, useState } from "react";
import { DocsToc as DocsTocStyles } from "../docs-chrome.arv";
import type { TocEntry } from "../docs/DocHeadingContext";
import { headingText } from "../../lib/render-prose";

export function DocsToc(props: { entries: TocEntry[] }) {
  const rail = DocsTocStyles();
  const [activeId, setActiveId] = useState<string | null>(null);

  useEffect(() => {
    const headings = props.entries
      .map((entry) => document.getElementById(entry.id))
      .filter((el): el is HTMLElement => el !== null);
    if (headings.length === 0) return;

    const visible = new Map<string, IntersectionObserverEntry>();

    const observer = new IntersectionObserver(
      (intersections) => {
        for (const entry of intersections) {
          if (entry.isIntersecting) visible.set(entry.target.id, entry);
          else visible.delete(entry.target.id);
        }

        // Prefer the topmost visible heading so short sections don’t flicker.
        let next: string | null = null;
        let top = Number.POSITIVE_INFINITY;
        for (const [id, entry] of visible) {
          const y = entry.boundingClientRect.top;
          if (y < top) {
            top = y;
            next = id;
          }
        }
        if (next) setActiveId(next);
      },
      { rootMargin: "-12% 0% -70% 0%", threshold: [0, 1] },
    );

    for (const el of headings) observer.observe(el);
    return () => observer.disconnect();
  }, [props.entries]);

  if (props.entries.length === 0) return null;
  return (
    <nav
      className={rail.root}
      aria-label={headingText(<fbt desc="TOC aria label">{"On this page"}</fbt>)}
    >
      <p className={rail.title}>
        <fbt desc="Docs table of contents title">{"On this page"}</fbt>
      </p>
      {props.entries.map((entry) => (
        <a
          key={entry.id}
          href={`#${entry.id}`}
          data-active={entry.id === activeId || undefined}
          className={entry.level === 3 ? `${rail.link} ${rail.sub}` : rail.link}
        >
          {entry.text}
        </a>
      ))}
    </nav>
  );
}
