"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { z } from "zod";
import { CopyPlanButton } from "@/components/copy-plan-button";
import { DayCard } from "@/components/day-card";
import { useT } from "@/components/i18n/language-provider";
import {
  clearSavedPlan,
  savePlan,
  useSavedPlan,
} from "@/components/saved-plan";
import { TripChat } from "@/components/trip-chat";
import { useRates } from "@/components/use-rates";
import {
  CURRENCIES,
  Itinerary,
  MAX_DAYS,
  MONTHS,
  TripRequest,
  type Currency,
} from "@/lib/itinerary";
import { currencySymbol } from "@/lib/money";
import { parseWholeNumber } from "@/lib/parse";

type Field = Exclude<keyof TripRequest, "language">;
type FieldErrors = Partial<Record<Field, string[]>>;

type Result =
  | { status: "idle" }
  | { status: "loading" }
  | {
      status: "done";
      itinerary: Itinerary;
      trip: TripRequest; // what the plan was made from: currency, and the chat
      planId: number;
    }
  | { status: "error"; message: string };

const initialValues: Record<Field, string> = {
  startCity: "", // no default: a wrong starting city is an easy mistake to miss
  destination: "",
  month: "",
  days: "",
  travelers: "",
  currency: "USD",
  budget: "",
  interests: "",
};

// Example budgets only where we already had one, so we don't imply exchange rates.
const EXAMPLE_BUDGET: Record<string, string | undefined> = {
  USD: "1800",
  INR: "150000",
};

// Top to bottom, so the cursor goes to the first mistake on the page.
const FIELD_ORDER: Field[] = [
  "startCity",
  "destination",
  "month",
  "days",
  "travelers",
  "currency",
  "budget",
  "interests",
];

/** Put the cursor in the first field that needs fixing. */
function focusFirstError(errors: FieldErrors) {
  const first = FIELD_ORDER.find((field) => errors[field]?.length);
  if (first) document.getElementById(first)?.focus();
}

/**
 * The trip form and its result. Talks only to our own POST /api/plan;
 * the API key stays on the server.
 */
