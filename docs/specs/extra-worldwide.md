# Spec: Plan trips anywhere in the world

**Milestone:** Extra (not part of M0–M4) · **Status:** Approved

<!-- Sections 1–3 were drafted by the AI from your request and answers. They're yours: edit them freely before approving. -->

## 1. Why
As a traveller, I want to plan a trip to any country, not just India, so that I can use the same planner wherever I'm going.

## 2. Done when
- [ ] When I open the page, the site is called **World Trip Planner**, and the tagline says it plans trips around the world, in all 27 languages.
- [ ] The trip form has a **Destination** box, empty by default, where I can type any place, for example "Japan: Kyoto and Osaka", "Swiss Alps" or "Lisbon". It replaces "Region or cities". Leaving it empty shows "Destination is required".
- [ ] The **Currency** menu offers USD, INR, EUR, GBP, JPY, AUD, CAD, SGD, AED and CNY. The budget label and every cost on the day cards use the one I pick.
- [ ] When I plan a trip to somewhere outside India (for example 5 days in Japan in April, starting from Mangalore), I get a sensible day-by-day plan for that place. Day 1 includes getting there from my starting city, and the advice fits the local season.
- [ ] The games are no longer India-themed:
  - **Memory match** uses everyday things (🍎 🚗 🏠 ⚽ 🌙 🐶).
  - **Hangman** is for two people. Player 1 types a secret word (A–Z, hidden as it's typed), then player 2 guesses it. A word that isn't 2–20 letters A–Z shows a friendly message.

## 3. Not now
- A country list or map picker (you chose a free-text box)
- Converting between currencies, or picking the destination's currency automatically: Gemini estimates directly in the chosen currency, as it does now
- Visa, safety or health advice
- Reference data for travel times and seasons outside India: Gemini estimates them, labelled as estimates, the same known gap as today
- A random-word option for Hangman: the word always comes from player 1
- Hangman words in non-Latin scripts: the letter buttons are A–Z
- The starting city stays "Mangalore, Karnataka" by default

---
<!-- Everything below is drafted by the AI and approved by you before any code. -->

## 4. Plan

- **Files:**
  - `lib/prompts.ts` (changed): your system prompt becomes worldwide. **These two edits change your own wording, so please check them:**
    - "You are an India travel planner for international and domestic travelers" becomes "You are a travel planner for trips anywhere in the world, for international and domestic travelers".
    - "Account for season (monsoon, summer heat, winter fog)" becomes "Account for the local season and weather at the destination (for example monsoon, summer heat, winter fog, snow or hurricane season)".

    The rest of your prompt stays word for word.
  - `lib/itinerary.ts` (changed): the field `region` is renamed `destination` (required, 1–100 characters). `CURRENCIES` grows to the 10 listed above.
  - `app/api/plan/route.ts` (changed): the prompt line becomes `- Destination: …`.
  - `app/api/quote/route.ts` (changed): the quote note inspires "a traveller" instead of "a traveller in India".
  - `components/trip-form.tsx` (changed):
    - The Destination box, with placeholder "Japan: Kyoto and Osaka".
    - The currency menu lists all 10 currencies, each shown with its symbol from the browser's built-in formatting, for example "EUR (€)".
    - The budget label shows the chosen currency's symbol. The example budget in the placeholder is shown only for USD and INR, so it doesn't imply exchange rates.
  - `components/day-card.tsx` (changed): costs are formatted in any of the 10 currencies. INR keeps Indian digit grouping (₹1,50,000).
  - `lib/i18n/messages/*.ts` (changed, all 27):
    - `page.title` and `page.tagline` are updated to the new name and tagline.
    - `trip.region` becomes `trip.destination` ("Destination").
    - `trip.destinationPlaceholder` is a new text.
    - `hangman.prompt` drops "Indian city".
    - 5 new Hangman setup texts: the setup prompt, the secret-word label, the "don't let them look" hint, the start button and the invalid-word message.
    - `hangman.lost` also changes from "It was" or "the city was" to "The word was" (the Indian-language versions said "city").
  - `components/games/memory-match.tsx` (changed): the emoji become 🍎 🚗 🏠 ⚽ 🌙 🐶.
  - `components/games/hangman.tsx` (changed): the city list is removed. A setup step has a hidden "Secret word" box (`type="password"`) and a **Start guessing** button. The word is checked as 2–20 letters A–Z (spaces allowed and shown as gaps), then the normal game runs. **New word** goes back to the setup step.
  - `app/layout.tsx` (changed): the browser tab title and description become "World Trip Planner".
  - `app/page.tsx` (changed): a changelog entry.
  - `README.md`, `CLAUDE.md`, `AGENTS.md`, `GEMINI.md` (changed): "plans trips across India" becomes "plans trips anywhere in the world". The three rules files change together, as their header requires.

- **Data shapes:**
  ```ts
  Currency    = "USD" | "INR" | "EUR" | "GBP" | "JPY" | "AUD" | "CAD" | "SGD" | "AED" | "CNY"
  TripRequest = { startCity, destination, month, days, travelers, currency, budget, interests, language }
  Itinerary   = unchanged
  ```

- **Model call:** the same model and the same `Itinerary` shape. Only the prompt wording changes, as described above.

## 5. Tasks
<!-- One at a time. Run `npm run lint` and `npm run build` after each. -->
- [x] 1. Schemas: rename `region` to `destination`, and add the 10 currencies.
- [x] 2. Prompts and routes: the worldwide system prompt, the Destination line, and the quote note wording.
- [x] 3. Form and day cards: the Destination box, the currency menu and symbols, and money formatting.
- [x] 4. Games: everyday emoji for Memory match, and two-player Hangman.
- [x] 5. English texts plus the site name, in `en.ts` and `layout.tsx`.
- [x] 6. Update the same 10 texts in the other 26 languages, and run the placeholder check.
- [x] 7. Test one trip outside India (Japan, 5 days, April, EUR) and one inside India. Then the changelog, README and rules files, and work through **Check**.

## 6. Check
- [ ] Every line in "Done when" is true
- [x] `docs/critic-checklist.md` passes (known gap: travel times and seasons are model estimates)
- [x] `npm run lint` and `npm run build` pass
