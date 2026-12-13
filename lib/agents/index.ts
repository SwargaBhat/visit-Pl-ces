import type { Itinerary, TripRequest } from "@/lib/itinerary";
import { runAccommodationAgent } from "./accommodation";
import { runActivitiesAgent } from "./activities";
import { runBudgetAgent } from "./budget";
import {
  AGENT_NAMES,
  runComposer,
  type AgentName,
  type AgentReports,
} from "./composer";
import { runFoodAgent } from "./food";
import { runSitesAgent } from "./sites";
import { runTransportAgent } from "./transport";
import { runWeatherAgent } from "./weather";

/*
 * The M2 multi-agent planner. Server-only: import from app/api/** only.
 *
 *   trip ─▶ weather ───────┐
 *        ─▶ transport ─────┤
 *        ─▶ accommodation ─┤
 *        ─▶ food ──────────┤  (in parallel, each capped)  ─▶ composer ─▶ Itinerary
 *        ─▶ sites ─────────┤
 *        ─▶ activities ────┤
 *        ─▶ budget ────────┘
 */

type RunOptions = { abortSignal?: AbortSignal };
type Agents = {
  [K in AgentName]: (
    trip: TripRequest,
    options: RunOptions,
  ) => Promise<NonNullable<AgentReports[K]>>;
};
type Composer = (
  trip: TripRequest,
  reports: AgentReports,
  options: RunOptions,
) => Promise<Itinerary>;

const REAL_AGENTS: Agents = {
  weather: runWeatherAgent,
  transport: runTransportAgent,
  accommodation: runAccommodationAgent,
  food: runFoodAgent,
  sites: runSitesAgent,
  activities: runActivitiesAgent,
  budget: runBudgetAgent,
};

/** Each agent gets this long; a slow one is skipped, not waited for. */
export const AGENT_TIMEOUT_MS = 25_000;

/**
 * A short, safe label for why an expert failed, e.g. "TimeoutError" or
 * "AI_RetryError 503". Only the error's name and HTTP status: never its
 * message, which may echo request details.
 */
export function failureLabel(error: unknown): string {
  if (typeof error !== "object" || error === null) return "unknown";
  const { name, statusCode, lastError } = error as {
    name?: string;
    statusCode?: number;
    lastError?: { statusCode?: number };
  };
  const status = statusCode ?? lastError?.statusCode;
  return [name ?? "Error", status].filter(Boolean).join(" ");
}

/** Thrown when no specialist answered, so there is nothing to compose. */
export class AllAgentsFailedError extends Error {
  constructor(cause: unknown) {
    super("All seven planning experts failed.", { cause });
    this.name = "AllAgentsFailedError";
  }
}

/**
 * Runs the seven experts in parallel with Promise.all, then the composer.
 * An expert failing or timing out doesn't stop the plan: its report is null
 * and the composer covers that part. Tests pass fake agents and composer.
 */
export async function planTrip(
  trip: TripRequest,
  {
    abortSignal,
    agents = REAL_AGENTS,
    composer = runComposer,
    agentTimeoutMs = AGENT_TIMEOUT_MS,
  }: {
    abortSignal?: AbortSignal;
    agents?: Agents;
    composer?: Composer;
    agentTimeoutMs?: number;
  } = {},
): Promise<{ itinerary: Itinerary; missing: AgentName[] }> {
  let firstError: unknown;
  const failures: string[] = [];

  async function safely<K extends AgentName>(name: K) {
    const signals = [AbortSignal.timeout(agentTimeoutMs)];
    if (abortSignal) signals.push(abortSignal);
    try {
      return await agents[name](trip, {
        abortSignal: AbortSignal.any(signals),
      });
    } catch (error) {
      // The whole request ran out of time: stop, don't compose.
      if (abortSignal?.aborted) throw error;
      firstError ??= error;
      failures.push(`${name} (${failureLabel(error)})`);
      return null;
    }
  }

  const [weather, transport, accommodation, food, sites, activities, budget] =
    await Promise.all([
      safely("weather"),
      safely("transport"),
      safely("accommodation"),
      safely("food"),
      safely("sites"),
      safely("activities"),
      safely("budget"),
    ]);
  const reports: AgentReports = {
    weather,
    transport,
    accommodation,
    food,
    sites,
    activities,
    budget,
  };
  const missing = AGENT_NAMES.filter((name) => reports[name] === null);

  if (missing.length === AGENT_NAMES.length) {
    throw new AllAgentsFailedError(firstError);
  }
  if (missing.length > 0) {
    // Names and error types only: messages may echo request details.
    console.warn("Planning without:", failures.join(", "));
  }

  const itinerary = await composer(trip, reports, { abortSignal });
  return { itinerary, missing };
}
