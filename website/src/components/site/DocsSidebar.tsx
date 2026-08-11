import { useEffect, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { getDocNav, type DocNavSection } from "../../docs/registry";
import { appLink } from "../../lib/router-links";
import { DocsNavLink, DocsSidebarBlock } from "../docs-chrome.arv";

const PINNED_SECTIONS = new Set<DocNavSection>(["getting-started"]);

function Chevron() {
  return (
    <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden>
      <path
        d="M4 6.5L8 10.5L12 6.5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function DocsSidebar() {
  const docNav = getDocNav();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const activeSlug = pathname.startsWith("/docs/") ? pathname.slice("/docs/".length) : null;

  const activeSection =
    docNav.find((group) => group.items.some((item) => item.slug === activeSlug))?.key ?? null;

  const [open, setOpen] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!activeSection) return;
    setOpen((prev) => (activeSection in prev ? prev : { ...prev, [activeSection]: true }));
  }, [activeSection]);

  return (
    <nav aria-label="Docs sections">
      {docNav.map((group) => {
        const s = DocsSidebarBlock();
        const pinned = PINNED_SECTIONS.has(group.key);
        const expanded = pinned || (open[group.key] ?? group.key === activeSection);
        const titleId = `docs-nav-${group.key}`;

        return (
          <div
            key={group.key}
            className={s.root}
            data-collapsed={expanded ? undefined : "true"}
          >
            {pinned ? (
              <p className={s.titleStatic} id={titleId}>
                {group.section}
              </p>
            ) : (
              <button
                type="button"
                className={s.title}
                id={titleId}
                aria-expanded={expanded}
                onClick={() =>
                  setOpen((prev) => ({
                    ...prev,
                    [group.key]: !(prev[group.key] ?? group.key === activeSection),
                  }))
                }
              >
                {group.section}
                <span className={s.chevron}>
                  <Chevron />
                </span>
              </button>
            )}
            <div className={s.links} role="group" aria-labelledby={titleId}>
              {group.items.map((item) => {
                const idle = DocsNavLink({ active: "no" });
                const active = DocsNavLink({ active: "yes" });
                return (
                  <Link
                    key={item.slug}
                    {...appLink(`/docs/${item.slug}`)}
                    className={idle.root}
                    activeProps={{ className: active.root }}
                    activeOptions={{ exact: true }}
                  >
                    {item.title}
                  </Link>
                );
              })}
            </div>
          </div>
        );
      })}
    </nav>
  );
}
