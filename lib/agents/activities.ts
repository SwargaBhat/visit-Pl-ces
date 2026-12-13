import { z } from "zod";
import type { TripRequest } from "@/lib/itinerary";
import {
  AGENT_LANGUAGE_RULE,
  Confidence,
  askGemini,
  describeTrip,
} from "./shared";

/** What the activities expert returns: things to do, events and rainy-day backups. */
export const ActivitiesGuide = z.object({
  activities: z
    .array(
      z.object({
        name: z.string(),
        city: z.string(),
        type: z.enum([
          "experience",
          "outdoor",
          "class",
          "nightlife",
          "shopping",
          "wellness",
          "family",
        ]),
        why: z.string().describe("Why it suits these travelers"),
        interest: z
          .string()
          .nullable()
          .describe("Which of their interests it matches, or null"),
        hours: z.number().positive().describe("Typical duration"),
        suits: z
          .string()
          .describe("e.g. 'all ages', 'fit walkers', 'not for small children'"),
      }),
    )
    .min(3)
    .max(10),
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
  rainyDay: z
    .array(z.string())
    .max(5)
    .describe("Indoor backups if the weather turns"),
  confidence: Confidence,
});
export type ActivitiesGuide = z.infer<typeof ActivitiesGuide>;

export const ACTIVITIES_SYSTEM_PROMPT = `You are a travel activities expert. Suggest things these travelers can do at the destination (experiences, outdoor trips, classes, nightlife, shopping, wellness, family fun), not sights to look at.
Match activities to their stated interests first and to the group: ages, fitness and mobility. Mark which interest each one matches and who it suits.
Only list named, recurring events or festivals you are confident are usually held in the travel month, not generic ones like "spring markets"; an empty list is fine. Give typical timing, never a confirmed date, and say the dates must be checked.
Set interest to null when an activity matches none of their interests.
Suggest a few indoor rainy-day backups.
Keep to places near the likely bases and to what fits the days available. Never invent prices, opening hours or booking details.
Stay on activities: other specialists cover the route, places to stay, food, sights and costs. Don't list tours or visits of forts, palaces, temples or museums: the sights specialist covers them.
${AGENT_LANGUAGE_RULE}`;

export function buildActivitiesPrompt(trip: TripRequest): string {
  return `Suggest activities and events for this trip:\n${describeTrip(trip)}`;
}

/** Event dates move every year: make sure every event says to check them. */
export function markEventDates(guide: ActivitiesGuide): ActivitiesGuide {
  return {
    ...guide,
    events: guide.events.map((event) =>
      /check/i.test(event.when + event.note)
        ? event
        : { ...event, when: `${event.when} (check the dates)` },
    ),
  };
}

/** Activities expert: one structured Gemini call. Server-only. */
export async function runActivitiesAgent(
  trip: TripRequest,
  { abortSignal }: { abortSignal?: AbortSignal } = {},
): Promise<ActivitiesGuide> {
  const guide = await askGemini({
    schema: ActivitiesGuide,
    system: ACTIVITIES_SYSTEM_PROMPT,
    prompt: buildActivitiesPrompt(trip),
    abortSignal,
  });
  return markEventDates(guide);
}
