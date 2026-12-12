"use client";

import { useState, type FormEvent } from "react";
import { z } from "zod";
import { DayCard } from "@/components/day-card";
import {
  CURRENCIES,
  Itinerary,
  MAX_DAYS,
  MONTHS,
  TripRequest,
  type Currency,
} from "@/lib/itinerary";

type Field = keyof TripRequest;
type FieldErrors = Partial<Record<Field, string[]>>;

type Result =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "done"; itinerary: Itinerary; currency: Currency }
  | { status: "error"; message: string };

const initialValues: Record<Field, string> = {
  startCity: "Mangalore, Karnataka",
  region: "",
  month: "",
  days: "",
  travelers: "",
  currency: "USD",
  budget: "",
  interests: "",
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
          message: data.error ?? "Something went wrong. Try again.",
        });
        return;
      }
      const itinerary = Itinerary.safeParse(data.itinerary);
      if (!itinerary.success) {
        setResult({
          status: "error",
          message: "Couldn't read the plan. Please try again.",
        });
        return;
      }
      setResult({
        status: "done",
        itinerary: itinerary.data,
        currency: parsed.data.currency,
      });
    } catch {
      setResult({
        status: "error",
        message: "Couldn't reach the server. Is it running?",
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
        Plan your trip
      </h2>

      <form
        onSubmit={onSubmit}
        noValidate
        className="mt-6 grid gap-4 rounded-xl border border-white/15 bg-slate-950/40 p-5 backdrop-blur-sm sm:grid-cols-2"
      >
        <TextField
          id="startCity"
          label="Starting city"
          value={values.startCity}
          onChange={update}
          errors={errors.startCity}
        />
        <TextField
          id="region"
          label="Region or cities"
          placeholder="Rajasthan"
          value={values.region}
          onChange={update}
          errors={errors.region}
        />

        <FieldShell id="month" label="Month" errors={errors.month}>
          <select
            id="month"
            value={values.month}
            onChange={(e) => update("month", e.target.value)}
            aria-invalid={Boolean(errors.month)}
            aria-describedby={errors.month ? "month-error" : undefined}
            className={inputClass}
          >
            <option value="">Choose a month</option>
            {MONTHS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </FieldShell>

        <TextField
          id="days"
          label={`Days (1–${MAX_DAYS})`}
          placeholder="7"
          inputMode="numeric"
          value={values.days}
          onChange={update}
          errors={errors.days}
        />

        <TextField
          id="travelers"
          label="Travelers"
          placeholder="2 adults, 1 senior"
          value={values.travelers}
          onChange={update}
          errors={errors.travelers}
          wide
        />

        <FieldShell id="currency" label="Currency" errors={errors.currency}>
          <select
            id="currency"
            value={values.currency}
            onChange={(e) => update("currency", e.target.value)}
            className={inputClass}
          >
            {CURRENCIES.map((c) => (
              <option key={c} value={c}>
                {c === "USD" ? "USD ($)" : "INR (₹)"}
              </option>
            ))}
          </select>
        </FieldShell>

        <TextField
          id="budget"
          label={`Total budget (${values.currency === "INR" ? "₹" : "$"})`}
          placeholder={values.currency === "INR" ? "150000" : "1800"}
          inputMode="numeric"
          value={values.budget}
          onChange={update}
          errors={errors.budget}
        />

        <TextField
          id="interests"
          label="Interests"
          placeholder="Forts, food"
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
            {loading ? "Planning your trip…" : "🗺️ Plan my trip"}
          </button>
        </div>
      </form>

      <div aria-live="polite" className="mt-6">
        {result.status === "error" && (
          <p className="rounded-xl border border-rose-300/30 bg-rose-950/50 p-4 text-sm text-rose-100 backdrop-blur-sm">
            {result.message}
          </p>
        )}
        {result.status === "done" && (
          <ItineraryView
            itinerary={result.itinerary}
            currency={result.currency}
          />
        )}
      </div>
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
          <h3 className="font-semibold text-white">💡 Tips</h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-white/85">
            {itinerary.tips.map((tip) => (
              <li key={tip}>{tip}</li>
            ))}
          </ul>
        </div>
      )}

      <p className="text-center text-xs text-white/50">
        Travel times, seasons and costs are AI estimates. Check before you book.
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
          {errors[0]}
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
