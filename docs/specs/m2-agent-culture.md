# Spec: Culture agent

> **Superseded** by the food, sites and activities experts ([m2-expert-sites.md](m2-expert-sites.md)). The code now lives in `lib/agents/food.ts`, `sites.ts` and `activities.ts`; this spec is kept as a record.

**Milestone:** M2 (multi-agent planner) · **Status:** Approved · **Order:** 4 of 5 (season → logistics → budget → culture → composer)

## 1. Why
As a traveler, I want the plan's activities to match my interests and the place's culture, with sights, local food, etiquette and events in my month, so that the trip feels like that place and I don't cause offence by accident.

## 2. Done when
<!-- Drafted by the AI from the M2 brief: edit freely. -->
- [x] When I run `npm run agent -- culture`, I see a culture guide for the sample trip (Kyoto and Osaka, interests "temples, food"). It has:
  - highlights tied to my interests;
  - dishes to try and where;
  - etiquette tips;
  - events in that month;
  - a few useful phrases;
  - notes for the travelers (for example seniors or kids).
- [x] Every event is marked "check the dates". None claims a confirmed date.
- [x] With the interests "hiking, wildlife", the highlights change to match.
- [x] A bad model reply fails the Zod check with a clear error.

## 3. Not now
- Opening hours, tickets or bookings
- Event calendars from an outside source
- Photos or maps

---
<!-- Everything below is drafted by the AI and approved by you before any code. -->

## 4. Plan
- **Conventions:** the same as the season agent: one file, a Zod schema, a pure prompt builder, `runCultureAgent(trip, { abortSignal })`, server only, English notes, and only the trip form as input.
- **Files:**
  - `lib/agents/culture.ts` (new).
  - `tests/agents/culture.test.ts` (new): schema tests and the prompt builder (it includes the interests and travelers).
  - `scripts/try-agent.ts`: register `culture`.
- **Data shape (Zod):**
  ```ts
  CultureGuide = z.object({
    highlights: z.array(z.object({
      name: z.string(), city: z.string(),
      why: z.string().describe("Why it suits these travelers"),
      interest: z.string().nullable().describe("Which of their interests it matches, or null"),
    })).min(3).max(12),
    food: z.array(z.object({ dish: z.string(), where: z.string(), note: z.string() })).max(8),
    etiquette: z.array(z.string()).max(8),
    events: z.array(z.object({
      name: z.string(), city: z.string(),
      when: z.string().describe("Typical timing, e.g. 'usually early April'"),
      note: z.string(),
    })).describe("Festivals or events usually held in that month; empty if none known"),
    phrases: z.array(z.object({ phrase: z.string(), meaning: z.string() })).max(6),
    travelerNotes: z.array(z.string()).describe("Advice for these travelers' ages and mobility"),
    confidence: z.enum(["high", "medium", "low"]),
  });
  ```
- **Model call:** `generateObject` with `CultureGuide`.
  - **System prompt:**
    - You are a local culture guide.
    - Match highlights to the stated interests first.
    - Include respectful etiquette.
    - Only list events that are usually held in that month, give typical timing and say to check the dates.
    - Never invent opening hours or prices.
    - Keep place names recognisable.

## 5. Tasks
<!-- One at a time. Run `npm run lint`, `npm test` and `npm run build` after each. -->
- [x] 1. `CultureGuide`, the prompt and `buildCulturePrompt`, plus tests.
- [x] 2. `runCultureAgent`, then try it on Kyoto with "temples, food", Kyoto with "hiking, wildlife" and Rajasthan in December with a senior traveler, and adjust the prompt.

## 6. Check
- [x] Every line in "Done when" is true
- [x] `docs/critic-checklist.md` passes (known gap: events and sights are model knowledge; dates must be checked)
- [x] `npm run lint`, `npm test` and `npm run build` pass
