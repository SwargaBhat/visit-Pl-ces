import type { Itinerary, TripRequest } from "@/lib/itinerary";
import { runBudgetAgent } from "./budget";
import {
  AGENT_NAMES,
  runComposer,
  type AgentName,
  type AgentReports,
} from "./composer";
import { runCultureAgent } from "./culture";
import { runLogisticsAgent } from "./logistics";
import { runSeasonAgent } from "./season";

/*
 * The M2 multi-agent planner. Server-only: import from app/api/** only.
 *
 *   trip ─▶ season ─┐
 *        ─▶ logistics ─┤  (in parallel, each capped)  ─▶ composer ─▶ Itinerary
 *        ─▶ budget ─┤
 *        ─▶ culture ─┘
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
  season: runSeasonAgent,
  logistics: runLogisticsAgent,
  budget: runBudgetAgent,
  culture: runCultureAgent,
};

/** Each agent gets this long; a slow one is skipped, not waited for. */
export const AGENT_TIMEOUT_MS = 25_000;

/** Thrown when no specialist answered, so there is nothing to compose. */
export class AllAgentsFailedError extends Error {
  constructor(cause: unknown) {
    super("All four planning agents failed.", { cause });
    this.name = "AllAgentsFailedError";
  }
}

/**
 * Runs the four agents in parallel with Promise.all, then the composer.
 * One agent failing or timing out doesn't stop the plan: its report is null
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
      return null;
    }
  }

  const [season, logistics, budget, culture] = await Promise.all([
    safely("season"),
    safely("logistics"),
    safely("budget"),
    safely("culture"),
  ]);
  const reports: AgentReports = { season, logistics, budget, culture };
  const missing = AGENT_NAMES.filter((name) => reports[name] === null);

  if (missing.length === AGENT_NAMES.length) {
    throw new AllAgentsFailedError(firstError);
  }
  if (missing.length > 0) {
    // Names only: errors may echo request details.
    console.warn("Planning without:", missing.join(", "));
  }

  const itinerary = await composer(trip, reports, { abortSignal });
  return { itinerary, missing };
}
