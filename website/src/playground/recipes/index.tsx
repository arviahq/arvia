import compoundSource from "./compound.arv?raw";
import compoundApp from "./apps/compound.app.txt?raw";
import containerSource from "./container.arv?raw";
import containerApp from "./apps/container.app.txt?raw";
import cssSource from "./css.arv?raw";
import cssApp from "./apps/css.app.txt?raw";
import implicitRootSource from "./implicit-root.arv?raw";
import implicitRootApp from "./apps/implicit-root.app.txt?raw";
import keyframesSource from "./keyframes.arv?raw";
import keyframesApp from "./apps/keyframes.app.txt?raw";
import localTokensSource from "./local-tokens.arv?raw";
import localTokensApp from "./apps/local-tokens.app.txt?raw";
import recipeNestedSource from "./recipe-nested.arv?raw";
import recipeNestedApp from "./apps/recipe-nested.app.txt?raw";
import responsiveSource from "./responsive.arv?raw";
import responsiveApp from "./apps/responsive.app.txt?raw";
import slotsSource from "./slots.arv?raw";
import slotsApp from "./apps/slots.app.txt?raw";
import statesSource from "./states.arv?raw";
import statesApp from "./apps/states.app.txt?raw";
import styleDeclSource from "./style-decl.arv?raw";
import styleDeclApp from "./apps/style-decl.app.txt?raw";
import tokensSource from "./tokens.arv?raw";
import tokensApp from "./apps/tokens.app.txt?raw";
import useRecipeSource from "./use-recipe.arv?raw";
import useRecipeApp from "./apps/use-recipe.app.txt?raw";
import variantsSource from "./variants.arv?raw";
import variantsApp from "./apps/variants.app.txt?raw";
import type { ReactNode } from "react";

export type RecipeEntry = {
  id: string;
  file: string;
  title: ReactNode;
  source: string;
  app?: string;
};

export function getRecipes(): RecipeEntry[] {
  return [
    {
      id: "tokens",
      file: "tokens.arv",
      title: <fbt desc="Playground recipe title">{"Theme tokens"}</fbt>,
      source: tokensSource,
      app: tokensApp,
    },
    {
      id: "implicit-root",
      file: "implicit-root.arv",
      title: <fbt desc="Playground recipe title">{"Implicit root slot"}</fbt>,
      source: implicitRootSource,
      app: implicitRootApp,
    },
    {
      id: "slots",
      file: "slots.arv",
      title: <fbt desc="Playground recipe title">{"Slots"}</fbt>,
      source: slotsSource,
      app: slotsApp,
    },
    {
      id: "variants",
      file: "variants.arv",
      title: <fbt desc="Playground recipe title">{"Variants (inline defaults)"}</fbt>,
      source: variantsSource,
      app: variantsApp,
    },
    {
      id: "compound",
      file: "compound.arv",
      title: <fbt desc="Playground recipe title">{"when compounds"}</fbt>,
      source: compoundSource,
      app: compoundApp,
    },
    {
      id: "states",
      file: "states.arv",
      title: <fbt desc="Playground recipe title">{"Pseudo states"}</fbt>,
      source: statesSource,
      app: statesApp,
    },
    {
      id: "use-recipe",
      file: "use-recipe.arv",
      title: <fbt desc="Playground recipe title">{"composes"}</fbt>,
      source: useRecipeSource,
      app: useRecipeApp,
    },
    {
      id: "recipe-nested",
      file: "recipe-nested.arv",
      title: <fbt desc="Playground recipe title">{"Nested composes"}</fbt>,
      source: recipeNestedSource,
      app: recipeNestedApp,
    },
    {
      id: "keyframes",
      file: "keyframes.arv",
      title: <fbt desc="Playground recipe title">{"Keyframes"}</fbt>,
      source: keyframesSource,
      app: keyframesApp,
    },
    {
      id: "style-decl",
      file: "style-decl.arv",
      title: <fbt desc="Playground recipe title">{"Styles (exported class)"}</fbt>,
      source: styleDeclSource,
      app: styleDeclApp,
    },
    {
      id: "local-tokens",
      file: "local-tokens.arv",
      title: <fbt desc="Playground recipe title">{"Local tokens"}</fbt>,
      source: localTokensSource,
      app: localTokensApp,
    },
    {
      id: "css",
      file: "css.arv",
      title: <fbt desc="Playground recipe title">{"CSS & at-rules"}</fbt>,
      source: cssSource,
      app: cssApp,
    },
    {
      id: "responsive",
      file: "responsive.arv",
      title: <fbt desc="Playground recipe title">{"Responsive"}</fbt>,
      source: responsiveSource,
      app: responsiveApp,
    },
    {
      id: "container",
      file: "container.arv",
      title: <fbt desc="Playground recipe title">{"Container queries"}</fbt>,
      source: containerSource,
      app: containerApp,
    },
  ];
}
