import { compile, type ThemeEnv } from "@arviahq/compiler";
import themeSource from "../theme.arv?raw";

/** The site theme source, used as the editable / virtual `theme.arv` in the
 *  playground (demos `import { … } from "./theme.arv"`). */
export const defaultThemeSource = themeSource;

let cached: { env: ThemeEnv; css: string } | null = null;

/** Compile the site theme once for its CSS (custom properties, keyframes,
 *  globals) injected into playground previews. */
function bootstrap() {
  if (!cached) {
    const result = compile(themeSource, {
      filename: "theme.arv",
      sharedEnvFile: true,
    });
    cached = { env: result.env, css: result.css ?? "" };
  }
  return cached;
}

/**
 * The theme CSS from the in-browser compile. The preview must inject this
 * rather than rely on the site's global CSS: keyframes and custom properties
 * come from this compile, while App.arv only emits component rules.
 */
export function getThemeCss(): string {
  return bootstrap().css;
}
