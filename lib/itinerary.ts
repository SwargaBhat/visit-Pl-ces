import { z } from "zod";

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

export const CURRENCIES = ["USD", "INR"] as const;
export type Currency = (typeof CURRENCIES)[number];

export const MAX_DAYS = 14;

const text = (label: string, max: number) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required`)
    .max(max, `${label} must be ${max} characters or fewer`);

/** What the trip form sends. Checked in the browser and again on the server. */
export const TripRequest = z.object({
  startCity: text("Starting city", 100),
  region: text("Region or cities", 100),
  month: z.enum(MONTHS, { error: "Pick a month" }),
  days: z
    .number({ error: "Enter the number of days" })
    .int("Days must be a whole number")
    .min(1, "Trips are at least 1 day")
    .max(MAX_DAYS, `Trips are at most ${MAX_DAYS} days`),
  travelers: text("Travelers", 200),
  currency: z.enum(CURRENCIES, { error: "Pick USD or INR" }),
  budget: z
    .number({ error: "Enter a budget" })
    .int("Budget must be a whole number")
    .positive("Budget must be more than 0"),
  interests: text("Interests", 200),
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
  tips: z.array(z.string()).describe("Practical tips, including what is estimated"),
});
export type Itinerary = z.infer<typeof Itinerary>;
