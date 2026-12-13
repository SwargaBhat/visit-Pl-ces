import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { BudgetEstimate } from "@/lib/agents/budget";
import {
  buildComposerPrompt,
  fixDayCount,
  type AgentReports,
} from "@/lib/agents/composer";
import type { CultureGuide } from "@/lib/agents/culture";
import { AllAgentsFailedError, planTrip } from "@/lib/agents/index";
import type { LogisticsPlan } from "@/lib/agents/logistics";
import type { SeasonReport } from "@/lib/agents/season";
import type { Itinerary, TripRequest } from "@/lib/itinerary";
import { itinerary } from "../fixtures";
import { SAMPLE_TRIPS } from "./samples";

const trip = SAMPLE_TRIPS.japan;

// Minimal stand-ins: the composer tests care about who answered, not what.
const season = { summary: "Spring." } as SeasonReport;
const logistics = { pace: "moderate" } as LogisticsPlan;
const budget = { verdict: "tight" } as BudgetEstimate;
const culture = { confidence: "high" } as CultureGuide;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const fail = async (): Promise<never> => {
  throw new Error("model down");
};
/** Never answers until it is aborted, like a hung model call. */
const hang = (
  _trip: TripRequest,
  { abortSignal }: { abortSignal?: AbortSignal },
) =>
  new Promise<never>((_, reject) =>
    abortSignal?.addEventListener("abort", () => reject(abortSignal.reason)),
  );

function fakes(overrides: Partial<Record<keyof AgentReports, unknown>> = {}) {
  const ok =
    <T>(value: T) =>
    async () =>
      value;
  return {
    season: ok(season),
    logistics: ok(logistics),
    budget: ok(budget),
    culture: ok(culture),
    ...overrides,
  } as Parameters<typeof planTrip>[1] extends infer O
    ? O extends { agents?: infer A }
      ? NonNullable<A>
      : never
    : never;
}

/** A composer that records what it was given. */
function recordingComposer() {
  const calls: AgentReports[] = [];
  const composer = async (_trip: TripRequest, reports: AgentReports) => {
    calls.push(reports);
    return itinerary;
  };
  return { calls, composer };
}

describe("planTrip (parallel agents + composer)", () => {
  it("passes all four reports to the composer", async () => {
    const { calls, composer } = recordingComposer();
    const result = await planTrip(trip, { agents: fakes(), composer });
    assert.deepEqual(calls[0], { season, logistics, budget, culture });
    assert.deepEqual(result.missing, []);
    assert.equal(result.itinerary, itinerary);
  });

  it("runs the agents at the same time, not one after another", async () => {
    const slow =
      <T>(value: T) =>
      async () => (await sleep(100), value);
    const started = Date.now();
    await planTrip(trip, {
      agents: fakes({
        season: slow(season),
        logistics: slow(logistics),
        budget: slow(budget),
        culture: slow(culture),
      }),
      composer: recordingComposer().composer,
    });
    assert.ok(Date.now() - started < 300, "four 100 ms agents took 300 ms+");
  });

  it("keeps planning when one agent fails", async () => {
    const { calls, composer } = recordingComposer();
    const result = await planTrip(trip, {
      agents: fakes({ budget: fail }),
      composer,
    });
    assert.equal(calls[0].budget, null);
    assert.equal(calls[0].season, season);
    assert.deepEqual(result.missing, ["budget"]);
  });

  it("skips an agent that is too slow", async () => {
    const { calls, composer } = recordingComposer();
    const result = await planTrip(trip, {
      agents: fakes({ culture: hang }),
      composer,
      agentTimeoutMs: 50,
    });
    assert.equal(calls[0].culture, null);
    assert.deepEqual(result.missing, ["culture"]);
  });

  it("gives up with a clear error when every agent fails", async () => {
    const { calls, composer } = recordingComposer();
    await assert.rejects(
      planTrip(trip, {
        agents: fakes({
          season: fail,
          logistics: fail,
          budget: fail,
          culture: fail,
        }),
        composer,
      }),
      (error: unknown) =>
        error instanceof AllAgentsFailedError &&
        (error.cause as Error).message === "model down",
    );
    assert.equal(calls.length, 0, "the composer should not run");
  });

  it("stops when the whole request runs out of time", async () => {
    const controller = new AbortController();
    const pending = planTrip(trip, {
      abortSignal: controller.signal,
      agents: fakes({
        season: hang,
        logistics: hang,
        budget: hang,
        culture: hang,
      }),
      composer: recordingComposer().composer,
    });
    controller.abort(new DOMException("Timed out", "TimeoutError"));
    await assert.rejects(pending, { name: "TimeoutError" });
  });
});

describe("composer prompt", () => {
  const reports: AgentReports = { season, logistics, budget: null, culture };

  it("includes the trip, the language and each report", () => {
    const prompt = buildComposerPrompt({ ...trip, language: "hi" }, reports);
    assert.ok(prompt.includes("Japan: Kyoto and Osaka"));
    assert.ok(prompt.includes("Language for all text: Hindi"));
    assert.ok(prompt.includes("SEASON REPORT"));
    assert.ok(prompt.includes(JSON.stringify(season)));
  });

  it("names the missing reports", () => {
    const prompt = buildComposerPrompt(trip, reports);
    assert.match(prompt, /MISSING REPORTS: budget/);
    assert.ok(!prompt.includes("BUDGET REPORT"));
  });

  it("says when every report is present", () => {
    const prompt = buildComposerPrompt(trip, { ...reports, budget });
    assert.ok(prompt.includes("All four reports are present."));
  });
});

describe("fixDayCount", () => {
  const threeDays: Itinerary = {
    ...itinerary,
    days: [
      itinerary.days[0],
      itinerary.days[1],
      { ...itinerary.days[1], day: 7 },
    ],
  };

  it("drops extra days and renumbers 1…n", () => {
    const fixed = fixDayCount(threeDays, 2);
    assert.equal(fixed.days.length, 2);
    assert.deepEqual(
      fixed.days.map((d) => d.day),
      [1, 2],
    );
  });

  it("renumbers without inventing missing days", () => {
    const fixed = fixDayCount(threeDays, 5);
    assert.deepEqual(
      fixed.days.map((d) => d.day),
      [1, 2, 3],
    );
  });
});
