import { z } from "zod";
import type { TripRequest } from "@/lib/itinerary";
import {
  AGENT_LANGUAGE_RULE,
  Confidence,
  askGemini,
  describeTrip,
} from "./shared";

/** One journey: between the starting city and a base, or between bases. */
export const Leg = z.object({
  from: z.string(),
  to: z.string(),
  mode: z.string().describe("flight, train, bus, car, ferry…"),
  hours: z.number().positive().describe("Estimated door-to-door hours"),
  note: z
    .string()
    .describe("e.g. 'via Bengaluru or Mumbai', 'book ahead', 'overnight'"),
});
export type Leg = z.infer<typeof Leg>;

/** What the transport expert returns: a realistic route and how to get around. */
export const TransportPlan = z.object({
  arrival: Leg.describe("From the starting city to the first base"),
  bases: z
    .array(
      z.object({
        city: z.string(),
        nights: z.number().int().min(1),
        why: z.string(),
      }),
    )
    .min(1)
    .describe("Where to sleep, in visiting order"),
  legs: z.array(Leg).describe("Travel between bases, in order"),
  departure: Leg.nullable().describe(
    "From the last base back to the starting city, or null if not part of the trip",
  ),
  airportTransfers: z
    .array(
      z.object({
        city: z.string(),
        how: z
          .string()
          .describe("e.g. 'Haruka express train to Kyoto Station'"),
        hours: z.number().positive(),
      }),
    )
    .describe(
      "Getting between the airport (or main station) and each base it serves",
    ),
  localTransport: z
    .array(
      z.object({
        city: z.string(),
        options: z
          .array(z.string())
          .describe(
            "e.g. 'subway + IC card', 'auto-rickshaw: agree the fare first'",
          ),
      }),
    )
    .describe("Getting around each base"),
  passes: z
    .array(z.object({ name: z.string(), worthIt: z.string() }))
    .describe(
      "Rail passes or transit cards and whether they pay off; empty if none help",
    ),
  bookAhead: z
    .array(z.string())
    .describe(
      "Transport tickets or seats to book before the trip; empty if none",
    ),
  pace: z.enum(["relaxed", "moderate", "packed"]),
  warnings: z
    .array(z.string())
    .describe("Problems with the request, e.g. too many stops for the days"),
  confidence: Confidence,
});
export type TransportPlan = z.infer<typeof TransportPlan>;

export const TRANSPORT_SYSTEM_PROMPT = `You are a travel transport specialist. Choose where the traveler should sleep (bases), in which order, and how to travel between them. Then explain airport transfers, how to get around each base, passes or transit cards worth buying, and what to book ahead.
Day 1 includes the journey from the starting city. Count real door-to-door time, including transfers, check-in and waiting, not just time in the vehicle.
Minimise backtracking. For short trips prefer fewer bases: moving costs half a day. Consider the travelers' ages and mobility.
The nights across all bases must not add up to more than the number of days.
Every time is an estimate; say so in notes when it matters.
Stay on routes and travel: other specialists cover costs, weather, places to stay, food and sights, so don't comment on them. Say whether a pass is worth it by how much travel it covers, not by price.
bookAhead lists only transport tickets or seats, never hotels. Warnings are only about the route and travel time; never mention the budget or money.
If the request is unrealistic (too many places for the days), do not force it: plan what fits, set pace to "packed" if it is still tight, and explain what to drop in warnings.
${AGENT_LANGUAGE_RULE}`;

export function buildTransportPrompt(trip: TripRequest): string {
  return `Plan the route and travel for this trip:\n${describeTrip(trip)}`;
}

/** Nights across all bases. */
export function totalNights(plan: TransportPlan): number {
  return plan.bases.reduce((sum, base) => sum + base.nights, 0);
}

/**
 * The model sometimes over-counts nights. That shouldn't fail the plan:
 * add a warning the composer will see instead.
 */
export function checkNights(plan: TransportPlan, days: number): TransportPlan {
  const nights = totalNights(plan);
  if (nights <= days) return plan;
  return {
    ...plan,
    warnings: [
      ...plan.warnings,
      `The bases add up to ${nights} nights but the trip is ${days} days; shorten the stays.`,
    ],
  };
}

/** Transport expert: one structured Gemini call. Server-only. */
export async function runTransportAgent(
  trip: TripRequest,
  { abortSignal }: { abortSignal?: AbortSignal } = {},
): Promise<TransportPlan> {
  const plan = await askGemini({
    schema: TransportPlan,
    system: TRANSPORT_SYSTEM_PROMPT,
    prompt: buildTransportPrompt(trip),
    abortSignal,
  });
  return checkNights(plan, trip.days);
}
