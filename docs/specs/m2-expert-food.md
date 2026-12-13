# Spec: Food expert

**Milestone:** M2 extension (7 specialists) · **Status:** Approved · **Order:** 4 of 7 (weather → transport → accommodation → food → sites → activities → team)

## 1. Why
As a traveler, I want to know what to eat, where and how (local dishes, food areas and markets, meal customs, vegetarian options), so that food becomes a highlight of the trip rather than a guess.

## 2. Done when
<!-- Drafted by the AI from your request: edit freely. -->
- [x] `npm run agent -- food` shows a food guide for the sample Japan trip. It has:
  - **dishes to try**, each with where and a note;
  - **food areas or markets**;
  - **meal customs** (timing, reservations, tipping);
  - **dietary notes**, such as how easy vegetarian, vegan, halal or Jain food is to find;
  - a confidence level.
- [x] When the interests include food, the guide is fuller (up to 10 dishes). *(Japan, with food as an interest: 9 dishes. Rajasthan, without it: 6.)*
- [x] When the travelers mention "vegetarian", the dishes and dietary notes respect that.
- [x] A bad model reply fails the Zod check with a clear error.

## 3. Not now
- Named restaurant bookings, opening hours or menus
- Food prices (the budget expert covers food costs)

---
<!-- Everything below is drafted by the AI and approved by you before any code. -->

## 4. Plan
- **New agent, split from the culture agent's `food` list:** `lib/agents/food.ts`, following the same conventions.
- **Data shape (Zod):**
  ```ts
  FoodGuide = z.object({
    dishes: z.array(z.object({
      dish: z.string(), where: z.string(), note: z.string(),
      dietary: z.array(z.enum(["vegetarian", "vegan", "contains-meat", "contains-fish", "contains-pork"])),
    })).min(3).max(10),
    foodAreas: z.array(z.object({ name: z.string(), city: z.string(), why: z.string() })).max(6),
    mealCustoms: z.array(z.string()),
    dietaryNotes: z.array(z.string()),
    confidence: Confidence,
  });
  ```
- **Prompt:**
  - You are a food expert.
  - Suggest local dishes and where to find them.
  - Respect any dietary needs mentioned in the travelers or interests.
  - Note customs (reservations, tipping, meal times).
  - Never invent opening hours or prices.
  - Stay on food.
- **Files:**
  - `lib/agents/food.ts`;
  - `tests/agents/food.test.ts`;
  - `npm run agent -- food`;
  - a new sample trip, `japan-vegetarian`.

## 5. Tasks
<!-- One at a time. Run `npm run lint`, `npm test` and `npm run build` after each. -->
- [x] 1. The schema, prompt and builder, plus tests and the new sample.
- [x] 2. `runFoodAgent`. Try it on Japan, Japan with a vegetarian traveler, and Rajasthan, then adjust. *(First run: the vegetarian got takoyaki with no alternative, one dish was tagged both vegetarian and contains-meat, Rajasthan listed Mangalore dishes, and 8 dishes came back without a food interest. Fixes: destination-only dishes, an alternative in the note for every dish a vegetarian can't eat, 3–6 dishes without a food interest, and a code rule, `fixDietaryTags`, that drops vegetarian or vegan from any dish that contains meat or fish. Second run was clean. Runs took 3–13 s; one took 44.5 s.)*

## 6. Check
- [x] Every line in "Done when" is true
- [x] `docs/critic-checklist.md` passes
- [x] `npm run lint`, `npm test` and `npm run build` pass
