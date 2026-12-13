import type { Currency } from "@/lib/itinerary";

/** Rupees keep Indian digit grouping (₹1,50,000); others follow the page language. */
function localeFor(currency: Currency, lang: string) {
  return currency === "INR" ? "en-IN" : lang;
}

/**
 * "$1,200", "€950" or "₹1,50,000", rounded to whole units by default.
 * Pass decimals (e.g. 2) for small amounts like "€9.27".
 */
export function formatMoney(
  amount: number,
  currency: Currency,
  lang = "en",
  decimals = 0,
) {
  return new Intl.NumberFormat(localeFor(currency, lang), {
    style: "currency",
    currency,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(amount);
}

/** The short symbol for a currency, e.g. "$", "€", "¥", "₹". */
export function currencySymbol(currency: Currency, lang = "en") {
  return (
    new Intl.NumberFormat(localeFor(currency, lang), {
      style: "currency",
      currency,
      currencyDisplay: "narrowSymbol",
    })
      .formatToParts(0)
      .find((part) => part.type === "currency")?.value ?? currency
  );
}

// First match wins, so "flight" beats "train" in "train to airport, then flight".
const TRAVEL_ICONS: [RegExp, string][] = [
  [/\b(fly|flights?|plane|airplane|air)\b/i, "✈️"],
  [/\b(ferry|boat|ship|cruise)\b/i, "⛴️"],
  [/\b(train|rail|railway|metro|shinkansen)\b/i, "🚆"],
  [/\b(bus|coach)\b/i, "🚌"],
  [/\b(car|taxi|cab|drive|road trip|auto)\b/i, "🚗"],
];

/** An icon for a travel mode. The mode is free text from the model; 🧭 if unsure. */
export function travelIcon(mode: string) {
  return TRAVEL_ICONS.find(([pattern]) => pattern.test(mode))?.[1] ?? "🧭";
}
