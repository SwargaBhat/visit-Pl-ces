import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  TransportPlan,
  buildTransportPrompt,
  checkNights,
  totalNights,
} from "@/lib/agents/transport";
import { SAMPLE_TRIPS } from "./samples";

const plan: TransportPlan = {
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
  airportTransfers: [
    { city: "Kyoto", how: "Haruka express from Kansai Airport", hours: 1.5 },
  ],
  localTransport: [
    { city: "Kyoto", options: ["Buses and subway with an IC card"] },
    { city: "Osaka", options: ["Subway with an IC card"] },
  ],
  passes: [
    { name: "ICOCA card", worthIt: "Yes: one tap for every train and bus." },
  ],
  bookAhead: ["Haruka seats in cherry-blossom season"],
  pace: "moderate",
  warnings: [],
  confidence: "high",
};

describe("transport expert", () => {
  it("accepts a well-formed plan", () => {
    assert.equal(TransportPlan.safeParse(plan).success, true);
  });

  it("rejects impossible journeys and stays", () => {
    const backwards = { ...plan, arrival: { ...plan.arrival, hours: -2 } };
    assert.equal(TransportPlan.safeParse(backwards).success, false);
    const noNights = {
      ...plan,
      bases: [{ city: "Kyoto", nights: 0, why: "x" }],
    };
    assert.equal(TransportPlan.safeParse(noNights).success, false);
    assert.equal(
      TransportPlan.safeParse({ ...plan, bases: [] }).success,
      false,
    );
  });

  it("needs each city's options as a list and a positive transfer time", () => {
    assert.equal(
      TransportPlan.safeParse({ ...plan, localTransport: ["IC card"] }).success,
      false,
    );
    const instant = {
      ...plan,
      airportTransfers: [{ city: "Kyoto", how: "Train", hours: 0 }],
    };
    assert.equal(TransportPlan.safeParse(instant).success, false);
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
    const prompt = buildTransportPrompt(SAMPLE_TRIPS.japan);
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
