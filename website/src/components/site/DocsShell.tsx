import type { ReactNode } from "react";
import { DocsFrame } from "../docs-chrome.arv";
import { DocsMobileNav } from "./DocsMobileNav";
import { DocsSidebar } from "./DocsSidebar";

export function DocsShell(props: { children: ReactNode; toc?: ReactNode }) {
  const layout = DocsFrame();
  return (
    <div className={layout.root}>
      <aside className={layout.sidebar} aria-label="Documentation">
        <DocsSidebar />
      </aside>
      <main className={layout.content}>
        <DocsMobileNav />
        {props.children}
      </main>
      <div className={layout.toc}>{props.toc}</div>
    </div>
  );
}
