import type { ReactNode } from "react";
import { DocsArticle as DocsArticleStyles } from "../docs-chrome.arv";
import { docSourceUrl, getDocSectionLabel, type DocPageMeta } from "../../docs/registry";

export function DocArticle(props: { meta: DocPageMeta; children: ReactNode }) {
  const article = DocsArticleStyles();
  return (
    <article className={article.root}>
      <header className={article.header}>
        <div className={article.eyebrowRow}>
          <p className={article.eyebrow}>{getDocSectionLabel(props.meta.nav.section)}</p>
          <a
            className={article.edit}
            href={docSourceUrl(props.meta.slug)}
            target="_blank"
            rel="noreferrer"
          >
            <fbt desc="Edit this docs page on GitHub">{"Edit on GitHub"}</fbt>
          </a>
        </div>
        <h1 className={article.title}>{props.meta.title}</h1>
        <p className={article.lead}>{props.meta.description}</p>
      </header>
      <div className={article.body}>{props.children}</div>
    </article>
  );
}
