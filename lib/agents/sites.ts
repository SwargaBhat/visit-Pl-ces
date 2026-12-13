import { z } from "zod";
import type { TripRequest } from "@/lib/itinerary";
import {
  AGENT_LANGUAGE_RULE,
  Confidence,
  askGemini,
  describeTrip,
} from "./shared";

/** What the sites expert returns: places to see, and how to behave there. */
export const SitesGuide = z.object({
  sites: z
    .array(
      z.object({
        name: z.string(),
        city: z.string(),
        why: z.string().describe("Why it suits these travelers"),
        interest: z
          .string()
          .nullable()
          .describe("Which of their interests it matches, or null"),
        hoursNeeded: z.number().positive().describe("Typical time to visit"),
        bestTime: z
          .string()
          .describe("e.g. 'early morning, before the crowds', 'at sunset'"),
        access: z
          .string()
          .describe("Stairs, ramps, walking distance, dress code"),
      }),
    )
    .min(4)
    .max(12),
  etiquette: z.array(z.string()).max(8),
  phrases: z
    .array(z.object({ phrase: z.string(), meaning: z.string() }))
    .max(6),
  confidence: Confidence,
});
export type SitesGuide = z.infer<typeof SitesGuide>;

export const SITES_SYSTEM_PROMPT = `You are a sightseeing expert. Suggest the places these travelers should see at the destination, plus respectful etiquette and a few useful local phrases with their meaning.
Pick places that match their stated interests first, and mark which interest each one matches.
For each place, say how many hours it usually takes and the best time of day to go.
Be specific about access for these travelers: stairs, ramps, long walks, shuttles or jeeps, dress codes. For seniors, young children or anyone who walks slowly, say exactly what is hard and how to make it easier.
Suggest only as many places as fit the days available, and keep to places near the likely bases: for a trip of 3 days or fewer, stay around one city. Never invent opening hours, prices or booking details. Keep place names recognisable.
Stay on places to see: other specialists cover the route, places to stay, food, activities and costs. Don't list food markets or food streets; if food is an interest, leave it to the food specialist.
${AGENT_LANGUAGE_RULE}`;

export function buildSitesPrompt(trip: TripRequest): string {
  return `Suggest places to see for this trip:\n${describeTrip(trip)}`;
}

/** Sites expert: one structured Gemini call. Server-only. */
export async function runSitesAgent(
  trip: TripRequest,
  { abortSignal }: { abortSignal?: AbortSignal } = {},
): Promise<SitesGuide> {
  return askGemini({
    schema: SitesGuide,
    system: SITES_SYSTEM_PROMPT,
    prompt: buildSitesPrompt(trip),
    abortSignal,
  });
}
