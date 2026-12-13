"use client";

import { useRef, useState, type FormEvent } from "react";
import { z } from "zod";
import { DayCard, currencySymbol } from "@/components/day-card";
import { useT } from "@/components/i18n/language-provider";
import { TripChat } from "@/components/trip-chat";
import {
  CURRENCIES,
  Itinerary,
  MAX_DAYS,
  MONTHS,
  TripRequest,
  type Currency,
} from "@/lib/itinerary";

type Field = Exclude<keyof TripRequest, "language">;
type FieldErrors = Partial<Record<Field, string[]>>;

type Result =
  | { status: "idle" }
  | { status: "loading" }
  | {
      status: "done";
      itinerary: Itinerary;
      currency: Currency;
      trip: TripRequest; // what the plan was made from, for the chat
      planId: number;
    }
  | { status: "error"; message: string };

const initialValues: Record<Field, string> = {
  startCity: "Mangalore, Karnataka",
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

/** Empty box → undefined (so the message says "Enter…"), otherwise a number. */
const toNumber = (value: string) =>
  value.trim() === "" ? undefined : Number(value);

/**
 * The trip form and its result. Talks only to our own POST /api/plan;
 * the API key stays on the server.
 */
export function TripForm() {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [result, setResult] = useState<Result>({ status: "idle" });
  const planCount = useRef(0); // each new plan gets a fresh chat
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
      days: toNumber(values.days),
      budget: toNumber(values.budget),
      language: lang,
    });
    if (!parsed.success) {
      setErrors(z.flattenError(parsed.error).fieldErrors);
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
      const data = await res.json();
      if (!res.ok) {
        if (data.fieldErrors) setErrors(data.fieldErrors);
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
        currency: parsed.data.currency,
        trip: parsed.data,
        planId: ++planCount.current,
      });
    } catch {
      setResult({
        status: "error",
        message: "common.offline",
      });
    }
  }

  const loading = result.status === "loading";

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
        {result.status === "error" && (
          <p className="rounded-xl border border-rose-300/30 bg-rose-950/50 p-4 text-sm text-rose-100 backdrop-blur-sm">
            {tMaybe(result.message)}
          </p>
        )}
      </div>

      {result.status === "done" && (
        // On wide screens the results grow past the page column: plan on
        // the left, chat on the right. On phones the chat sits underneath.
        <div className="grid items-start gap-6 lg:relative lg:left-1/2 lg:w-[min(72rem,calc(100vw-3rem))] lg:-translate-x-1/2 lg:grid-cols-[minmax(0,1fr)_24rem]">
          <ItineraryView
            itinerary={result.itinerary}
            currency={result.currency}
          />
          {/* A new plan id means a new chat. */}
          <TripChat
            key={result.planId}
            trip={result.trip}
            itinerary={result.itinerary}
          />
        </div>
      )}
    </section>
  );
}

function ItineraryView({
  itinerary,
  currency,
}: {
  itinerary: Itinerary;
  currency: Currency;
}) {
  const { t } = useT();
  return (
    <div className="space-y-4">
      <div className="text-center">
        <h3 className="text-xl font-semibold text-amber-300">
          {itinerary.tripTitle}
        </h3>
        <p className="mt-2 text-white/80">{itinerary.summary}</p>
      </div>

      {itinerary.days.map((day) => (
        <DayCard key={day.day} day={day} currency={currency} />
      ))}

      {itinerary.tips.length > 0 && (
        <div className="rounded-xl border border-white/15 bg-slate-950/40 p-5 backdrop-blur-sm">
          <h3 className="font-semibold text-white">{t("trip.tips")}</h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-white/85">
            {itinerary.tips.map((tip) => (
              <li key={tip}>{tip}</li>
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
  wide,
}: {
  id: Field;
  label: string;
  value: string;
  onChange: (field: Field, value: string) => void;
  errors?: string[];
  placeholder?: string;
  inputMode?: "numeric";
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
        onChange={(e) => onChange(id, e.target.value)}
        aria-invalid={Boolean(errors)}
        aria-describedby={errors ? `${id}-error` : undefined}
        className={inputClass}
      />
    </FieldShell>
  );
}
