import { z } from "zod";
import { CURRENCIES, type TripRequest } from "@/lib/itinerary";
import {
  AGENT_LANGUAGE_RULE,
  Confidence,
  askGemini,
  describeTrip,
} from "./shared";

/** An estimated cost range. */
export const Range = z
  .object({ min: z.number().nonnegative(), max: z.number().nonnegative() })
  .refine((r) => r.min <= r.max, "min must not exceed max");
export type Range = z.infer<typeof Range>;

/** What the budget agent returns: estimated costs for the whole group and trip. */
export const BudgetEstimate = z.object({
  currency: z.enum(CURRENCIES),
  categories: z
    .object({
      gettingThere: Range.describe(
        "Starting city to the destination and back, whole group",
      ),
      stays: Range,
      food: Range,
      localTransport: Range,
      activities: Range,
    })
    .describe("Whole trip, whole group, in the requested currency"),
  total: Range,
  verdict: z
    .enum(["comfortable", "tight", "over"])
    .describe("How the total compares with the traveler's budget"),
  savingTips: z.array(z.string()),
  assumptions: z
    .array(z.string())
    .describe("e.g. 'mid-range hotels, 2 adults sharing a room'"),
  confidence: Confidence,
});
export type BudgetEstimate = z.infer<typeof BudgetEstimate>;

export const BUDGET_SYSTEM_PROMPT = `You are a travel budget analyst. Estimate what this trip costs for the whole group and the whole trip, in the requested currency, split into: getting there and back, stays, food, local transport and activities.
Give ranges, never single prices, and never present a price as a fact. State your assumptions (comfort level, room sharing, season).
Price a typical route for the destination; another specialist chooses the exact route.
Compare the total with the traveler's budget: "comfortable" if the budget covers the high end, "tight" if it falls inside the range, "over" if it is below the low end. Saving tips should say what to change.
If unsure, widen the ranges and lower your confidence.
Stay on money: other specialists cover weather, routes and sights.
${AGENT_LANGUAGE_RULE}`;

export function buildBudgetPrompt(trip: TripRequest): string {
  return `Estimate the budget for this trip:\n${describeTrip(trip)}`;
}

/** Adds up the category ranges. */
export function sumRanges(categories: BudgetEstimate["categories"]): Range {
  const all = Object.values(categories);
  return {
    min: all.reduce((sum, r) => sum + r.min, 0),
    max: all.reduce((sum, r) => sum + r.max, 0),
  };
}

/**
 * Makes the numbers add up: if the model's total is more than 10% off the
 * sum of its categories, use the sum. The verdict is then recomputed from
 * the same rule the prompt gives, so it always matches the total shown.
 */
export function reconcile(
  estimate: BudgetEstimate,
  budget: number,
): BudgetEstimate {
  const sum = sumRanges(estimate.categories);
  const off = (a: number, b: number) => Math.abs(a - b) > 0.1 * Math.max(b, 1);
  const total =
    off(estimate.total.min, sum.min) || off(estimate.total.max, sum.max)
      ? sum
      : estimate.total;
  const verdict =
    budget >= total.max
      ? "comfortable"
      : budget >= total.min
        ? "tight"
        : "over";
  return { ...estimate, total, verdict };
}

/** Budget agent: one structured Gemini call. Server-only. */
export async function runBudgetAgent(
  trip: TripRequest,
  { abortSignal }: { abortSignal?: AbortSignal } = {},
): Promise<BudgetEstimate> {
  const estimate = await askGemini({
    schema: BudgetEstimate,
    system: BUDGET_SYSTEM_PROMPT,
    prompt: buildBudgetPrompt(trip),
    abortSignal,
  });
  // Always the trip's currency, whatever the model wrote.
  return reconcile({ ...estimate, currency: trip.currency }, trip.budget);
}
