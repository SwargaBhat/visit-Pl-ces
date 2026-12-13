"use client";

import { useEffect, useState } from "react";
import { useT } from "@/components/i18n/language-provider";
import type { Currency, Itinerary } from "@/lib/itinerary";
import { formatMoney } from "@/lib/money";

type CopyState = "idle" | "copied" | "failed";

/** "📋 Copy plan": the whole plan as plain text, ready for a chat app or email. */
export function CopyPlanButton({
  itinerary,
  currency,
}: {
  itinerary: Itinerary;
  currency: Currency;
}) {
  const { t, lang } = useT();
  const [state, setState] = useState<CopyState>("idle");

  // "✓ Copied" goes back to the button label after a moment.
  useEffect(() => {
    if (state !== "copied") return;
    const timer = setTimeout(() => setState("idle"), 2000);
    return () => clearTimeout(timer);
  }, [state]);

  function asText() {
    const money = (n: number) => formatMoney(n, currency, lang);
    const lines = [itinerary.tripTitle, itinerary.summary, ""];
    for (const day of itinerary.days) {
      lines.push(
        `${t("day.title", { n: day.day })} · ${day.city}: ${day.theme}`,
      );
      if (day.travel) {
        lines.push(
          `${day.travel.mode}: ${day.travel.from} → ${day.travel.to} · ${t("day.hours", { hours: day.travel.hours })} ${t("day.estimate")}`,
        );
      }
      lines.push(
        `${t("day.morning")}: ${day.morning}`,
        `${t("day.afternoon")}: ${day.afternoon}`,
        `${t("day.evening")}: ${day.evening}`,
        `≈ ${money(day.estCost.min)}–${money(day.estCost.max)} ${t("day.costNote")}`,
        "",
      );
    }
    if (itinerary.tips.length > 0) {
      lines.push(t("trip.tips"), ...itinerary.tips.map((tip) => `- ${tip}`));
    }
    return lines.join("\n").trim();
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(asText());
      setState("copied");
    } catch {
      setState("failed"); // blocked by the browser, or no clipboard access
    }
  }

  return (
    <span className="inline-flex flex-col items-center gap-1">
      <button
        type="button"
        onClick={copy}
        className="rounded-full border border-white/25 bg-white/10 px-4 py-1.5 text-sm text-white/90 transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200"
      >
        {state === "copied" ? t("plan.copied") : t("plan.copy")}
      </button>
      <span role="status" className="text-xs text-rose-200">
        {state === "failed" ? t("plan.copyFailed") : ""}
      </span>
    </span>
  );
}