export function TripForm() {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [result, setResult] = useState<Result>({ status: "idle" });
  const planCount = useRef(0); // each new plan gets a fresh chat
  const saved = useSavedPlan(); // the last plan, after a refresh
  const { t, tMaybe, lang } = useT();

  // Month names in the chosen language; the value sent to the server stays English.
  const monthName = (index: number) =>
    new Intl.DateTimeFormat(lang, { month: "long" }).format(
      new Date(2026, index, 1),
    );

  function update(field: Field, value: string) {
    setValues((v) => ({ ...v, [field]: value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const parsed = TripRequest.safeParse({
      ...values,
      days: parseWholeNumber(values.days),
      budget: parseWholeNumber(values.budget),
      language: lang,
    });
    if (!parsed.success) {
      const fieldErrors = z.flattenError(parsed.error).fieldErrors;
      setErrors(fieldErrors);
      focusFirstError(fieldErrors);
      return; // no AI call until the form is valid
    }

    setErrors({});
    setResult({ status: "loading" });
    try {
      const res = await fetch("/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      // A server error page (e.g. a timeout) isn't JSON: treat it as a general error,
      // not as "offline".
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.fieldErrors) {
          setErrors(data.fieldErrors);
          focusFirstError(data.fieldErrors);
        }
        setResult({
          status: "error",
          message: data.error ?? "common.error",
        });
        return;
      }
      const itinerary = Itinerary.safeParse(data.itinerary);
      if (!itinerary.success) {
        setResult({
          status: "error",
          message: "trip.readError",
        });
        return;
      }
      setResult({
        status: "done",
        itinerary: itinerary.data,
        trip: parsed.data,
        planId: ++planCount.current,
      });
      savePlan({ trip: parsed.data, itinerary: itinerary.data });
    } catch {
      setResult({
        status: "error",
        message: "common.offline",
      });
    }
  }

  const loading = result.status === "loading";

  // A fresh plan, or else the saved one (only when nothing else is showing).
  const shown =
    result.status === "done"
      ? { ...result, restored: false }
      : result.status === "idle" && saved
        ? { ...saved, planId: 0, restored: true }
        : null;

  function clearPlan() {
    clearSavedPlan();
    setResult({ status: "idle" });
    document.getElementById("plan-heading")?.scrollIntoView({ block: "start" });
  }

  return (
    <section aria-labelledby="plan-heading" className="mt-12 text-left">
      <h2
        id="plan-heading"
        className="text-center text-2xl font-semibold text-white"
      >
        {t("trip.heading")}
      </h2>

      <form
        onSubmit={onSubmit}
        noValidate
        className="mt-6 grid gap-4 rounded-xl border border-white/15 bg-slate-950/40 p-5 backdrop-blur-sm sm:grid-cols-2"
      >
        <TextField
          id="startCity"
          label={t("trip.startCity")}
          placeholder={t("trip.startCityPlaceholder")}
          autoComplete="address-level2"
          value={values.startCity}
          onChange={update}
          errors={errors.startCity}
        />
        <TextField
          id="destination"
          label={t("trip.destination")}
          placeholder={t("trip.destinationPlaceholder")}
          value={values.destination}
          onChange={update}
          errors={errors.destination}
        />

        <FieldShell id="month" label={t("trip.month")} errors={errors.month}>
          <select
            id="month"
            value={values.month}
            onChange={(e) => update("month", e.target.value)}
            aria-invalid={Boolean(errors.month)}
            aria-describedby={errors.month ? "month-error" : undefined}
            className={inputClass}
          >
            <option value="">{t("trip.monthPlaceholder")}</option>
            {MONTHS.map((m, i) => (
              <option key={m} value={m}>
                {monthName(i)}
              </option>
            ))}
          </select>
        </FieldShell>

        <TextField
          id="days"
          label={t("trip.days", { max: MAX_DAYS })}
          placeholder="7"
          inputMode="numeric"
          value={values.days}
          onChange={update}
          errors={errors.days}
        />

        <TextField
          id="travelers"
          label={t("trip.travelers")}
          placeholder={t("trip.travelersPlaceholder")}
          value={values.travelers}
          onChange={update}
          errors={errors.travelers}
          wide
        />

        <FieldShell
          id="currency"
          label={t("trip.currency")}
          errors={errors.currency}
        >
          <select
            id="currency"
            value={values.currency}
            onChange={(e) => update("currency", e.target.value)}
            className={inputClass}
          >
            {CURRENCIES.map((c) => (
              <option key={c} value={c}>
                {c} ({currencySymbol(c, lang)})
              </option>
            ))}
          </select>
        </FieldShell>

        <TextField
          id="budget"
          label={t("trip.budget", {
            symbol: currencySymbol(values.currency as Currency, lang),
          })}
          placeholder={EXAMPLE_BUDGET[values.currency]}
          inputMode="numeric"
          value={values.budget}
          onChange={update}
          errors={errors.budget}
        />

        <TextField
          id="interests"
          label={t("trip.interests")}
          placeholder={t("trip.interestsPlaceholder")}
          value={values.interests}
          onChange={update}
          errors={errors.interests}
          wide
        />

        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-amber-300 px-6 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200 disabled:cursor-wait disabled:opacity-70"
          >
            {loading ? t("trip.loading") : t("trip.submit")}
          </button>
        </div>
      </form>

      <div aria-live="polite" className="mt-6">
        {loading && <PlanSkeleton />}
        {result.status === "error" && (
          <p className="rounded-xl border border-rose-300/30 bg-rose-950/50 p-4 text-sm text-rose-100 backdrop-blur-sm">
            {tMaybe(result.message)}
          </p>
        )}
      </div>

      {shown && (
        // On wide screens the results grow past the page column: plan on
        // the left, chat on the right. On phones the chat sits underneath.
        <div className="grid items-start gap-6 lg:relative lg:left-1/2 lg:w-[min(72rem,calc(100vw-3rem))] lg:-translate-x-1/2 lg:grid-cols-[minmax(0,1fr)_24rem]">
          <ItineraryView
            key={shown.planId}
            itinerary={shown.itinerary}
            currency={shown.trip.currency}
            restored={shown.restored}
            onClear={clearPlan}
          />
          {/* A new plan id means a new chat. */}
          <TripChat
            key={shown.planId}
            trip={shown.trip}
            itinerary={shown.itinerary}
          />
        </div>
      )}
    </section>
  );
}

/** Three pulsing cards while the plan is being written. */
function PlanSkeleton() {
  const { t } = useT();
  return (
    <div className="space-y-4">
      <p className="text-center text-sm text-white/75">
        <span className="mr-2 inline-block size-3 animate-spin rounded-full border-2 border-amber-300 border-t-transparent align-[-1px]" />
        {t("trip.loading")} {t("trip.wait")}
      </p>
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          aria-hidden="true"
          className="animate-pulse space-y-3 rounded-xl border border-white/10 bg-slate-950/40 p-5 motion-reduce:animate-none"
        >
          <div className="h-5 w-1/3 rounded bg-white/15" />
          <div className="h-3 w-full rounded bg-white/10" />
          <div className="h-3 w-5/6 rounded bg-white/10" />
          <div className="h-3 w-2/3 rounded bg-white/10" />
        </div>
      ))}
    </div>
  );
}

