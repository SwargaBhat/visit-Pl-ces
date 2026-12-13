import { z } from "zod";
import type { TripRequest } from "@/lib/itinerary";
import {
  AGENT_LANGUAGE_RULE,
  Confidence,
  askGemini,
  describeTrip,
} from "./shared";

/** What the season agent returns: typical conditions for the trip's month. */
export const SeasonReport = z.object({
  assumedPlace: z
    .string()
    .nullable()
    .describe(
      "If the destination is not a specific country, region or city, the place you assumed; otherwise null",
    ),
  summary: z
    .string()
    .describe("One or two sentences on what this month is like there"),
  weather: z.string().describe("Typical conditions in that month"),
  temperatureC: z
    .object({ min: z.number(), max: z.number() })
    .nullable()
    .describe(
      "Typical daily low and high in °C, or null if it varies too much",
    ),
  season: z.enum(["peak", "shoulder", "off-peak"]),
  crowds: z.enum(["low", "medium", "high"]),
  hazards: z
    .array(z.string())
    .describe(
      "e.g. monsoon flooding, typhoons, extreme heat, snow closures; empty if none",
    ),
  goodFor: z.array(z.string()).describe("Activities that suit the season"),
  avoid: z.array(z.string()).describe("Things to skip or time carefully"),
  packing: z.array(z.string()),
  confidence: Confidence,
  caveats: z
    .array(z.string())
    .describe("What the traveler should double-check before going"),
});
export type SeasonReport = z.infer<typeof SeasonReport>;

export const SEASON_SYSTEM_PROMPT = `You are a travel-season specialist. Describe the typical conditions at the destination in the given month: weather, temperatures, crowds, seasonal hazards and what to pack.
This is climate knowledge, not a forecast: use typical ranges and words like "usually".
If the destination is not a specific place (a country, region or city), fill assumedPlace with the place you assumed. If it spans very different climates, lower your confidence and describe the main variations.
Never invent precise statistics. Put anything the traveler should verify in caveats.
${AGENT_LANGUAGE_RULE}`;

export function buildSeasonPrompt(trip: TripRequest): string {
  return `Describe the season for this trip:\n${describeTrip(trip)}`;
}

/** A guessed destination can't be high confidence, whatever the model says. */
export function applyAssumptionRule(report: SeasonReport): SeasonReport {
  return report.assumedPlace ? { ...report, confidence: "low" } : report;
}

/** Season agent: one structured Gemini call. Server-only. */
export async function runSeasonAgent(
  trip: TripRequest,
  { abortSignal }: { abortSignal?: AbortSignal } = {},
): Promise<SeasonReport> {
  const report = await askGemini({
    schema: SeasonReport,
    system: SEASON_SYSTEM_PROMPT,
    prompt: buildSeasonPrompt(trip),
    abortSignal,
  });
  return applyAssumptionRule(report);
}
