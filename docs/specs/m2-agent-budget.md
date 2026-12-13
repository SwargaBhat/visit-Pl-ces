# Spec: Budget agent

**Milestone:** M2 (multi-agent planner) · **Status:** Approved · **Order:** 3 of 5 (season → logistics → budget → culture → composer)

## 1. Why
As a traveler with a set budget, I want an honest estimate of what this trip costs, broken down by category, so that I know early whether my budget is comfortable, tight or not enough, and where I can save.

## 2. Done when
<!-- Drafted by the AI from the M2 brief: edit freely. -->
- [x] When I run `npm run agent -- budget`, I see a budget estimate for the sample trip (2 adults, 5 days in Japan, €3,000). It has:
  - a cost range for each category (getting there, stays, food, local transport, activities);
  - the total;
  - a verdict: fits comfortably, tight or over budget;
  - money-saving tips;
  - the assumptions behind it.
- [x] All amounts are in the trip's currency, every range has min ≤ max, and the total matches the categories.
- [x] For a clearly too-small budget (€300 for that trip), the verdict is `"over"` and the tips say what to change.
- [x] A bad model reply fails the Zod check with a clear error.

## 3. Not now
- Live prices, flight or hotel search
- Converting with the live exchange rates; the agent works in the trip's currency, and the plan's "Also show costs in" already converts
- Per-person splits or payment tracking

---
<!-- Everything below is drafted by the AI and approved by you before any code. -->

## 4. Plan
- **Conventions:** the same as the season agent: one file, a Zod schema, a pure prompt builder, `runBudgetAgent(trip, { abortSignal })`, server only, English notes, and only the trip form as input.
- **Known limitation:** the budget agent runs alongside logistics, so it can't see the exact route. It prices a typical route for the destination, and the composer lines the daily costs up with the real route.
- **Files:**
  - `lib/agents/budget.ts` (new).
  - `tests/agents/budget.test.ts` (new): schema tests (min > max rejected, negative amounts rejected), `sumRanges`, and the prompt builder (it includes the currency and budget).
  - `scripts/try-agent.ts`: register `budget`.
- **Data shape (Zod):**
  ```ts
  Range = z.object({ min: z.number().nonnegative(), max: z.number().nonnegative() })
    .refine((r) => r.min <= r.max, "min must not exceed max");
  BudgetEstimate = z.object({
    currency: z.enum(CURRENCIES),
    categories: z.object({
      gettingThere: Range.describe("Starting city to the destination and back, whole group"),
      stays: Range, food: Range, localTransport: Range, activities: Range,
    }).describe("Whole trip, whole group"),
    total: Range,
    verdict: z.enum(["comfortable", "tight", "over"]),
    savingTips: z.array(z.string()),
    assumptions: z.array(z.string()).describe("e.g. 'mid-range hotels, 2 adults sharing a room'"),
    confidence: z.enum(["high", "medium", "low"]),
  });
  ```
  - **Total check:** a helper, `sumRanges(categories)`, is tested. As built, `reconcile()` also recomputes the verdict from the final total, so they always agree. If the model's total differs from the sum by more than 10%, the sum is used, so the numbers always add up on screen.
- **Model call:** `generateObject` with `BudgetEstimate`.
  - **System prompt:**
    - You are a travel budget analyst.
    - Estimate ranges, not prices, for the whole group and trip, in the requested currency.
    - State your assumptions.
    - Compare with the traveler's budget for the verdict.
    - Never present a price as a fact.
    - If unsure, widen the range and lower confidence.

## 5. Tasks
<!-- One at a time. Run `npm run lint`, `npm test` and `npm run build` after each. -->
- [x] 1. `BudgetEstimate`, the prompt, `buildBudgetPrompt` and `sumRanges`, plus tests.
- [x] 2. `runBudgetAgent`, then try it on Japan with €3,000, Japan with €300 and Rajasthan with ₹60,000, and adjust the prompt.

## 6. Check
- [x] Every line in "Done when" is true
- [x] `docs/critic-checklist.md` passes (known gap: prices are model estimates)
- [x] `npm run lint`, `npm test` and `npm run build` pass
