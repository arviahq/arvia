import buttonSource from "../starters/button.arv?raw";
import buttonApp from "../starters/button.app.txt?raw";
import badgeSource from "../starters/badge.arv?raw";
import badgeApp from "../starters/badge.app.txt?raw";
import variantsSource from "../starters/variants.arv?raw";
import variantsApp from "../starters/variants.app.txt?raw";
import slotsSource from "../starters/slots.arv?raw";
import slotsApp from "../starters/slots.app.txt?raw";
import responsiveSource from "../starters/responsive.arv?raw";
import responsiveApp from "../starters/responsive.app.txt?raw";
import type { ReactNode } from "react";

export type EditorTemplate = {
  id: string;
  label: ReactNode;
  source: string;
  app?: string;
};

export function getEditorTemplates(): EditorTemplate[] {
  return [
    {
      id: "button",
      label: <fbt desc="Playground starter template label">{"Button"}</fbt>,
      source: buttonSource,
      app: buttonApp,
    },
    {
      id: "badge",
      label: <fbt desc="Playground starter template label">{"Badge"}</fbt>,
      source: badgeSource,
      app: badgeApp,
    },
    {
      id: "variants",
      label: <fbt desc="Playground starter template label">{"Variants"}</fbt>,
      source: variantsSource,
      app: variantsApp,
    },
    {
      id: "slots",
      label: <fbt desc="Playground starter template label">{"Slots"}</fbt>,
      source: slotsSource,
      app: slotsApp,
    },
    {
      id: "responsive",
      label: <fbt desc="Playground starter template label">{"Responsive"}</fbt>,
      source: responsiveSource,
      app: responsiveApp,
    },
  ];
}

export function getDefaultTemplate(): EditorTemplate {
  return getEditorTemplates()[0]!;
}
