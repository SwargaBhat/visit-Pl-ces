# Spec: Composer and parallel agents in the plan route

**Milestone:** M2 (multi-agent planner) · **Status:** Approved · **Order:** 5 of 5 (season → logistics → budget → culture → composer)

## 1. Why
As a traveler, I want my day-by-day plan to come from specialists (season, logistics, budget and culture) that one composer then combines, so that the plan is more realistic and better suited to me than a single all-in-one answer.

## 2. Done when
<!-- Drafted by the AI from the M2 brief: edit freely. -->
- [x] When I press **Plan my trip**, I get the same kind of day-by-day plan as today, with the same cards, chat, Copy plan and currencies, usually within about 30 seconds.
- [x] The plan visibly uses the agents:
  - the days follow the logistics bases and travel times;
  - the daily costs fit the budget estimate;
  - the tips include season hazards, packing, etiquette and "check event dates";
  - the activities match my interests.
- [x] If one agent fails or is slow, I still get a plan, built from the others. Its tips say which advice is missing. If all four fail, I see a friendly error.
- [x] The plan is in my chosen language, even though the agents write in English.
- [x] Without a key, the build still passes, and planning shows today's "key not set" message.

## 3. Not now
- Showing each agent's raw report on screen, or a progress bar per agent
- Agents seeing each other's output (they run in parallel by design)
- Streaming the plan as it is written
- Changing the `Itinerary` shape or the UI

---
<!-- Everything below is drafted by the AI and approved by you before any code. -->

## 4. Plan
- **Flow:**
  ```
  POST /api/plan ─▶ Zod checks the trip
                 ─▶ Promise.all([ season, logistics, budget, culture ])   ← in parallel, about 25 s cap each
                 ─▶ composer(trip, reports)  →  Itinerary (same Zod schema as today)
                 ─▶ same JSON reply as today: { itinerary, currency }
  ```
- **Failure policy (confirmed: keep planning if one agent fails):**
  - Each agent call is wrapped so a failure or timeout becomes `null` instead of rejecting, so `Promise.all` still finishes.
  - The composer is told which reports are missing.
  - If all four are `null`, the route answers with a friendly 502.
  - The alternative is to fail the whole plan when any agent fails. That is simpler, but users would see more errors.
- **Files:**
  - `lib/agents/composer.ts` (new): the `Itinerary` schema from `lib/itinerary.ts`, `COMPOSER_SYSTEM_PROMPT`, a pure `buildComposerPrompt(trip, reports)` and `runComposer(...)`.
  - `lib/agents/index.ts` (new): `planTrip(trip, { abortSignal, agents })`.
    - It runs the four agents with `Promise.all`, each with its own timeout of about 25 seconds, then runs the composer with the time that is left.
    - `agents` defaults to the real ones. Tests pass in fakes, so they make no model calls.
  - `app/api/plan/route.ts` (changed): calls `planTrip` instead of one `generateObject`. The input check, error messages, `maxDuration = 60` and the reply shape stay the same.
  - `lib/prompts.ts` (changed): as built, the composer prompt reuses `TRIP_PLANNER_SYSTEM_PROMPT` (the brief) and adds its own rules, so the brief stays in one place.
  - `tests/agents/compose.test.ts` (new), using fake agents:
    - all four succeed;
    - one fails;
    - one times out;
    - all fail and an error is raised;
    - the prompt lists the missing reports;
    - the plan's day count equals `trip.days`.
  - `scripts/try-agent.ts`: register `composer`, which runs the whole pipeline on the sample trip.
  - Docs:
    - Update the changelog, README, the trip-form loading hint if timing changes, and the architecture lines in `CLAUDE.md`, `AGENTS.md` and `GEMINI.md`, all three together.
    - The tagline "multi-agent assistant" finally becomes true.
- **Model call:** `generateObject` with `Itinerary`.
  - **System prompt:** the planner brief, plus these rules:
    - Build the days from the logistics bases and legs.
    - Keep each day's `estCost` within the budget agent's ranges.
    - Put season hazards and packing in the tips.
    - Use culture highlights for activities, preferring the stated interests.
    - Mark estimates.
    - Write all text in the requested language.
    - If a report is missing, plan that part yourself carefully and say so in the tips.
  - **User prompt:** `describeTrip(trip)` plus each report as labelled JSON.
- **Timing and cost:**
  - The time is roughly the slowest agent plus the composer. Today's single-call plan takes about 10–30 seconds; I'll measure the new pipeline in task 3.
  - Each plan makes **5 model calls instead of 1**, all on `gemini-3.5-flash-lite`.
  - The chat, quote and rates are unchanged.

## 5. Tasks
<!-- One at a time. Run `npm run lint`, `npm test` and `npm run build` after each. -->
- [x] 1. `composer.ts` and `buildComposerPrompt`, plus tests.
- [x] 2. `lib/agents/index.ts` (`planTrip`) with per-agent timeouts and the failure policy, plus fake-agent tests.
- [x] 3. Switch `/api/plan` to `planTrip`. Test Japan in April, Rajasthan in December and a Hindi plan, and time them.
- [x] 4. Simulate one agent failing, then check the chat and Copy plan still work on the new plans. Then the changelog, README, the rules files and **Check**.

## 6. Check
- [x] Every line in "Done when" is true
- [x] `docs/critic-checklist.md` passes (known gap: travel times and seasons are model estimates; no data files yet)
- [x] `npm run lint`, `npm test` and `npm run build` pass
