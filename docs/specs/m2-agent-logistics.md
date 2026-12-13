# Spec: Logistics agent

> **Superseded** by the transport expert ([m2-expert-transport.md](m2-expert-transport.md)). The code now lives in `lib/agents/transport.ts`; this spec is kept as a record.

**Milestone:** M2 (multi-agent planner) · **Status:** Approved · **Order:** 2 of 5 (season → logistics → budget → culture → composer)

## 1. Why
As a traveler, I want a route that is realistic to travel, with the right bases, sensible nights in each and honest travel times, so that my plan doesn't squeeze five cities into four days or hide a 12-hour journey.

## 2. Done when
<!-- Drafted by the AI from the M2 brief: edit freely. -->
- [x] When I run `npm run agent -- logistics`, I see a logistics plan for the sample trip (Mangalore → Kyoto and Osaka, 5 days). It covers:
  - how to get there, with mode and estimated hours;
  - the bases in order, with nights;
  - the travel between them;
  - getting around locally;
  - the pace, plus any warnings.
- [x] The nights add up to no more than the trip's days, and every travel time is marked as an estimate.
- [x] For an over-packed request ("Delhi, Mumbai, Goa and Kerala in 3 days"), the pace is `"packed"` and a warning suggests dropping stops.
- [x] A bad model reply fails the Zod check with a clear error.

## 3. Not now
- Real timetables, flight search or bookings
- Travel-time data files: none exist yet, and the planned ones are India-only (a known gap)
- Maps or distances shown on screen
- Choosing hotels

---
<!-- Everything below is drafted by the AI and approved by you before any code. -->

## 4. Plan
- **Conventions:** the same as the season agent: one file, a Zod schema, a pure prompt builder, `runLogisticsAgent(trip, { abortSignal })`, server only, English notes, and only the trip form as input.
- **Files:**
  - `lib/agents/logistics.ts` (new).
  - `tests/agents/logistics.test.ts` (new): schema tests (good reply, negative hours, zero nights), the nights-total check, and the prompt builder.
  - `scripts/try-agent.ts`: register `logistics`.
- **Data shape (Zod):**
  ```ts
  Leg = z.object({
    from: z.string(), to: z.string(),
    mode: z.string().describe("flight, train, bus, car, ferry…"),
    hours: z.number().positive().describe("Estimated door-to-door hours"),
    note: z.string().describe("e.g. 'via Bengaluru or Mumbai', 'book ahead'"),
  });
  LogisticsPlan = z.object({
    arrival: Leg.describe("Starting city to the first base"),
    bases: z.array(z.object({
      city: z.string(),
      nights: z.number().int().min(1),
      why: z.string(),
    })).min(1),
    legs: z.array(Leg).describe("Travel between bases, in order"),
    departure: Leg.nullable().describe("Last base back to the starting city, or null if not part of the trip"),
    localTransport: z.array(z.string()).describe("Getting around, e.g. 'IC card for trains'"),
    pace: z.enum(["relaxed", "moderate", "packed"]),
    warnings: z.array(z.string()),
    confidence: z.enum(["high", "medium", "low"]),
  });
  ```
  - **Nights check:** a helper, `totalNights(plan) <= trip.days`, is tested here. If the total is over, the composer gets a warning. It isn't a hard error, so one bad sum doesn't fail the whole plan.
- **Model call:** `generateObject` with `LogisticsPlan`.
  - **System prompt:**
    - You are a travel logistics planner.
    - Choose bases and order to minimise backtracking.
    - Day 1 includes the arrival.
    - Count real door-to-door time, including transfers and waiting.
    - Prefer fewer bases for short trips.
    - Consider the travelers' mobility.
    - Mark every time as an estimate.
    - Warn when the request is unrealistic instead of forcing it.

## 5. Tasks
<!-- One at a time. Run `npm run lint`, `npm test` and `npm run build` after each. -->
- [x] 1. `LogisticsPlan`, the prompt, `buildLogisticsPrompt` and `totalNights`, plus tests.
- [x] 2. `runLogisticsAgent`, then try it on Japan in 5 days, Rajasthan in 3 days and the over-packed India request, and adjust the prompt.

## 6. Check
- [x] Every line in "Done when" is true
- [x] `docs/critic-checklist.md` passes (known gap: travel times are model estimates; no data file yet)
- [x] `npm run lint`, `npm test` and `npm run build` pass
