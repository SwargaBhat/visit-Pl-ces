import { z } from "zod";
import type { TripRequest } from "@/lib/itinerary";
import {
  AGENT_LANGUAGE_RULE,
  Confidence,
  askGemini,
  describeTrip,
} from "./shared";

const TemperatureC = z
  .object({ min: z.number(), max: z.number() })
  .nullable()
  .describe("Typical daily low and high in °C, or null if it varies too much");

/** What the weather expert returns: typical conditions for the trip's month. */
export const WeatherReport = z.object({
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
  temperatureC: TemperatureC,
  byArea: z
    .array(
      z.object({
        area: z.string(),
        conditions: z.string(),
        temperatureC: TemperatureC,
      }),
    )
    .describe(
      "Only when places on the route have clearly different weather; else empty",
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
export type WeatherReport = z.infer<typeof WeatherReport>;

export const WEATHER_SYSTEM_PROMPT = `You are a travel weather specialist. Describe the typical conditions at the destination in the given month: weather, temperatures, crowds, seasonal hazards and what to pack.
This is climate knowledge, not a forecast: use typical ranges and words like "usually".
If the destination is not a specific place (a country, region or city), fill assumedPlace with the place you assumed.
If the destination spans different climates (for example a dry region and a monsoon coast), describe each in byArea; otherwise leave byArea empty.
Never invent precise statistics. Put anything the traveler should verify in caveats.
${AGENT_LANGUAGE_RULE}`;

export function buildWeatherPrompt(trip: TripRequest): string {
  return `Describe the weather and season for this trip:\n${describeTrip(trip)}`;
}

/** A guessed destination can't be high confidence, whatever the model says. */
export function applyAssumptionRule(report: WeatherReport): WeatherReport {
  return report.assumedPlace ? { ...report, confidence: "low" } : report;
}

/** Weather expert: one structured Gemini call. Server-only. */
export async function runWeatherAgent(
  trip: TripRequest,
  { abortSignal }: { abortSignal?: AbortSignal } = {},
): Promise<WeatherReport> {
  const report = await askGemini({
    schema: WeatherReport,
    system: WEATHER_SYSTEM_PROMPT,
    prompt: buildWeatherPrompt(trip),
    abortSignal,
  });
  return applyAssumptionRule(report);
}
