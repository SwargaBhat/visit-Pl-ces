# Spec: Currency calculator

**Milestone:** Extra · **Status:** Approved

## 1. Why
As a traveler planning a trip abroad, I want to convert amounts between currencies and see my plan's costs in a second currency, so that I understand what the trip costs in money I know.

## 2. Done when
<!-- Each line is something you can try in the browser. Drafted by the AI from your request and your answers: edit freely. -->
- [ ] Under the trip planner there is a **💱 Currency calculator**. I type an amount, pick **From** and **To** (the same 10 currencies as the form), and see the result straight away, plus "1 USD = 0.93 EUR".
- [ ] A **⇄** button swaps the two currencies.
- [ ] It says how fresh the rates are ("Rates from 13 Dec 2026") and that they are mid-market rates for planning; banks and cards charge a bit more.
- [ ] On a plan, an **Also show costs in** menu adds a second currency to every day's cost, for example "≈ €400–€600 (≈ ₹37,000–₹55,000)".
- [ ] Rates are live: our server fetches them once and reuses them for a few hours. They aren't invented by Gemini or typed into the code.
- [ ] When rates can't be loaded, the calculator says "Exchange rates aren't available right now" and the rest of the app works as normal.
- [ ] Everything works in all 27 languages.

## 3. Not now
- Historical rates, charts or rate alerts
- Converting the budget field or asking Gemini to plan in a converted currency
- Converted amounts in **Copy plan** and the chat
- More currencies than the 10 the form offers
- Bank or card fees (we only show the mid-market rate, and say so)

---
<!-- Everything below is drafted by the AI and approved by you before any code. -->

## 4. Plan
- **How it works:**
  ```
  Browser ── GET /api/rates ──▶ our route ── cached for a few hours ──▶ open.er-api.com (free, no key)
          ◀── { base, rates for our 10 currencies, updated } ──
  The browser does the maths: amount × rate[to] ÷ rate[from]
  ```
  - **Why a server route:** the browser never calls the outside service. Our server asks once and reuses the answer, which stays within the free service's limits ("about once an hour at most") and lets us check the answer with Zod.
  - **Source:** [ExchangeRate-API's open endpoint](https://www.exchangerate-api.com/docs/free). It needs no key, updates once a day, and covers all 10 of our currencies, including AED. Its terms ask for a credit link, so the calculator shows "Rates by Exchange Rate API". I tested it: 1 USD = 92.55 INR, 0.926 EUR, 3.6725 AED.
  - **Privacy:** no traveler data is sent; the request is just "today's rates for USD".

- **Files:**
  - `lib/currency.ts` (new):
    - `RatesResponse`, the Zod schema for what the outside service returns.
    - `Rates`, our own shape: `{ base: "USD", rates: Record<Currency, number>, updated: string }`.
    - `convert(amount, from, to, rates)`, a pure function that is easy to test.
  - `app/api/rates/route.ts` (new): `GET`.
    - It calls `await connection()`, so it runs only when someone visits and never during `npm run build`. The build doesn't need the internet.
    - It then calls a helper marked `"use cache"` with `cacheLife("hours")`, which fetches with a 10-second timeout and checks the reply with Zod.
    - It answers `{ base, rates, updated }` with only our 10 currencies. If the service fails, it answers `503 { error }`.
  - `components/use-rates.ts` (new, client): fetches `/api/rates` once per page visit, shared by the calculator and the plan, and reports loading, ready or unavailable.
  - `components/currency-calculator.tsx` (new, client):
    - Fields: **Amount**, **From**, **⇄** and **To**. Amounts like "1,500" work, as in the form.
    - The result is formatted with the existing `formatMoney`, but with 2 decimals for small amounts.
    - It shows the rate line, the freshness line, the note and the credit link.
    - Defaults: 100, from USD to EUR. When a plan is showing, **From** starts at the plan's currency.
  - `components/trip-form.tsx` and `components/day-card.tsx` (changed):
    - The plan's action row gets an **Also show costs in** menu: "Don't convert" plus the other 9 currencies.
    - Each day's cost line adds the converted range in brackets, rounded and marked ≈.
    - The menu is hidden if rates are unavailable.
  - `app/page.tsx`: the calculator goes between the planner and the games.
  - `lib/i18n/messages/*.ts`: about 12 new texts in all 27 languages.
  - `tests/currency.test.ts`: `convert` for same-currency, USD↔INR, a cross rate (EUR→JPY) and bad input, plus the `RatesResponse` schema on a sample reply and a broken one.
  - Changelog, README and the command list in `CLAUDE.md`, `AGENTS.md` and `GEMINI.md`: add `GET /api/rates`, changing all three rules files together.

- **Data shapes (Zod):**
  ```ts
  RatesResponse = z.object({
    result: z.literal("success"),
    base_code: z.literal("USD"),
    time_last_update_unix: z.number(),
    rates: z.record(z.string(), z.number().positive()),
  }).refine(every one of our 10 currencies is present);
  ```

- **Model call:** none. Rates come from the rates service, never from Gemini.

## 5. Tasks
<!-- One at a time. Run `npm run lint`, `npm test` and `npm run build` after each. -->
- [x] 1. `lib/currency.ts` and its tests.
- [x] 2. `GET /api/rates` with caching, the timeout and the friendly error. Test with `curl`, and check that the build makes no network call.
- [x] 3. `use-rates` and the calculator box, in English.
- [x] 4. "Also show costs in" on the plan and the day cards.
- [x] 5. The texts in the other 26 languages, plus `npm test`.
- [x] 6. Test pass, then the changelog, README, the rules files and **Check**.

## 6. Check
- [ ] Every line in "Done when" is true
- [x] `docs/critic-checklist.md` passes
- [x] `npm run lint`, `npm test` and `npm run build` pass
