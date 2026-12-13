import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  AccommodationPlan,
  buildAccommodationPrompt,
} from "@/lib/agents/accommodation";
import { SAMPLE_TRIPS } from "./samples";

const plan: AccommodationPlan = {
  stays: [
    {
      city: "Kyoto",
      areas: [
        {
          name: "Higashiyama",
          why: "Walk to the old temples",
          goodFor: "first-timers",
        },
      ],
      type: "ryokan or small hotel",
      priceLevel: "mid-range",
      nightlyPerRoom: { min: 120, max: 220 },
    },
  ],
  bookingTips: ["Book early: April is blossom season."],
  accessibility: [],
  confidence: "high",
};

describe("accommodation expert", () => {
  it("accepts a well-formed plan", () => {
    assert.equal(AccommodationPlan.safeParse(plan).success, true);
  });

  it("rejects a backwards price range", () => {
    const backwards = {
      ...plan,
      stays: [{ ...plan.stays[0], nightlyPerRoom: { min: 300, max: 100 } }],
    };
    assert.equal(AccommodationPlan.safeParse(backwards).success, false);
  });

  it("needs 1 to 3 areas per city and at least one city", () => {
    const area = plan.stays[0].areas[0];
    const tooMany = {
      ...plan,
      stays: [{ ...plan.stays[0], areas: [area, area, area, area] }],
    };
    assert.equal(AccommodationPlan.safeParse(tooMany).success, false);
    const none = { ...plan, stays: [{ ...plan.stays[0], areas: [] }] };
    assert.equal(AccommodationPlan.safeParse(none).success, false);
    assert.equal(
      AccommodationPlan.safeParse({ ...plan, stays: [] }).success,
      false,
    );
  });

  it("rejects an unknown price level", () => {
    const fancy = { ...plan, stays: [{ ...plan.stays[0], priceLevel: "lux" }] };
    assert.equal(AccommodationPlan.safeParse(fancy).success, false);
  });

  it("tells the model who is travelling and the budget", () => {
    const prompt = buildAccommodationPrompt(SAMPLE_TRIPS["rajasthan-dec"]);
    for (const part of ["1 senior who walks slowly", "60000 INR", "3"]) {
      assert.ok(prompt.includes(part), `missing ${part}`);
    }
  });
});
