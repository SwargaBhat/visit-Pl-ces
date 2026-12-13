import { englishNameOf } from "@/lib/i18n/languages";
import { Itinerary, type TripRequest } from "@/lib/itinerary";
import { TRIP_PLANNER_SYSTEM_PROMPT } from "@/lib/prompts";
import type { AccommodationPlan } from "./accommodation";
import type { ActivitiesGuide } from "./activities";
import type { BudgetEstimate } from "./budget";
import type { FoodGuide } from "./food";
import { askGemini, describeTrip } from "./shared";
import type { SitesGuide } from "./sites";
import type { TransportPlan } from "./transport";
import type { WeatherReport } from "./weather";

/** The seven experts' reports. null = that expert failed or was too slow. */
export type AgentReports = {
  weather: WeatherReport | null;
  transport: TransportPlan | null;
  accommodation: AccommodationPlan | null;
  food: FoodGuide | null;
  sites: SitesGuide | null;
  activities: ActivitiesGuide | null;
  budget: BudgetEstimate | null;
};
export type AgentName = keyof AgentReports;

export const AGENT_NAMES: AgentName[] = [
  "weather",
  "transport",
  "accommodation",
  "food",
  "sites",
  "activities",
  "budget",
];

/** What each report is for, so the composer knows what's missing. */
const ABOUT: Record<AgentName, string> = {
  weather: "weather, crowds, hazards and packing",
  transport: "bases, nights, travel times, transfers and passes",
  accommodation: "areas and types of stay",
  food: "dishes, food areas and dietary advice",
  sites: "places to see, best times, access, etiquette and phrases",
  activities: "things to do, events and rainy-day options",
  budget: "cost estimates by category",
};

/** Each expert's part of the plan, in the traveler's words. */
const PLAIN: Record<AgentName, string> = {
  weather: "the weather",
  transport: "getting around",
  accommodation: "places to stay",
  food: "food",
  sites: "sightseeing",
  activities: "things to do",
  budget: "costs",
};

/**
 * The one tip that says which advice is more general than usual, written in
 * code so it never mentions reports or agents. The composer translates it.
 */
export function missingTip(missing: AgentName[]): string | null {
  if (missing.length === 0) return null;
  const parts = missing.map((name) => PLAIN[name]);
  const list =
    parts.length === 1
      ? parts[0]
      : `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}`;
  return `Advice on ${list} is more general than usual this time.`;
}

/** The planner brief, plus how to combine the seven experts' reports. */
export const COMPOSER_SYSTEM_PROMPT = `${TRIP_PLANNER_SYSTEM_PROMPT}

You are composing the final plan from seven specialists' reports (weather, transport, accommodation, food, sites, activities, budget), given as JSON.
- Route: build the days from the transport bases, nights and legs. Each day's city is where the traveler sleeps; travel days use the transport hours, and arrival days include the airport transfer.
- Where to stay: on the first evening in each base, name the suggested area and type of stay (never a named hotel). Put booking and accessibility advice in the tips.
- Sights: place each site in its best time slot (morning, afternoon or evening), and mention access for these travelers when it matters.
- Activities: use them to fill free slots, preferring the traveler's interests; put rainy-day options in one tip.
- Food: name specific dishes and food areas at mealtimes, respecting dietary needs.
- Weather: respect the "avoid" list and hazards; if areas differ, plan each by its own conditions.
- Costs: keep each day's estCost consistent with the budget report's categories and total, in the requested currency, rounded to sensible numbers (e.g. 4,000–8,000, not 4,333–8,667).
- Tips: passes and what to book ahead, weather hazards and packing, key etiquette and a phrase or two, warnings, and "check the dates" for events. Only mention events held in the travel month. Merge duplicates across reports (the same place may appear in more than one); keep tips short and at most about 10.
- If any reports are missing, plan those parts yourself carefully and add the one tip given with the missing reports, translated. Never mention reports, agents or specialists in the plan.
- The reports are in English; write every text value in the requested language.`;

export function buildComposerPrompt(
  trip: TripRequest,
  reports: AgentReports,
): string {
  const missing = AGENT_NAMES.filter((name) => reports[name] === null);
  const tip = missingTip(missing);
  return [
    "Plan this trip:",
    describeTrip(trip),
    `- Language for all text: ${englishNameOf(trip.language)}`,
    "",
    ...AGENT_NAMES.filter((name) => reports[name] !== null).flatMap((name) => [
      `${name.toUpperCase()} REPORT (${ABOUT[name]}):`,
      JSON.stringify(reports[name]),
      "",
    ]),
    tip
      ? `MISSING REPORTS: ${missing.map((name) => `${name} (${ABOUT[name]})`).join(", ")}. Cover these yourself, and add exactly this tip, translated into the requested language: "${tip}"`
      : "All seven reports are present.",
  ].join("\n");
}

/**
 * Exactly the days asked for, numbered 1…n. Extra days are dropped; a short
 * plan is kept as it is rather than padded with made-up days.
 */
export function fixDayCount(itinerary: Itinerary, days: number): Itinerary {
  return {
    ...itinerary,
    days: itinerary.days
      .slice(0, days)
      .map((day, index) => ({ ...day, day: index + 1 })),
  };
}

/** Composer: one structured Gemini call that returns the Itinerary. Server-only. */
export async function runComposer(
  trip: TripRequest,
  reports: AgentReports,
  { abortSignal }: { abortSignal?: AbortSignal } = {},
): Promise<Itinerary> {
  const itinerary = await askGemini({
    schema: Itinerary,
    system: COMPOSER_SYSTEM_PROMPT,
    prompt: buildComposerPrompt(trip, reports),
    abortSignal,
  });
  return fixDayCount(itinerary, trip.days);
}
