import { z } from "zod";
import { LanguageCodeSchema } from "@/lib/i18n/languages";

/**
 * Shapes for the trip planner. No secrets, so both the form (browser) and
 * POST /api/plan (server) import this file.
 */

export const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

export const CURRENCIES = [
  "USD",
  "INR",
  "EUR",
  "GBP",
  "JPY",
  "AUD",
  "CAD",
  "SGD",
  "AED",
  "CNY",
] as const;
export type Currency = (typeof CURRENCIES)[number];

export const MAX_DAYS = 14;

// Error messages are keys from lib/i18n/messages/en.ts; the form translates them.
const text = (max: number) =>
  z.string().trim().min(1, "err.required").max(max, "err.tooLong");

/** What the trip form sends. Checked in the browser and again on the server. */
export const TripRequest = z.object({
  startCity: text(100),
  destination: text(100), // anywhere: "Japan: Kyoto and Osaka", "Lisbon"
  month: z.enum(MONTHS, { error: "err.month" }),
  days: z
    .number({ error: "err.daysNumber" })
    .int("err.daysWhole")
    .min(1, "err.daysMin")
    .max(MAX_DAYS, "err.daysMax"),
  travelers: text(200),
  currency: z.enum(CURRENCIES, { error: "err.currency" }),
  budget: z
    .number({ error: "err.budgetNumber" })
    .int("err.budgetWhole")
    .positive("err.budgetPositive"),
  interests: text(200),
  language: LanguageCodeSchema.default("en"), // the language Gemini writes in
});
export type TripRequest = z.infer<typeof TripRequest>;

/** One day of the plan. */
export const ItineraryDay = z.object({
  day: z.number().describe("Day number, starting at 1"),
  city: z.string().describe("Where the traveller sleeps that night"),
  theme: z.string().describe("A short theme for the day"),
  morning: z.string(),
  afternoon: z.string(),
  evening: z.string(),
  travel: z
    .object({
      mode: z.string().describe("e.g. flight, train, car, bus"),
      from: z.string(),
      to: z.string(),
      hours: z.number().describe("Estimated door-to-door hours"),
    })
    .nullable()
    .describe("Intercity travel that day, or null if there is none"),
  estCost: z
    .object({ min: z.number(), max: z.number() })
    .describe(
      "Estimated cost range for the day for the whole group, in the requested currency",
    ),
});
export type ItineraryDay = z.infer<typeof ItineraryDay>;

/** What Gemini must return. The UI draws exactly this. */
export const Itinerary = z.object({
  tripTitle: z.string(),
  summary: z.string().describe("Two or three sentences"),
  days: z.array(ItineraryDay).min(1),
  tips: z
    .array(z.string())
    .describe("Practical tips, including what is estimated"),
});
export type Itinerary = z.infer<typeof Itinerary>;
