import { useEffect, type MouseEvent, type ReactNode } from "react";
import { Prose } from "../layout.arv";
import { headingId } from "../../lib/doc-heading";
import { headingText, renderProse } from "../../lib/render-prose";
import { useRegisterDocHeading } from "./DocHeadingContext";

async function copyHeadingLink(id: string) {
  const absolute = `${window.location.origin}${window.location.pathname}${window.location.search}#${id}`;
  try {
    await navigator.clipboard.writeText(absolute);
  } catch {
    // fall through — still update the hash below
  }
}

function HeadingAnchor(props: { id: string; className: string }) {
  function onClick(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    void copyHeadingLink(props.id).then(() => {
      history.replaceState(null, "", `#${props.id}`);
    });
  }

  return (
    <a
      href={`#${props.id}`}
      className={props.className}
      data-heading-anchor=""
      aria-label={headingText(<fbt desc="Copy link to this heading">{"Copy link to section"}</fbt>)}
      onClick={onClick}
    >
      #
    </a>
  );
}

export function DocH2(props: { children: ReactNode }) {
  const p = Prose();
  const text = headingText(props.children);
  const id = headingId(text);
  const register = useRegisterDocHeading();

  useEffect(() => register({ id, text, level: 2 }), [id, text, register]);

  return (
    <h2 id={id} className={p.h2}>
      <HeadingAnchor id={id} className={p.anchor} />
      {renderProse(props.children)}
    </h2>
  );
}
