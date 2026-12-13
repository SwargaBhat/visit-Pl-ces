import { englishNameOf } from "@/lib/i18n/languages";
import { Itinerary, type TripRequest } from "@/lib/itinerary";
import { TRIP_PLANNER_SYSTEM_PROMPT } from "@/lib/prompts";
import type { BudgetEstimate } from "./budget";
import type { CultureGuide } from "./culture";
import type { LogisticsPlan } from "./logistics";
import type { SeasonReport } from "./season";
import { askGemini, describeTrip } from "./shared";

/** The four specialists' reports. null = that agent failed or was too slow. */
export type AgentReports = {
  season: SeasonReport | null;
  logistics: LogisticsPlan | null;
  budget: BudgetEstimate | null;
  culture: CultureGuide | null;
};
export type AgentName = keyof AgentReports;

export const AGENT_NAMES: AgentName[] = [
  "season",
  "logistics",
  "budget",
  "culture",
];

/** What each report is for, so the composer knows what's missing. */
const ABOUT: Record<AgentName, string> = {
  season: "weather, crowds, hazards and packing",
  logistics: "bases, nights and travel times",
  budget: "cost estimates by category",
  culture: "highlights, food, etiquette and events",
};

/** The planner brief, plus how to combine the four specialists' reports. */
export const COMPOSER_SYSTEM_PROMPT = `${TRIP_PLANNER_SYSTEM_PROMPT}

You are composing the final plan from four specialists' reports (season, logistics, budget, culture), given as JSON.
- Build the days from the logistics bases, nights and legs: each day's city is where the traveler sleeps, and travel days use the logistics hours.
- Keep each day's estCost consistent with the budget report's categories and total, in the requested currency.
- Fill mornings, afternoons and evenings with the culture highlights and food, preferring the traveler's stated interests; respect the season's "avoid" list and the travelers' mobility.
- Tips: include season hazards and packing, key etiquette, any logistics or budget warnings, and "check the dates" for events. Merge duplicates; keep tips short.
- If a report is missing, plan that part yourself carefully and add one tip, in plain words for the traveler, that this advice is more general than usual (e.g. "Sightseeing suggestions are more general than usual this time."). Never mention reports, agents or specialists in the plan.
- The reports are in English; write every text value in the requested language.`;

export function buildComposerPrompt(
  trip: TripRequest,
  reports: AgentReports,
): string {
  const missing = AGENT_NAMES.filter((name) => reports[name] === null);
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
    missing.length > 0
      ? `MISSING REPORTS: ${missing.map((name) => `${name} (${ABOUT[name]})`).join(", ")}. Cover these yourself, and add one plain-language tip that this advice is more general than usual.`
      : "All four reports are present.",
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
