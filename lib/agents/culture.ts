import { z } from "zod";
import type { TripRequest } from "@/lib/itinerary";
import {
  AGENT_LANGUAGE_RULE,
  Confidence,
  askGemini,
  describeTrip,
} from "./shared";

/** What the culture agent returns: what to see, eat and know there. */
export const CultureGuide = z.object({
  highlights: z
    .array(
      z.object({
        name: z.string(),
        city: z.string(),
        why: z.string().describe("Why it suits these travelers"),
        interest: z
          .string()
          .nullable()
          .describe("Which of their interests it matches, or null"),
      }),
    )
    .min(3)
    .max(12),
  food: z
    .array(z.object({ dish: z.string(), where: z.string(), note: z.string() }))
    .max(8),
  etiquette: z.array(z.string()).max(8),
  events: z
    .array(
      z.object({
        name: z.string(),
        city: z.string(),
        when: z.string().describe("Typical timing, e.g. 'usually early April'"),
        note: z.string(),
      }),
    )
    .describe(
      "Festivals or events usually held that month; empty if none known",
    ),
  phrases: z
    .array(z.object({ phrase: z.string(), meaning: z.string() }))
    .max(6),
  travelerNotes: z
    .array(z.string())
    .describe("Advice for these travelers' ages and mobility"),
  confidence: Confidence,
});
export type CultureGuide = z.infer<typeof CultureGuide>;

export const CULTURE_SYSTEM_PROMPT = `You are a local culture guide. Suggest what these travelers should see, eat and know at the destination.
Match highlights to their stated interests first; mark which interest each one matches.
Include respectful etiquette and a few useful local phrases with their meaning.
Only list events that are usually held in the travel month. Give typical timing, never a confirmed date, and say the dates must be checked.
Never invent opening hours, prices or booking details. Keep place names recognisable.
Think about the travelers' ages and mobility.
Stay on culture: other specialists cover weather, routes and costs.
${AGENT_LANGUAGE_RULE}`;

export function buildCulturePrompt(trip: TripRequest): string {
  return `Suggest highlights, food and culture tips for this trip:\n${describeTrip(trip)}`;
}

/** Event dates move every year: make sure every event says to check them. */
export function markEventDates(guide: CultureGuide): CultureGuide {
  return {
    ...guide,
    events: guide.events.map((event) =>
      /check/i.test(event.when + event.note)
        ? event
        : { ...event, when: `${event.when} (check the dates)` },
    ),
  };
}

/** Culture agent: one structured Gemini call. Server-only. */
export async function runCultureAgent(
  trip: TripRequest,
  { abortSignal }: { abortSignal?: AbortSignal } = {},
): Promise<CultureGuide> {
  const guide = await askGemini({
    schema: CultureGuide,
    system: CULTURE_SYSTEM_PROMPT,
    prompt: buildCulturePrompt(trip),
    abortSignal,
  });
  return markEventDates(guide);
}
