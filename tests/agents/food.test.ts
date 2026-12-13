import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { FoodGuide, buildFoodPrompt, fixDietaryTags } from "@/lib/agents/food";
import { SAMPLE_TRIPS } from "./samples";

const dish = {
  dish: "Yudofu",
  where: "Kyoto, near Nanzen-ji",
  note: "Simmered tofu; ask for no fish stock.",
  dietary: ["vegetarian" as const],
};

const guide: FoodGuide = {
  dishes: [dish, { ...dish, dish: "Okonomiyaki" }, { ...dish, dish: "Mochi" }],
  foodAreas: [{ name: "Nishiki Market", city: "Kyoto", why: "Street food" }],
  mealCustoms: ["No tipping."],
  dietaryNotes: ["Dashi often contains fish; ask for kombu dashi."],
  confidence: "high",
};

describe("food expert", () => {
  it("accepts a well-formed guide", () => {
    assert.equal(FoodGuide.safeParse(guide).success, true);
  });

  it("needs 3 to 10 dishes", () => {
    assert.equal(
      FoodGuide.safeParse({ ...guide, dishes: [dish] }).success,
      false,
    );
    assert.equal(
      FoodGuide.safeParse({ ...guide, dishes: Array(11).fill(dish) }).success,
      false,
    );
  });

  it("rejects unknown dietary tags", () => {
    const odd = {
      ...guide,
      dishes: [{ ...dish, dietary: ["keto"] }, dish, dish],
    };
    assert.equal(FoodGuide.safeParse(odd).success, false);
  });

  it("never calls a dish with meat or fish vegetarian", () => {
    const mixed = {
      ...dish,
      dish: "Kushikatsu",
      dietary: ["vegetarian" as const, "contains-meat" as const],
    };
    const fixed = fixDietaryTags({ ...guide, dishes: [mixed, dish, dish] });
    assert.deepEqual(fixed.dishes[0].dietary, ["contains-meat"]);
    assert.deepEqual(fixed.dishes[1].dietary, ["vegetarian"]);
  });

  it("tells the model about dietary needs and interests", () => {
    const prompt = buildFoodPrompt(SAMPLE_TRIPS["japan-vegetarian"]);
    for (const part of ["vegetarian", "temples, food", "Kyoto"]) {
      assert.ok(prompt.includes(part), `missing ${part}`);
    }
  });
});
