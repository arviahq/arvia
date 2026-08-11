import { Link } from "@tanstack/react-router";
import { appLink } from "../../lib/router-links";
import { HomeSection } from "../layout.arv";
import { Link as StyledLink } from "../link.arv";

/** Editorial homepage pillars — one job per section, no cards. */
export function HomePillars() {
  const sections = [
    {
      title: <fbt desc="Home pillar title — compile">{"Compile-time CSS"}</fbt>,
      body: (
        <fbt desc="Home pillar body — compile">
          {
            "Styles resolve at build time. No style engine in the browser — just hashed classes and the CSS you already ship."
          }
        </fbt>
      ),
    },
    {
      title: <fbt desc="Home pillar title — typed">{"Typed variants end to end"}</fbt>,
      body: (
        <fbt desc="Home pillar body — typed">
          {
            "Every variant arm becomes a TypeScript prop. Invalid combinations fail in the editor, not in production."
          }
        </fbt>
      ),
    },
    {
      title: <fbt desc="Home pillar title — self">{"Self-styling by design"}</fbt>,
      body: (
        <>
          <fbt desc="Home pillar body — self">
            {
              "A style only ever styles the element it’s on. Cross-element state uses context refs and composition — not descendant selectors."
            }
          </fbt>{" "}
          <Link
            {...appLink("/docs/thinking-in-arvia")}
            className={StyledLink({ tone: "accent" }).root}
          >
            <fbt desc="Home pillar link — thinking">{"Read the model"}</fbt>
          </Link>
        </>
      ),
    },
  ];

  return (
    <>
      {sections.map((section, i) => {
        const s = HomeSection();
        return (
          <section key={i} className={s.root}>
            <h2 className={s.title}>{section.title}</h2>
            <p className={s.body}>{section.body}</p>
          </section>
        );
      })}
    </>
  );
}
