# Spec: Season agent

> **Superseded** by the weather expert ([m2-expert-weather.md](m2-expert-weather.md)). The code now lives in `lib/agents/weather.ts`; this spec is kept as a record.

**Milestone:** M2 (multi-agent planner) · **Status:** Approved · **Order:** 1 of 5 (season → logistics → budget → culture → composer)

## 1. Why
As a traveler, I want my plan to fit the weather, crowds and hazards of the month I'm travelling, so that I don't arrive in monsoon floods, a closed mountain pass or peak-season prices without warning.

## 2. Done when
<!-- Drafted by the AI from the M2 brief: edit freely. Agents have no screen of their own until the composer spec, so the checks run in the terminal. -->
- [x] When I run `npm run agent -- season`, I see a season report for a sample trip (Japan, April) in under about 10 seconds: weather, temperature range, season and crowd level, hazards, packing, what suits the season, and a confidence level.
- [x] For Rajasthan in July it warns about monsoon heat and rain. For Kyoto in April it mentions cherry-blossom crowds.
- [x] When the destination is vague or the model is unsure, `confidence` is `"low"` and the report says why. It doesn't make things up.
- [x] A bad model reply fails the Zod check and shows a clear error. It doesn't return half an object.

## 3. Not now
- Live weather forecasts or a weather service
- Season data files: `data/` has none yet, and the planned ones are India-only while the app is worldwide (a known gap)
- Day-by-day weather; this report is for the whole trip
- Showing the report on screen: the composer turns it into the plan

---
<!-- Everything below is drafted by the AI and approved by you before any code. -->

## 4. Plan
- **Conventions shared by all four agents** (set up in this spec, the first one):
  - **One file per agent**, `lib/agents/<name>.ts`, which exports:
    - its Zod schema and type;
    - its system prompt;
    - a pure `build<Name>Prompt(trip)` function (easy to test);
    - `run<Name>Agent(trip, { abortSignal })`, which calls `generateObject` with `GEMINI_MODEL`.
  - **Server only.** Agents are imported only by the plan route, through `lib/agents/index.ts` (composer spec). The key is read by the Google provider on the server, as today.
  - **Agents see only the trip form** (`TripRequest`). They run in parallel, so they can't see each other's output; the composer reconciles them.
  - **Agents write in English.** These are internal notes. The composer writes the traveler-facing plan in the chosen language.
  - **No reference data exists yet**, so every agent's facts are model estimates. Each report has a `confidence` field, and the composer marks the estimates. This is the known gap from the critic checklist.
- **Files:**
  - `lib/agents/shared.ts` (new): `describeTrip(trip)`, the trip as plain text lines. All agents and the composer use it, so every agent sees the trip the same way.
  - `lib/agents/season.ts` (new): the season agent.
  - `scripts/try-agent.ts` and `npm run agent -- <name>` (new, for development only):
    - It runs one agent on a sample trip and prints the JSON.
    - It reads the key from `.env.local` using Node's `--env-file`, and never prints it.
    - It uses the same `@/` import hook as `npm test`, so no new packages are needed.
  - `tests/agents/season.test.ts` (new): checks the schema against sample replies and that the prompt builder includes every trip detail. It makes no model calls.
- **Data shape (Zod):** (built with an extra `assumedPlace` field: if the model had to guess the destination, code sets confidence to "low"; prompts alone were not reliable)
  ```ts
  SeasonReport = z.object({
    summary: z.string().describe("One or two sentences on what this month is like there"),
    weather: z.string().describe("Typical conditions in that month"),
    temperatureC: z.object({ min: z.number(), max: z.number() }).nullable(),
    season: z.enum(["peak", "shoulder", "off-peak"]),
    crowds: z.enum(["low", "medium", "high"]),
    hazards: z.array(z.string()).describe("e.g. monsoon flooding, typhoons, snow closures; empty if none"),
    goodFor: z.array(z.string()).describe("Activities that suit the season"),
    avoid: z.array(z.string()).describe("Things to skip or time carefully"),
    packing: z.array(z.string()),
    confidence: z.enum(["high", "medium", "low"]),
    caveats: z.array(z.string()).describe("What the traveler should double-check"),
  });
  ```
- **Model call:** `generateObject({ model: google(GEMINI_MODEL), schema: SeasonReport, system, prompt, abortSignal })`.
  - **System prompt:**
    - You are a travel-season specialist.
    - Describe typical conditions for that destination in that month, not a forecast.
    - Use ranges.
    - Set confidence lower for vague destinations or regions with very different climates.
    - Never invent precise statistics; put doubts in the caveats.
  - **User prompt:** `describeTrip(trip)`.

## 5. Tasks
<!-- One at a time. Run `npm run lint`, `npm test` and `npm run build` after each. -->
- [x] 1. `lib/agents/shared.ts` with `describeTrip`, and `npm run agent` (it says "unknown agent" until agents exist).
- [x] 2. `SeasonReport`, the prompt and `buildSeasonPrompt`, plus tests.
- [x] 3. `runSeasonAgent`, then try it on Japan in April, Rajasthan in July and a vague destination ("somewhere warm"), and adjust the prompt.

## 6. Check
- [x] Every line in "Done when" is true
- [x] `docs/critic-checklist.md` passes (known gap: seasons are model estimates; no data file yet)
- [x] `npm run lint`, `npm test` and `npm run build` pass
