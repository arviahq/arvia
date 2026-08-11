import { Activity, useEffect, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { docBySlug, getDocSectionLabel } from "../../docs/registry";
import { DocsMobileMenu } from "../docs-chrome.arv";
import { DocsSearchTrigger, isAlgoliaDocSearchEnabled } from "../DocsSearch";
import { DocsSidebar } from "./DocsSidebar";

export function DocsMobileNav() {
  const nav = DocsMobileMenu();
  const [open, setOpen] = useState(false);
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const slug = pathname.startsWith("/docs/") ? pathname.slice("/docs/".length) : null;
  const entry = slug ? docBySlug[slug] : undefined;
  const sectionLabel = entry ? getDocSectionLabel(entry.meta.nav.section) : null;

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <div className={nav.root} data-state={open ? "open" : "closed"}>
      <button
        type="button"
        className={nav.trigger}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <span className={nav.triggerMeta}>
          {sectionLabel ? <span className={nav.triggerLabel}>{sectionLabel}</span> : null}
          <span className={nav.triggerTitle}>
            {entry?.meta.title ?? <fbt desc="Mobile docs navigation trigger">{"Browse docs"}</fbt>}
          </span>
        </span>
        <span className={nav.chevron} aria-hidden>
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
            <path
              d="M6 3.5L10.5 8L6 12.5"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      </button>
      <Activity mode={open ? "visible" : "hidden"}>
        <div className={nav.panel}>
          {!isAlgoliaDocSearchEnabled() ? <DocsSearchTrigger variant="sidebar" /> : null}
          <DocsSidebar />
        </div>
      </Activity>
    </div>
  );
}
