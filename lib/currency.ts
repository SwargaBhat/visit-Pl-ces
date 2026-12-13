import { z } from "zod";
import { CURRENCIES, type Currency } from "@/lib/itinerary";

/**
 * What the rates service (open.er-api.com, ExchangeRate-API) returns for
 * base USD. Checked with Zod before we trust it.
 */
export const RatesResponse = z
  .object({
    result: z.literal("success"),
    base_code: z.literal("USD"),
    time_last_update_unix: z.number(),
    rates: z.record(z.string(), z.number().positive()),
  })
  .refine((data) => CURRENCIES.every((c) => c in data.rates), {
    message: "Some of our currencies are missing from the rates.",
  });

/** What GET /api/rates sends to the browser: only our 10 currencies. */
export const Rates = z.object({
  base: z.literal("USD"),
  rates: z.record(z.enum(CURRENCIES), z.number().positive()),
  updated: z.string(), // ISO date-time of the service's last update
});
export type Rates = z.infer<typeof Rates>;

/** Keeps only our currencies, in the shape the browser uses. */
export function toRates(data: z.infer<typeof RatesResponse>): Rates {
  return {
    base: "USD",
    rates: Object.fromEntries(
      CURRENCIES.map((c) => [c, data.rates[c]]),
    ) as Record<Currency, number>,
    updated: new Date(data.time_last_update_unix * 1000).toISOString(),
  };
}

/**
 * Converts an amount between two of our currencies via USD.
 * Returns NaN for a missing or non-finite amount, so callers can show "—".
 */
export function convert(
  amount: number | undefined,
  from: Currency,
  to: Currency,
  rates: Rates["rates"],
): number {
  if (amount === undefined || !Number.isFinite(amount)) return Number.NaN;
  if (from === to) return amount;
  return (amount / rates[from]) * rates[to];
}
