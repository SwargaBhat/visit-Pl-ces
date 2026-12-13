"use client";

import { useState } from "react";
import { useT } from "@/components/i18n/language-provider";

type QuoteState =
  | { status: "idle" }
  | { status: "loading" }
  | {
      status: "done";
      quote: string;
      author: string;
      note: string;
    }
  | { status: "error"; message: string };

/**
 * "Show me a quote" button: checks the Gemini connection end to end.
 * The browser only talks to our own /api/quote route; the API key stays
 * on the server.
 */
export function QuoteButton() {
  const [state, setState] = useState<QuoteState>({ status: "idle" });
  const { t, tMaybe, lang } = useT();

  async function showQuote() {
    setState({ status: "loading" });
    try {
      const res = await fetch("/api/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language: lang }),
      });
      // A server error page (e.g. a timeout) isn't JSON: treat it as a general error,
      // not as "offline".
      const data = await res.json().catch(() => ({}));
      if (
        !res.ok ||
        typeof data.quote !== "string" ||
        typeof data.author !== "string" ||
        typeof data.note !== "string"
      ) {
        setState({
          status: "error",
          message: data.error ?? "common.error",
        });
        return;
      }
      setState({
        status: "done",
        quote: data.quote,
        author: data.author,
        note: data.note,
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
        onClick={showQuote}
        disabled={state.status === "loading"}
        className="rounded-full bg-amber-300 px-6 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200 disabled:cursor-wait disabled:opacity-70"
      >
        {state.status === "loading" ? t("common.thinking") : t("quote.button")}
      </button>

      <div aria-live="polite" className="w-full">
        {state.status === "done" && (
          <figure className="rounded-xl border border-white/15 bg-slate-950/40 p-4 text-left backdrop-blur-sm">
            <blockquote className="text-white/90 italic">
              “{state.quote}”
            </blockquote>
            <p className="mt-1 text-sm text-white/70">
              — {state.author}{" "}
              <span className="text-xs text-white/40">
                {t("page.inEnglish")}
              </span>
            </p>
            <p className="mt-3 text-sm text-amber-200/90">✨ {state.note}</p>
            <figcaption className="mt-2 text-xs text-emerald-300">
              {t("quote.connected")}
            </figcaption>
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
