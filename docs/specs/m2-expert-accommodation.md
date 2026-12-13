# Spec: Accommodation expert

**Milestone:** M2 extension (7 specialists) · **Status:** Approved · **Order:** 3 of 7 (weather → transport → accommodation → food → sites → activities → team)

## 1. Why
As a traveler, I want to know which areas to stay in and what kind of place suits my group and budget, so that I pick a convenient, safe base and don't overpay or end up far from everything.

## 2. Done when
<!-- Drafted by the AI from your request: edit freely. -->
- [x] `npm run agent -- accommodation` shows advice for the sample Japan trip. For each likely base city it gives 1–3 **areas to stay**, each with why and who it suits, a **type of stay** (hotel, ryokan, guesthouse…), a **price level**, and a **nightly range per room** in the trip's currency. It also gives booking tips.
- [x] For a senior who walks slowly, the advice mentions lifts, ground floors or step-free access.
- [x] For a family of 4, it suggests family rooms or apartments.
- [x] Every price is a range, marked as an estimate, and min ≤ max.
- [x] A bad model reply fails the Zod check with a clear error.

## 3. Not now
- Naming or booking specific hotels, or live availability and prices
- Reviews, photos or maps

---
<!-- Everything below is drafted by the AI and approved by you before any code. -->

## 4. Plan
- **New agent:** `lib/agents/accommodation.ts`, following the same conventions as the others: a Zod schema, a pure prompt builder, `runAccommodationAgent(trip, { abortSignal })`, English notes, server only.
- **Known limitation:** it runs alongside transport, so it guesses the likely base cities from the destination. The composer matches its areas to the real route.
- **Data shape (Zod):**
  ```ts
  AccommodationPlan = z.object({
    stays: z.array(z.object({
      city: z.string(),
      areas: z.array(z.object({
        name: z.string(),
        why: z.string(),
        goodFor: z.string().describe("e.g. 'first-timers', 'families', 'nightlife'"),
      })).min(1).max(3),
      type: z.string().describe("hotel, ryokan, guesthouse, apartment, homestay…"),
      priceLevel: z.enum(["budget", "mid-range", "upscale"]),
      nightlyPerRoom: Range,        // reused from the budget agent: min ≤ max, in the trip's currency
    })).min(1),
    bookingTips: z.array(z.string()),
    accessibility: z.array(z.string()).describe("Advice for these travelers' ages and mobility"),
    confidence: Confidence,
  });
  ```
- **Prompt:**
  - You are an accommodation expert.
  - Suggest areas and types, never named hotels.
  - Match the price level to the traveler's budget.
  - Think about families, seniors and mobility.
  - Prices are estimated ranges per room per night in the requested currency.
  - Stay on where to sleep.
- **Files:**
  - `lib/agents/accommodation.ts`;
  - `tests/agents/accommodation.test.ts` (schema tests, backwards ranges rejected, the prompt includes the travelers and budget);
  - `npm run agent -- accommodation`.

## 5. Tasks
<!-- One at a time. Run `npm run lint`, `npm test` and `npm run build` after each. -->
- [x] 1. The schema, prompt and builder, plus tests.
- [x] 2. `runAccommodationAgent`. Try it on Japan, Rajasthan in December (senior) and Rajasthan in July (family), then adjust. *(First run: no family rooms for the family of 4, tips about hiring cabs, and accessibility advice for the Japan couple, who did not need it. The prompt now asks for the room setup in `type`, fills accessibility only for seniors, children or limited mobility, and keeps tips to the stay. Second run: "hotel, family room or connecting rooms"; lifts and ground floors for the senior; Japan accessibility empty. Each run took 1.6–4.7 s; one run took 34.7 s; two failed with Gemini "high demand" and worked on retry.)*

## 6. Check
- [x] Every line in "Done when" is true
- [x] `docs/critic-checklist.md` passes (known gap: prices are model estimates)
- [x] `npm run lint`, `npm test` and `npm run build` pass