function ItineraryView({
  itinerary,
  currency,
  restored,
  onClear,
}: {
  itinerary: Itinerary;
  currency: Currency;
  restored: boolean; // shown again after a refresh, not just made
  onClear: () => void;
}) {
  const { t, lang } = useT();
  const titleRef = useRef<HTMLHeadingElement>(null);
  const ratesState = useRates();
  const [alsoIn, setAlsoIn] = useState<Currency | "">(""); // "" = don't convert
  const second =
    alsoIn && alsoIn !== currency && ratesState.status === "ready"
      ? { currency: alsoIn, rates: ratesState.rates.rates }
      : undefined;

  useEffect(() => {
    const title = titleRef.current;
    // A fresh plan: scroll to it and move focus so screen readers read it.
    // A plan restored after a refresh stays put.
    if (restored || !title) return;
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    title.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "start",
    });
    title.focus({ preventScroll: true });
  }, [restored]);

  return (
    <div className="space-y-4">
      <div className="text-center">
        <h3
          ref={titleRef}
          tabIndex={-1}
          className="scroll-mt-6 text-xl font-semibold text-amber-300 outline-none"
        >
          {itinerary.tripTitle}
        </h3>
        {restored && (
          <p className="mt-1 text-xs text-white/55">{t("plan.saved")}</p>
        )}
        <p className="mt-2 text-white/80">{itinerary.summary}</p>
        <div className="mt-3 flex flex-wrap items-start justify-center gap-2">
          {/* On phones the chat is below a long plan: offer a shortcut. */}
          <a href="#trip-chat" className={`${pillButton} lg:hidden`}>
            💬 {t("chat.heading")}
          </a>
          <CopyPlanButton itinerary={itinerary} currency={currency} />
          <button type="button" onClick={onClear} className={pillButton}>
            {t("plan.clear")}
          </button>
        </div>
        {/* Only offered once today's rates have loaded. */}
        {ratesState.status === "ready" && (
          <label className="mt-3 inline-flex items-center gap-2 text-sm text-white/80">
            {t("fx.alsoIn")}
            <select
              value={alsoIn}
              onChange={(e) => setAlsoIn(e.target.value as Currency | "")}
              className="rounded-full border border-white/25 bg-slate-900/70 px-3 py-1 text-sm text-white focus:border-amber-300 focus:outline-none"
            >
              <option value="">{t("fx.noConvert")}</option>
              {CURRENCIES.filter((c) => c !== currency).map((c) => (
                <option key={c} value={c}>
                  {c} ({currencySymbol(c, lang)})
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {itinerary.days.map((day) => (
        <DayCard key={day.day} day={day} currency={currency} second={second} />
      ))}

      {itinerary.tips.length > 0 && (
        <div className="rounded-xl border border-white/15 bg-slate-950/40 p-5 backdrop-blur-sm">
          <h3 className="font-semibold text-white">{t("trip.tips")}</h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-white/85">
            {itinerary.tips.map((tip, i) => (
              <li key={i}>{tip}</li>
            ))}
          </ul>
        </div>
      )}

      <p className="text-center text-xs text-white/50">
        {t("trip.disclaimer")}
      </p>
    </div>
  );
}

const pillButton =
  "rounded-full border border-white/25 bg-white/10 px-4 py-1.5 text-sm text-white/90 transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200";

const inputClass =
  "w-full rounded-lg border border-white/20 bg-slate-900/70 px-3 py-2 text-sm text-white placeholder:text-white/40 focus:border-amber-300 focus:outline-none aria-[invalid=true]:border-rose-400";

function FieldShell({
  id,
  label,
  errors,
  wide,
  children,
}: {
  id: Field;
  label: string;
  errors?: string[];
  wide?: boolean;
  children: React.ReactNode;
}) {
  const { tMaybe } = useT();
  return (
    <div className={wide ? "sm:col-span-2" : undefined}>
      <label
        htmlFor={id}
        className="mb-1 block text-sm font-medium text-white/85"
      >
        {label}
      </label>
      {children}
      {errors?.[0] && (
        <p id={`${id}-error`} className="mt-1 text-xs text-rose-300">
          {tMaybe(errors[0], { field: label, max: MAX_DAYS })}
        </p>
      )}
    </div>
  );
}

function TextField({
  id,
  label,
  value,
  onChange,
  errors,
  placeholder,
  inputMode,
  autoComplete = "off",
  wide,
}: {
  id: Field;
  label: string;
  value: string;
  onChange: (field: Field, value: string) => void;
  errors?: string[];
  placeholder?: string;
  inputMode?: "numeric";
  autoComplete?: string;
  wide?: boolean;
}) {
  return (
    <FieldShell id={id} label={label} errors={errors} wide={wide}>
      <input
        id={id}
        type="text"
        inputMode={inputMode}
        value={value}
        placeholder={placeholder}
        autoComplete={autoComplete}
        onChange={(e) => onChange(id, e.target.value)}
        aria-invalid={Boolean(errors)}
        aria-describedby={errors ? `${id}-error` : undefined}
        className={inputClass}
      />
    </FieldShell>
  );
}
