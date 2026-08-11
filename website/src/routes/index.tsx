import { createFileRoute } from "@tanstack/react-router";
import { HomePillars } from "../components/site/HomePillars";
import { SiteHero } from "../components/site/SiteHero";
import { Playground } from "../components/Playground";
import { HomeStage } from "../components/layout.arv";
import { usePageMeta } from "../page-meta";

export const Route = createFileRoute("/")({
  component: HomeRoute,
});

function HomeRoute() {
  const stage = HomeStage();
  usePageMeta();
  return (
    <div>
      <SiteHero />
      <div className={stage.root} aria-label="Live compiler">
        <Playground height={320} />
      </div>
      <HomePillars />
    </div>
  );
}
