import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  LogisticsPlan,
  buildLogisticsPrompt,
  checkNights,
  totalNights,
} from "@/lib/agents/logistics";
import { SAMPLE_TRIPS } from "./samples";

const plan: LogisticsPlan = {
  arrival: {
    from: "Mangalore",
    to: "Kyoto",
    mode: "flight + train",
    hours: 16,
    note: "Via Bengaluru to Osaka Kansai, then the Haruka train.",
  },
  bases: [
    { city: "Kyoto", nights: 3, why: "Temples" },
    { city: "Osaka", nights: 1, why: "Food, near the airport" },
  ],
  legs: [
    {
      from: "Kyoto",
      to: "Osaka",
      mode: "train",
      hours: 1,
      note: "Frequent trains.",
    },
  ],
  departure: null,
  localTransport: ["IC card for trains and buses"],
  pace: "moderate",
  warnings: [],
  confidence: "high",
};

describe("logistics agent", () => {
  it("accepts a well-formed plan", () => {
    assert.equal(LogisticsPlan.safeParse(plan).success, true);
  });

  it("rejects impossible journeys and stays", () => {
    const backwards = { ...plan, arrival: { ...plan.arrival, hours: -2 } };
    assert.equal(LogisticsPlan.safeParse(backwards).success, false);
    const noNights = {
      ...plan,
      bases: [{ city: "Kyoto", nights: 0, why: "x" }],
    };
    assert.equal(LogisticsPlan.safeParse(noNights).success, false);
    assert.equal(
      LogisticsPlan.safeParse({ ...plan, bases: [] }).success,
      false,
    );
  });

  it("counts nights across bases", () => {
    assert.equal(totalNights(plan), 4);
  });

  it("warns, rather than fails, when nights exceed the days", () => {
    assert.deepEqual(checkNights(plan, 5).warnings, []);
    const warned = checkNights(plan, 3);
    assert.equal(warned.warnings.length, 1);
    assert.match(warned.warnings[0], /4 nights/);
  });

  it("gives the model every trip detail it needs", () => {
    const prompt = buildLogisticsPrompt(SAMPLE_TRIPS.japan);
    for (const part of [
      "Mangalore",
      "Japan: Kyoto and Osaka",
      "5",
      "2 adults",
    ]) {
      assert.ok(prompt.includes(part), `missing ${part}`);
    }
  });
});
