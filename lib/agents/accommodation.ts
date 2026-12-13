import { z } from "zod";
import type { TripRequest } from "@/lib/itinerary";
import { Range } from "./budget";
import {
  AGENT_LANGUAGE_RULE,
  Confidence,
  askGemini,
  describeTrip,
} from "./shared";

/** What the accommodation expert returns: where to stay, never named hotels. */
export const AccommodationPlan = z.object({
  stays: z
    .array(
      z.object({
        city: z.string(),
        areas: z
          .array(
            z.object({
              name: z.string().describe("A neighbourhood or district"),
              why: z.string(),
              goodFor: z
                .string()
                .describe("e.g. 'first-timers', 'families', 'nightlife'"),
            }),
          )
          .min(1)
          .max(3),
        type: z
          .string()
          .describe(
            "Type of stay and room setup, e.g. 'hotel, family room', 'ryokan', 'apartment'",
          ),
        priceLevel: z.enum(["budget", "mid-range", "upscale"]),
        nightlyPerRoom: Range.describe(
          "Estimated price per room per night, in the requested currency",
        ),
      }),
    )
    .min(1)
    .describe("One entry per likely base city, in visiting order"),
  bookingTips: z.array(z.string()),
  accessibility: z
    .array(z.string())
    .describe("Advice for these travelers' ages and mobility; empty if none"),
  confidence: Confidence,
});
export type AccommodationPlan = z.infer<typeof AccommodationPlan>;

export const ACCOMMODATION_SYSTEM_PROMPT = `You are a travel accommodation expert. For each city the traveler is likely to sleep in, suggest 1–3 areas to stay, the type of stay that suits them, a price level and an estimated nightly range per room.
Suggest neighbourhoods and types of stay, never named hotels.
Match the price level to the traveler's total budget and group size. Rooms must fit the group: in type, say the room setup, e.g. "family room or apartment" for a family with children, "two rooms" for a large group.
Fill accessibility only when the travelers include seniors, young children or anyone with limited mobility (lifts, ground floors, step-free access, short walks to transport); otherwise leave it empty.
Prices are estimated ranges per room per night in the requested currency, with min no higher than max.
If the destination is vague or very large, pick the most likely base cities for the days available and lower your confidence.
Stay on where to sleep: bookingTips and accessibility are only about the stay itself. Other specialists cover the route, getting around, costs of the whole trip, food and sights.
${AGENT_LANGUAGE_RULE}`;

export function buildAccommodationPrompt(trip: TripRequest): string {
  return `Advise where to stay for this trip:\n${describeTrip(trip)}`;
}

/** Accommodation expert: one structured Gemini call. Server-only. */
export async function runAccommodationAgent(
  trip: TripRequest,
  { abortSignal }: { abortSignal?: AbortSignal } = {},
): Promise<AccommodationPlan> {
  return askGemini({
    schema: AccommodationPlan,
    system: ACCOMMODATION_SYSTEM_PROMPT,
    prompt: buildAccommodationPrompt(trip),
    abortSignal,
  });
}
