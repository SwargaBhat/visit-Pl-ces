# Spec: Weather expert

**Milestone:** M2 extension (7 specialists) · **Status:** Approved · **Order:** 1 of 7 (weather → transport → accommodation → food → sites → activities → team)

## 1. Why
As a traveler, I want to know what the weather and season will be like where I'm going, including differences between places on my route, so that I pack right and time my days around heat, rain or crowds.

## 2. Done when
<!-- Drafted by the AI from your request: edit freely. Checked in the terminal until the team spec wires it in. -->
- [x] `npm run agent -- weather` shows a weather report for the sample Japan trip. It has the same details as today's season agent (conditions, °C range, season, crowds, hazards, what suits the season, packing, confidence, caveats), plus a **by area** list when places on the route differ.
- [x] For "Rajasthan and Kerala in July", the areas differ: dry heat in one, heavy monsoon in the other. *(Tried: Rajasthan 26–35 °C with occasional monsoon showers; Kerala 23–29 °C with heavy, continuous rain. Rajasthan in July is humid rather than dry, and the model said so correctly.)*
- [x] Vague destinations ("somewhere warm") still come back with confidence `low` and the place assumed.
- [x] A bad model reply fails the Zod check with a clear error.

## 3. Not now
- Live forecasts or a weather service
- Day-by-day weather

---
<!-- Everything below is drafted by the AI and approved by you before any code. -->

## 4. Plan
- **Replaces the season agent:**
  - `lib/agents/season.ts` becomes `lib/agents/weather.ts`, keeping everything that works: the schema, the `assumedPlace` rule, the prompt and its tests.
  - The old file is deleted in the team spec, once nothing imports it.
- **New in the schema:**
  ```ts
  byArea: z.array(z.object({
    area: z.string(),
    conditions: z.string(),
    temperatureC: z.object({ min: z.number(), max: z.number() }).nullable(),
  })).describe("Only when places on the route have clearly different weather; else empty"),
  ```
- **Prompt:** today's season prompt, plus: "If the destination spans different climates, describe each in `byArea`."
- **Files:**
  - `lib/agents/weather.ts`;
  - `tests/agents/weather.test.ts`, moved from the season tests plus a `byArea` case;
  - `npm run agent -- weather`;
  - a new sample trip, `rajasthan-kerala-july`.

## 5. Tasks
<!-- One at a time. Run `npm run lint`, `npm test` and `npm run build` after each. -->
- [x] 1. Create `weather.ts` from `season.ts` with `byArea`, plus the tests and the new sample.
- [x] 2. Try it on Japan, Rajasthan and Kerala in July, and the vague sample, then adjust. *(Japan 1.8 s: peak, 9–19 °C, high. Vague 1.8 s: assumed the Canary Islands, low. Rajasthan and Kerala 8.5 s: two areas. No changes needed. One run failed with Gemini "high demand"; a retry worked.)*

## 6. Check
- [x] Every line in "Done when" is true
- [x] `docs/critic-checklist.md` passes (known gap: model estimates; no weather data file)
- [x] `npm run lint`, `npm test` and `npm run build` pass
