import type { ErrorComponentProps } from "@tanstack/react-router";
import { Link } from "@tanstack/react-router";
import { appLink } from "../lib/router-links";
import { Button } from "./button.arv";
import { RouteErrorScreen } from "./layout.arv";

export function RouteError({ error, reset }: ErrorComponentProps) {
  const screen = RouteErrorScreen();
  const message =
    error instanceof Error
      ? error.message
      : typeof error === "string"
        ? error
        : "An unexpected error occurred.";

  return (
    <div className={screen.root} role="alert">
      <div className={screen.panel}>
        <Link {...appLink("/")} className={screen.brand}>
          <img src="/logo.svg" alt="" width={28} height={28} aria-hidden />
          Arvia
        </Link>
        <h1 className={screen.title}>
          <fbt desc="Route error page title">{"Something broke."}</fbt>
        </h1>
        <p className={screen.body}>
          <fbt desc="Route error page body">
            {"This page hit an unexpected error. You can retry, or head back home."}
          </fbt>
        </p>
        <div className={screen.actions}>
          <button type="button" className={Button({ tone: "primary" }).root} onClick={reset}>
            <fbt desc="Route error retry button">{"Try again"}</fbt>
          </button>
          <Link {...appLink("/")} className={Button({ tone: "surface" }).root}>
            <fbt desc="Route error home button">{"Go home"}</fbt>
          </Link>
        </div>
        {import.meta.env.DEV ? <pre className={screen.detail}>{message}</pre> : null}
      </div>
    </div>
  );
}
