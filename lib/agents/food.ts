import { z } from "zod";
import type { TripRequest } from "@/lib/itinerary";
import {
  AGENT_LANGUAGE_RULE,
  Confidence,
  askGemini,
  describeTrip,
} from "./shared";

export const DietaryTag = z.enum([
  "vegetarian",
  "vegan",
  "contains-meat",
  "contains-fish",
  "contains-pork",
]);

/** What the food expert returns: what to eat, where, and how. */
export const FoodGuide = z.object({
  dishes: z
    .array(
      z.object({
        dish: z.string(),
        where: z.string().describe("A city, area or kind of place to find it"),
        note: z.string(),
        dietary: z
          .array(DietaryTag)
          .describe("Every tag that applies, e.g. ['vegetarian']"),
      }),
    )
    .min(3)
    .max(10),
  foodAreas: z
    .array(z.object({ name: z.string(), city: z.string(), why: z.string() }))
    .max(6)
    .describe("Markets, streets or districts known for food"),
  mealCustoms: z
    .array(z.string())
    .describe("Meal times, reservations, tipping, table manners"),
  dietaryNotes: z
    .array(z.string())
    .describe(
      "How easy vegetarian, vegan, halal, Jain or allergy-friendly food is to find",
    ),
  confidence: Confidence,
});
export type FoodGuide = z.infer<typeof FoodGuide>;

export const FOOD_SYSTEM_PROMPT = `You are a travel food expert. Suggest dishes from the destination (never the starting city) these travelers should try and where to find them, the best food areas or markets, local meal customs, and how easy it is to eat to their dietary needs.
If food is among their interests, give 8–10 dishes; otherwise give only 3–6.
Respect any dietary needs mentioned in the travelers or interests. If anyone is vegetarian or vegan, most dishes must be ones they can eat; for any other dish, say in its note what they can order there instead. Say in dietaryNotes how to ask for it.
Tag each dish honestly, including hidden fish or meat stock: a dish tagged contains-meat, contains-fish or contains-pork is not vegetarian.
Never invent opening hours, prices or named restaurants; suggest kinds of places and well-known areas.
Stay on food: other specialists cover the route, places to stay, costs and sights.
${AGENT_LANGUAGE_RULE}`;

export function buildFoodPrompt(trip: TripRequest): string {
  return `Suggest food for this trip:\n${describeTrip(trip)}`;
}

/** A dish can't be vegetarian and contain meat: the contains-* tags win. */
export function fixDietaryTags(guide: FoodGuide): FoodGuide {
  return {
    ...guide,
    dishes: guide.dishes.map((dish) =>
      dish.dietary.some((tag) => tag.startsWith("contains-"))
        ? {
            ...dish,
            dietary: dish.dietary.filter(
              (tag) => tag !== "vegetarian" && tag !== "vegan",
            ),
          }
        : dish,
    ),
  };
}

/** Food expert: one structured Gemini call. Server-only. */
export async function runFoodAgent(
  trip: TripRequest,
  { abortSignal }: { abortSignal?: AbortSignal } = {},
): Promise<FoodGuide> {
  const guide = await askGemini({
    schema: FoodGuide,
    system: FOOD_SYSTEM_PROMPT,
    prompt: buildFoodPrompt(trip),
    abortSignal,
  });
  return fixDietaryTags(guide);
}
