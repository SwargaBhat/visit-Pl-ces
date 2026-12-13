import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  BudgetEstimate,
  buildBudgetPrompt,
  reconcile,
  sumRanges,
} from "@/lib/agents/budget";
import { SAMPLE_TRIPS } from "./samples";

const estimate: BudgetEstimate = {
  currency: "EUR",
  categories: {
    gettingThere: { min: 1200, max: 1600 },
    stays: { min: 500, max: 800 },
    food: { min: 250, max: 400 },
    localTransport: { min: 80, max: 120 },
    activities: { min: 100, max: 200 },
  },
  total: { min: 2130, max: 3120 },
  verdict: "tight",
  savingTips: ["Stay in Osaka, where hotels cost less."],
  assumptions: ["Mid-range hotels, 2 adults sharing a room"],
  confidence: "medium",
};

describe("budget agent", () => {
  it("accepts a well-formed estimate", () => {
    assert.equal(BudgetEstimate.safeParse(estimate).success, true);
  });

  it("rejects ranges that run backwards or go negative", () => {
    const backwards = {
      ...estimate,
      categories: { ...estimate.categories, food: { min: 400, max: 250 } },
    };
    assert.equal(BudgetEstimate.safeParse(backwards).success, false);
    const negative = { ...estimate, total: { min: -1, max: 10 } };
    assert.equal(BudgetEstimate.safeParse(negative).success, false);
  });

  it("adds up the categories", () => {
    assert.deepEqual(sumRanges(estimate.categories), { min: 2130, max: 3120 });
  });

  it("replaces a total that doesn't match its categories", () => {
    const wrong = { ...estimate, total: { min: 900, max: 1100 } };
    assert.deepEqual(reconcile(wrong, 3000).total, { min: 2130, max: 3120 });
  });

  it("keeps a total within 10% of the sum", () => {
    const close = { ...estimate, total: { min: 2200, max: 3000 } };
    assert.deepEqual(reconcile(close, 3000).total, { min: 2200, max: 3000 });
  });

  it("sets the verdict from the budget and the total", () => {
    assert.equal(reconcile(estimate, 3500).verdict, "comfortable");
    assert.equal(reconcile(estimate, 3000).verdict, "tight");
    assert.equal(reconcile(estimate, 300).verdict, "over");
  });

  it("gives the model the budget and currency", () => {
    const prompt = buildBudgetPrompt(SAMPLE_TRIPS.japan);
    assert.ok(prompt.includes("3000 EUR"));
    assert.ok(prompt.includes("2 adults"));
  });
});
