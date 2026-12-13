# Spec: Seven-expert team and composer

**Milestone:** M2 extension (7 specialists) · **Status:** Draft · **Order:** 7 of 7 (weather → transport → accommodation → food → sites → activities → team)

## 1. Why
As a traveler, I want my plan built by a team of specialists (weather, transport, accommodation, food, sites, activities and budget), so that every part of the trip gets expert attention and the days hang together.

## 2. Done when
<!-- Drafted by the AI from your request: edit freely. -->
- [ ] When I press **Plan my trip**, I get the same kind of plan as today, still in about 30 seconds or less. It now visibly includes:
  - where to stay;
  - airport transfers and passes;
  - specific dishes and food areas;
  - sites at their best time of day;
  - activities and rainy-day options.
- [ ] If one or several experts fail or are slow, I still get a plan, with a plain-language tip about what's more general than usual. If all seven fail, I see a friendly error.
- [ ] The plan is in my chosen language.
- [ ] The day cards, chat, Copy plan and currency options work unchanged.

## 3. Not now
- Showing each expert's report on screen (for example a "Where to stay" panel). It would be a good follow-up spec, but it changes the UI and the `Itinerary` shape.
- Experts seeing each other's output (they run in parallel)

---
<!-- Everything below is drafted by the AI and approved by you before any code. -->

## 4. Plan
- **The team:**
  ```
  trip ─▶ weather · transport · accommodation · food · sites · activities · budget   (Promise.all, 25 s cap each)
       ─▶ composer ─▶ Itinerary (unchanged shape)
  ```
  - **Removed:** `season.ts`, `logistics.ts` and `culture.ts`, plus their tests. Their logic now lives in the new experts. Their M2 specs get a "superseded by" note.
  - **Budget** is unchanged.
- **Composer** (`lib/agents/composer.ts`):
  - `AgentReports` grows to seven, each `| null`, with a one-line description of each for the missing-report notice.
  - New prompt rules:
    - **Where to stay:** put it in the evening of the first night in each base, or in the tips.
    - **Getting there and around:** airport transfers on arrival days, passes in the tips.
    - **Food:** specific dishes and food areas at mealtimes.
    - **Sites:** each in its best time slot, with access notes for the group.
    - **Activities:** fill the free slots, with rainy-day options in the tips.
  - Day costs still stay within the budget report.
  - Missing experts produce one plain-language tip each, and there's at most one "more general than usual" tip overall.
- **`lib/agents/index.ts`:** `planTrip` runs seven agents with `Promise.all`. The failure policy is the same: continue unless all fail.
- **Rate limits:** each plan now makes **8 model calls** (7 experts + composer), 7 of them at the same moment.
  - On a free or low Gemini quota, a burst like this can hit "429 rate limit" errors.
  - Those experts would count as failed, so the plan still arrives, just more general.
  - I'll measure this with real runs in task 3. If it happens, the fix is a small concurrency limit (for example 4 at a time), at the cost of a few seconds.
- **Timing:** about the slowest expert plus a slightly longer composer call, because its prompt is bigger. I'll measure it.
- **Files:**
  - `composer.ts`, `index.ts`, `scripts/try-agent.ts` (names updated);
  - `tests/agents/compose.test.ts`, updated for seven fakes, including "several fail";
  - the changelog, README and `CLAUDE.md`, `AGENTS.md`, `GEMINI.md` (all three together).

## 5. Tasks
<!-- One at a time. Run `npm run lint`, `npm test` and `npm run build` after each. -->
- [ ] 1. Composer and `planTrip` for seven experts, with the tests updated.
- [ ] 2. Remove `season`, `logistics` and `culture` and their tests, and add the "superseded" notes.
- [ ] 3. Real plans (Japan, Rajasthan with a senior, Hindi), timed, watching for rate-limit failures. Add a concurrency limit only if needed.
- [ ] 4. Simulate two experts failing. Check the chat and Copy plan. Then the changelog, README, the rules files and **Check**.

## 6. Check
- [ ] Every line in "Done when" is true
- [ ] `docs/critic-checklist.md` passes (known gap: travel times, weather and prices are model estimates)
- [ ] `npm run lint`, `npm test` and `npm run build` pass
