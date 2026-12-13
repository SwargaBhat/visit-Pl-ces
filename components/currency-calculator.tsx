"use client";

import { useState } from "react";
import { useT } from "@/components/i18n/language-provider";
import { useSavedPlan } from "@/components/saved-plan";
import { useRates } from "@/components/use-rates";
import { convert } from "@/lib/currency";
import { CURRENCIES, type Currency } from "@/lib/itinerary";
import { currencySymbol, formatMoney } from "@/lib/money";
import { parseWholeNumber } from "@/lib/parse";

const fieldClass =
  "w-full rounded-lg border border-white/20 bg-slate-900/70 px-3 py-2 text-sm text-white placeholder:text-white/40 focus:border-amber-300 focus:outline-none";

/** Convert any amount between the app's 10 currencies at today's rates. */
export function CurrencyCalculator() {
  const { t, lang } = useT();
  const ratesState = useRates();
  const saved = useSavedPlan();
  const [amount, setAmount] = useState("100");
  // null = not chosen yet: start from the plan's currency, if there is one.
  const [fromChoice, setFrom] = useState<Currency | null>(null);
  const [toChoice, setTo] = useState<Currency | null>(null);

  const from = fromChoice ?? saved?.trip.currency ?? "USD";
  const to = toChoice ?? (from === "EUR" ? "USD" : "EUR");

  function swap() {
    setFrom(to);
    setTo(from);
  }

  const ready = ratesState.status === "ready";
  const value = parseWholeNumber(amount);
  const result = ready
    ? convert(value, from, to, ratesState.rates.rates)
    : Number.NaN;
  const rate = ready
    ? convert(1, from, to, ratesState.rates.rates)
    : Number.NaN;

  const currencyOptions = CURRENCIES.map((c) => (
    <option key={c} value={c}>
      {c} ({currencySymbol(c, lang)})
    </option>
  ));

  return (
    <section
      aria-labelledby="fx-heading"
      className="mt-16 rounded-xl border border-white/15 bg-slate-950/40 p-5 text-left backdrop-blur-sm"
    >
      <h2 id="fx-heading" className="text-xl font-semibold text-white">
        {t("fx.heading")}
      </h2>

      <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-end">
        <div className="sm:col-span-3">
          <label
            htmlFor="fx-amount"
            className="mb-1 block text-sm font-medium text-white/85"
          >
            {t("fx.amount")}
          </label>
          <input
            id="fx-amount"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className={fieldClass}
          />
        </div>
        <div>
          <label
            htmlFor="fx-from"
            className="mb-1 block text-sm font-medium text-white/85"
          >
            {t("fx.from")}
          </label>
          <select
            id="fx-from"
            value={from}
            onChange={(e) => setFrom(e.target.value as Currency)}
            className={fieldClass}
          >
            {currencyOptions}
          </select>
        </div>
        <button
          type="button"
          onClick={swap}
          aria-label={t("fx.swap")}
          title={t("fx.swap")}
          className="justify-self-center rounded-full border border-white/25 bg-white/10 px-3 py-2 text-white transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200"
        >
          <span aria-hidden="true">⇄</span>
        </button>
        <div>
          <label
            htmlFor="fx-to"
            className="mb-1 block text-sm font-medium text-white/85"
          >
            {t("fx.to")}
          </label>
          <select
            id="fx-to"
            value={to}
            onChange={(e) => setTo(e.target.value as Currency)}
            className={fieldClass}
          >
            {currencyOptions}
          </select>
        </div>
      </div>

      <output
        htmlFor="fx-amount fx-from fx-to"
        aria-live="polite"
        className="mt-4 block rounded-lg bg-white/5 px-4 py-3"
      >
        {ratesState.status === "loading" && (
          <span className="text-sm text-white/70">{t("fx.loading")}</span>
        )}
        {ratesState.status === "unavailable" && (
          <span className="text-sm text-rose-200">{t("fx.unavailable")}</span>
        )}
        {ready && (
          <>
            <span className="block text-2xl font-semibold text-amber-300">
              {Number.isFinite(result)
                ? formatMoney(result, to, lang, Math.abs(result) < 100 ? 2 : 0)
                : "—"}
            </span>
            <span className="mt-1 block text-sm text-white/75">
              {t("fx.rate", {
                from,
                to,
                rate: rate.toLocaleString(lang, {
                  maximumSignificantDigits: 4,
                }),
              })}
            </span>
          </>
        )}
      </output>

      {ready && (
        <p className="mt-3 text-xs text-white/55">
          {t("fx.updated", {
            date: new Intl.DateTimeFormat(lang, { dateStyle: "medium" }).format(
              new Date(ratesState.rates.updated),
            ),
          })}{" "}
          ·{" "}
          <a
            href="https://www.exchangerate-api.com"
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-white/30 underline-offset-2 hover:text-white/80"
          >
            {t("fx.credit")}
          </a>
          <br />
          {t("fx.note")}
        </p>
      )}
    </section>
  );
}
