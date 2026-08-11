import { useEffect } from "react";

export const SITE_URL = "https://arvia.dev";
export const DEFAULT_TITLE = "Arvia — Design System Compiler";
export const DEFAULT_DESCRIPTION =
  "The CSS you already love — supercharged with variants, slots, tokens, and theming. Compiles to plain CSS and typed APIs with zero runtime.";
export const DEFAULT_OG_IMAGE = `${SITE_URL}/og.png`;

function ensureMeta(attr: "name" | "property", key: string, content: string): void {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function ensureLink(rel: string, href: string): void {
  let el = document.head.querySelector(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", rel);
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
}

export interface PageMetaOptions {
  /** Absolute path for og:url / canonical (defaults to location.pathname). */
  path?: string;
  /** Absolute image URL (defaults to site OG image). */
  image?: string;
}

/** Sets document title, description, Open Graph, and Twitter card tags. */
export function usePageMeta(title?: string, description?: string, options: PageMetaOptions = {}) {
  useEffect(() => {
    const pageTitle = title ? `${title} — Arvia` : DEFAULT_TITLE;
    const desc = description ?? DEFAULT_DESCRIPTION;
    const path = options.path ?? `${window.location.pathname}${window.location.search}`;
    const url = `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
    const image = options.image ?? DEFAULT_OG_IMAGE;

    document.title = pageTitle;

    ensureMeta("name", "description", desc);

    ensureMeta("property", "og:type", "website");
    ensureMeta("property", "og:site_name", "Arvia");
    ensureMeta("property", "og:title", pageTitle);
    ensureMeta("property", "og:description", desc);
    ensureMeta("property", "og:url", url);
    ensureMeta("property", "og:image", image);
    ensureMeta("property", "og:image:width", "1200");
    ensureMeta("property", "og:image:height", "630");

    ensureMeta("name", "twitter:card", "summary_large_image");
    ensureMeta("name", "twitter:title", pageTitle);
    ensureMeta("name", "twitter:description", desc);
    ensureMeta("name", "twitter:image", image);

    ensureLink("canonical", url);
  }, [title, description, options.path, options.image]);
}
