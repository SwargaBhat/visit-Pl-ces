import type { Currency, ItineraryDay } from "@/lib/itinerary";

/** "$1,200" or "₹1,50,000", rounded to whole units. */
export function formatMoney(amount: number, currency: Currency) {
  return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

const parts = [
  { key: "morning", label: "Morning", icon: "🌅" },
  { key: "afternoon", label: "Afternoon", icon: "☀️" },
  { key: "evening", label: "Evening", icon: "🌙" },
] as const;

/** One day of the itinerary. Display only, no interactivity. */
export function DayCard({
  day,
  currency,
}: {
  day: ItineraryDay;
  currency: Currency;
}) {
  return (
    <article className="rounded-xl border border-white/15 bg-slate-950/40 p-5 text-left backdrop-blur-sm">
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-lg font-semibold text-white">
          <span className="text-amber-300">Day {day.day}</span> · {day.city}
        </h3>
        <p className="text-sm text-white/70">{day.theme}</p>
      </header>

      {day.travel && (
        <p className="mt-3 rounded-lg bg-white/5 px-3 py-2 text-sm text-white/80">
          🚆 {day.travel.mode}: {day.travel.from} → {day.travel.to} · about{" "}
          {day.travel.hours} h <span className="text-white/50">(estimate)</span>
        </p>
      )}

      <dl className="mt-3 space-y-2 text-sm">
        {parts.map(({ key, label, icon }) => (
          <div key={key}>
            <dt className="font-medium text-amber-200">
              {icon} {label}
            </dt>
            <dd className="text-white/85">{day[key]}</dd>
          </div>
        ))}
      </dl>

      <p className="mt-4 text-sm text-emerald-300">
        ≈ {formatMoney(day.estCost.min, currency)}–
        {formatMoney(day.estCost.max, currency)}{" "}
        <span className="text-white/50">(estimate for the group)</span>
      </p>
    </article>
  );
}
