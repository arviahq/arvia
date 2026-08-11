import { Link } from "@tanstack/react-router";
import { appLink } from "../../lib/router-links";
import { Button } from "../button.arv";
import { Hero, HeroShell } from "../layout.arv";
import { Link as StyledLink } from "../link.arv";
import { HeroBackground } from "../HeroBackground";

export function SiteHero() {
  const shell = HeroShell();
  const hero = Hero();
  return (
    <div className={shell.root}>
      <div className={shell.backdrop}>
        <HeroBackground />
      </div>
      <section className={shell.content + " " + hero.root}>
        <p className={hero.brand}>Arvia</p>
        <h1 className={hero.title}>
          <fbt desc="Hero headline">{"Design systems deserve their own language."}</fbt>
        </h1>
        <p className={hero.subtitle}>
          <fbt desc="Hero subtitle">
            {
              "Write tokens, variants, and slots in .arv — compile to plain CSS and typed APIs with zero runtime."
            }
          </fbt>
        </p>
        <div className={hero.actions}>
          <Link {...appLink("/docs/quick-start")} className={Button({ tone: "primary" }).root}>
            <fbt desc="Primary hero call to action">{"Get started"}</fbt>
          </Link>
          <Link {...appLink("/playground")} className={Button({ tone: "surface" }).root}>
            <fbt desc="Secondary hero call to action">{"Open playground"}</fbt>
          </Link>
        </div>
        <p className={hero.frameworks}>
          <fbt desc="Label before supported framework links">{"Works with"}</fbt>{" "}
          <Link {...appLink("/docs/react")} className={StyledLink({ tone: "accent" }).root}>
            React
          </Link>
          {" · "}
          <Link {...appLink("/docs/preact")} className={StyledLink({ tone: "accent" }).root}>
            Preact
          </Link>
          {" · "}
          <Link {...appLink("/docs/vue")} className={StyledLink({ tone: "accent" }).root}>
            Vue
          </Link>
        </p>
      </section>
    </div>
  );
}
