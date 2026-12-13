import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { AccommodationPlan } from "@/lib/agents/accommodation";
import type { ActivitiesGuide } from "@/lib/agents/activities";
import type { BudgetEstimate } from "@/lib/agents/budget";
import {
  AGENT_NAMES,
  buildComposerPrompt,
  fixDayCount,
  missingTip,
  type AgentReports,
} from "@/lib/agents/composer";
import type { FoodGuide } from "@/lib/agents/food";
import {
  AllAgentsFailedError,
  failureLabel,
  planTrip,
} from "@/lib/agents/index";
import type { SitesGuide } from "@/lib/agents/sites";
import type { TransportPlan } from "@/lib/agents/transport";
import type { WeatherReport } from "@/lib/agents/weather";
import type { Itinerary, TripRequest } from "@/lib/itinerary";
import { itinerary } from "../fixtures";
import { SAMPLE_TRIPS } from "./samples";

const trip = SAMPLE_TRIPS.japan;

// Minimal stand-ins: the composer tests care about who answered, not what.
const weather = { summary: "Spring." } as WeatherReport;
const transport = { pace: "moderate" } as TransportPlan;
const accommodation = { confidence: "high" } as AccommodationPlan;
const food = { mealCustoms: ["No tipping."] } as FoodGuide;
const sites = { etiquette: ["Bow."] } as SitesGuide;
const activities = { rainyDay: ["Museum"] } as ActivitiesGuide;
const budget = { verdict: "tight" } as BudgetEstimate;
const all: AgentReports = {
  weather,
  transport,
  accommodation,
  food,
  sites,
  activities,
  budget,
};
/** Every expert replaced by the same fake. */
const everyone = (fake: unknown) =>
  Object.fromEntries(AGENT_NAMES.map((name) => [name, fake]));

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
    ...Object.fromEntries(AGENT_NAMES.map((name) => [name, ok(all[name])])),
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
  it("passes all seven reports to the composer", async () => {
    const { calls, composer } = recordingComposer();
    const result = await planTrip(trip, { agents: fakes(), composer });
    assert.deepEqual(calls[0], all);
    assert.deepEqual(result.missing, []);
    assert.equal(result.itinerary, itinerary);
  });

  it("runs the agents at the same time, not one after another", async () => {
    const slow =
      <T>(value: T) =>
      async () => (await sleep(100), value);
    const started = Date.now();
    await planTrip(trip, {
      agents: fakes(
        Object.fromEntries(AGENT_NAMES.map((name) => [name, slow(all[name])])),
      ),
      composer: recordingComposer().composer,
    });
    assert.ok(Date.now() - started < 300, "seven 100 ms agents took 300 ms+");
  });

  it("keeps planning when one agent fails", async () => {
    const { calls, composer } = recordingComposer();
    const result = await planTrip(trip, {
      agents: fakes({ budget: fail }),
      composer,
    });
    assert.equal(calls[0].budget, null);
    assert.equal(calls[0].weather, weather);
    assert.deepEqual(result.missing, ["budget"]);
  });

  it("keeps planning when several experts fail", async () => {
    const { calls, composer } = recordingComposer();
    const result = await planTrip(trip, {
      agents: fakes({ food: fail, accommodation: fail, activities: fail }),
      composer,
    });
    assert.deepEqual(result.missing, ["accommodation", "food", "activities"]);
    assert.equal(calls[0].sites, sites);
  });

  it("plans from a single expert if it is the only one left", async () => {
    const { calls, composer } = recordingComposer();
    const result = await planTrip(trip, {
      agents: fakes({ ...everyone(fail), transport: async () => transport }),
      composer,
    });
    assert.equal(result.missing.length, 6);
    assert.equal(calls[0].transport, transport);
  });

  it("skips an agent that is too slow", async () => {
    const { calls, composer } = recordingComposer();
    const result = await planTrip(trip, {
      agents: fakes({ sites: hang }),
      composer,
      agentTimeoutMs: 50,
    });
    assert.equal(calls[0].sites, null);
    assert.deepEqual(result.missing, ["sites"]);
  });

  it("gives up with a clear error when every agent fails", async () => {
    const { calls, composer } = recordingComposer();
    await assert.rejects(
      planTrip(trip, {
        agents: fakes(everyone(fail)),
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
      agents: fakes(everyone(hang)),
      composer: recordingComposer().composer,
    });
    controller.abort(new DOMException("Timed out", "TimeoutError"));
    await assert.rejects(pending, { name: "TimeoutError" });
  });
});

describe("failureLabel", () => {
  it("gives the error type and HTTP status, never the message", () => {
    const busy = Object.assign(new Error("secret request details"), {
      name: "AI_RetryError",
      lastError: { statusCode: 503 },
    });
    assert.equal(failureLabel(busy), "AI_RetryError 503");
    assert.equal(
      failureLabel(new DOMException("x", "TimeoutError")),
      "TimeoutError",
    );
    assert.equal(failureLabel("oops"), "unknown");
  });
});

describe("composer prompt", () => {
  const reports: AgentReports = { ...all, budget: null, food: null };

  it("includes the trip, the language and each report", () => {
    const prompt = buildComposerPrompt({ ...trip, language: "hi" }, reports);
    assert.ok(prompt.includes("Japan: Kyoto and Osaka"));
    assert.ok(prompt.includes("Language for all text: Hindi"));
    for (const name of [
      "WEATHER",
      "TRANSPORT",
      "ACCOMMODATION",
      "SITES",
      "ACTIVITIES",
    ]) {
      assert.ok(prompt.includes(`${name} REPORT`), `missing ${name}`);
    }
    assert.ok(prompt.includes(JSON.stringify(weather)));
  });

  it("names the missing reports", () => {
    const prompt = buildComposerPrompt(trip, reports);
    assert.match(prompt, /MISSING REPORTS: food \(.*\), budget/);
    assert.ok(!prompt.includes("BUDGET REPORT"));
    assert.ok(!prompt.includes("FOOD REPORT"));
  });

  it("gives the exact plain-language tip for what's missing", () => {
    assert.ok(
      buildComposerPrompt(trip, reports).includes(
        '"Advice on food and costs is more general than usual this time."',
      ),
    );
  });

  it("says when every report is present", () => {
    const prompt = buildComposerPrompt(trip, all);
    assert.ok(prompt.includes("All seven reports are present."));
  });
});

describe("missingTip", () => {
  it("names only the missing parts, in the traveler's words", () => {
    assert.equal(missingTip([]), null);
    assert.equal(
      missingTip(["sites"]),
      "Advice on sightseeing is more general than usual this time.",
    );
    assert.equal(
      missingTip(["weather", "accommodation", "food"]),
      "Advice on the weather, places to stay and food is more general than usual this time.",
    );
  });

  it("never mentions reports, agents or specialists", () => {
    assert.doesNotMatch(
      missingTip([...AGENT_NAMES]) ?? "",
      /report|agent|specialist|expert/i,
    );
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
