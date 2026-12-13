"use client";

import { useState } from "react";
import { useT } from "@/components/i18n/language-provider";

type JokeState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "done"; setup: string; punchline: string }
  | { status: "error"; message: string };

/**
 * "Tell me a joke" button: shows a random joke from our own /api/joke
 * route, which reads data/jokes.json. No AI involved.
 */
export function JokeButton() {
  const [state, setState] = useState<JokeState>({ status: "idle" });
  const { t, tMaybe } = useT();

  async function tellJoke() {
    setState({ status: "loading" });
    try {
      const res = await fetch("/api/joke", { method: "POST" });
      // A server error page (e.g. a timeout) isn't JSON: treat it as a general error,
      // not as "offline".
      const data = await res.json().catch(() => ({}));
      if (
        !res.ok ||
        typeof data.setup !== "string" ||
        typeof data.punchline !== "string"
      ) {
        setState({
          status: "error",
          message: data.error ?? "common.error",
        });
        return;
      }
      setState({
        status: "done",
        setup: data.setup,
        punchline: data.punchline,
      });
    } catch {
      setState({
        status: "error",
        message: "common.offline",
      });
    }
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <button
        type="button"
        onClick={tellJoke}
        disabled={state.status === "loading"}
        className="rounded-full bg-amber-300 px-6 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200 disabled:cursor-wait disabled:opacity-70"
      >
        {state.status === "loading" ? t("common.thinking") : t("joke.button")}
      </button>

      <div aria-live="polite" className="w-full">
        {state.status === "done" && (
          <figure className="rounded-xl border border-white/15 bg-slate-950/40 p-4 text-left backdrop-blur-sm">
            <p className="text-white/90">{state.setup}</p>
            <p className="mt-2 font-semibold text-amber-200">
              {state.punchline}
            </p>
            <p className="mt-2 text-xs text-white/40">{t("page.inEnglish")}</p>
          </figure>
        )}
        {state.status === "error" && (
          <p className="rounded-xl border border-rose-300/30 bg-rose-950/50 p-4 text-left text-sm text-rose-100 backdrop-blur-sm">
            {tMaybe(state.message)}
          </p>
        )}
      </div>
    </div>
  );
}
