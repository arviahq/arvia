import demoBadgeSource from "./components/demo-badge.arv?raw";
import demoButtonSource from "./components/demo-button.arv?raw";
import demoCardSource from "./components/demo-card.arv?raw";
import demoCardApp from "./components/demo-card.app.txt?raw";
import demoCardAppVue from "./components/demo-card.app.vue.txt?raw";
import demoPulseSource from "./components/demo-pulse.arv?raw";
import demoPulseApp from "./components/demo-pulse.app.txt?raw";
import demoPulseAppVue from "./components/demo-pulse.app.vue.txt?raw";
import demoStackSource from "./components/demo-stack.arv?raw";
import demoStackApp from "./components/demo-stack.app.txt?raw";
import demoStackAppVue from "./components/demo-stack.app.vue.txt?raw";
import demoTextSource from "./components/demo-text.arv?raw";
import showcaseAlertSource from "./components/showcase-alert.arv?raw";
import showcaseAlertApp from "./components/showcase-alert.app.txt?raw";
import showcaseAlertAppVue from "./components/showcase-alert.app.vue.txt?raw";
import showcaseCartSource from "./components/showcase-cart.arv?raw";
import showcaseCartApp from "./components/showcase-cart.app.txt?raw";
import showcaseCartAppVue from "./components/showcase-cart.app.vue.txt?raw";
import showcaseConfirmSource from "./components/showcase-confirm.arv?raw";
import showcaseConfirmApp from "./components/showcase-confirm.app.txt?raw";
import showcaseConfirmAppVue from "./components/showcase-confirm.app.vue.txt?raw";
import showcaseFormFieldSource from "./components/showcase-form-field.arv?raw";
import showcaseFormFieldApp from "./components/showcase-form-field.app.txt?raw";
import showcaseFormFieldAppVue from "./components/showcase-form-field.app.vue.txt?raw";
import showcaseHeaderSource from "./components/showcase-header.arv?raw";
import showcaseHeaderApp from "./components/showcase-header.app.txt?raw";
import showcaseHeaderAppVue from "./components/showcase-header.app.vue.txt?raw";
import showcasePricingSource from "./components/showcase-pricing.arv?raw";
import showcasePricingApp from "./components/showcase-pricing.app.txt?raw";
import showcasePricingAppVue from "./components/showcase-pricing.app.vue.txt?raw";
import showcaseProductCardSource from "./components/showcase-product-card.arv?raw";
import showcaseProductCardApp from "./components/showcase-product-card.app.txt?raw";
import showcaseProductCardAppVue from "./components/showcase-product-card.app.vue.txt?raw";
import showcaseTodoSource from "./components/showcase-todo.arv?raw";
import showcaseTodoApp from "./components/showcase-todo.app.txt?raw";
import showcaseTodoAppVue from "./components/showcase-todo.app.vue.txt?raw";
import { getEditorTemplates } from "./editor/templates";
import { getRecipes } from "./recipes/index";
import type { PlaygroundTemplateGroup } from "../components/Playground";

/** Every demo on the site, loadable into the playground editor. */
export function getTemplateGroups(): PlaygroundTemplateGroup[] {
  return [
    {
      label: <fbt desc="Playground template group label">{"Examples"}</fbt>,
      items: [
        {
          id: "showcase-confirm",
          label: <fbt desc="Playground showcase label">{"Confirm dialog"}</fbt>,
          source: showcaseConfirmSource,
          app: showcaseConfirmApp,
          appVue: showcaseConfirmAppVue,
        },
        {
          id: "showcase-form-field",
          label: <fbt desc="Playground showcase label">{"Form field"}</fbt>,
          source: showcaseFormFieldSource,
          app: showcaseFormFieldApp,
          appVue: showcaseFormFieldAppVue,
        },
        {
          id: "showcase-alert",
          label: <fbt desc="Playground showcase label">{"Alert"}</fbt>,
          source: showcaseAlertSource,
          app: showcaseAlertApp,
          appVue: showcaseAlertAppVue,
        },
        {
          id: "showcase-product-card",
          label: <fbt desc="Playground showcase label">{"Product card"}</fbt>,
          source: showcaseProductCardSource,
          app: showcaseProductCardApp,
          appVue: showcaseProductCardAppVue,
        },
        {
          id: "showcase-cart",
          label: <fbt desc="Playground showcase label">{"Shopping cart"}</fbt>,
          source: showcaseCartSource,
          app: showcaseCartApp,
          appVue: showcaseCartAppVue,
        },
        {
          id: "showcase-todo",
          label: <fbt desc="Playground showcase label">{"Todo list"}</fbt>,
          source: showcaseTodoSource,
          app: showcaseTodoApp,
          appVue: showcaseTodoAppVue,
        },
        {
          id: "showcase-pricing",
          label: <fbt desc="Playground showcase label">{"Pricing cards"}</fbt>,
          source: showcasePricingSource,
          app: showcasePricingApp,
          appVue: showcasePricingAppVue,
        },
        {
          id: "showcase-header",
          label: <fbt desc="Playground showcase label">{"Site header"}</fbt>,
          source: showcaseHeaderSource,
          app: showcaseHeaderApp,
          appVue: showcaseHeaderAppVue,
        },
      ],
    },
    {
      label: <fbt desc="Playground template group label">{"Language recipes"}</fbt>,
      items: getRecipes().map((r) => ({
        id: `recipe-${r.id}`,
        label: r.title,
        source: r.source,
        app: r.app,
      })),
    },
    {
      label: <fbt desc="Playground template group label">{"Atoms"}</fbt>,
      items: [
        {
          id: "demo-button",
          label: <fbt desc="Playground demo component label">{"Button"}</fbt>,
          source: demoButtonSource,
        },
        {
          id: "demo-badge",
          label: <fbt desc="Playground demo component label">{"Badge"}</fbt>,
          source: demoBadgeSource,
        },
        {
          id: "demo-card",
          label: <fbt desc="Playground demo component label">{"Card"}</fbt>,
          source: demoCardSource,
          app: demoCardApp,
          appVue: demoCardAppVue,
        },
        {
          id: "demo-text",
          label: <fbt desc="Playground demo component label">{"Text"}</fbt>,
          source: demoTextSource,
        },
        {
          id: "demo-stack",
          label: <fbt desc="Playground demo component label">{"Stack"}</fbt>,
          source: demoStackSource,
          app: demoStackApp,
          appVue: demoStackAppVue,
        },
        {
          id: "demo-pulse",
          label: <fbt desc="Playground demo component label">{"Pulse"}</fbt>,
          source: demoPulseSource,
          app: demoPulseApp,
          appVue: demoPulseAppVue,
        },
      ],
    },
    {
      label: <fbt desc="Playground template group label">{"Starters"}</fbt>,
      items: getEditorTemplates().map((t) => ({
        id: `starter-${t.id}`,
        label: t.label,
        source: t.source,
        app: t.app,
      })),
    },
  ];
}
