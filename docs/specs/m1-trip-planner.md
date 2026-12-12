# Spec: Trip form and day-by-day itinerary (MVP)

**Milestone:** M1 · **Status:** Approved

<!-- Sections 1–3 were drafted by the AI from your notes. They're yours: edit them freely before approving. -->

## 1. Why
As a traveller planning a trip in India, I want to describe my trip in a short form and get a realistic day-by-day plan, so that I can see where to go, what to do and how long the travel takes each day.

## 2. Done when
- [ ] When I fill in the form (for example: starting from Mangalore, Karnataka; Rajasthan; December, 7 days, 2 adults and 1 senior, budget $1,800 in USD, forts and food) and press **Plan my trip**, I see a loading state, then a trip title, a short summary, one card per day and a list of tips.
- [ ] Each day card shows the day number, city, theme, morning, afternoon and evening, the travel for that day (mode, from → to, hours) when there is any, and the cost range in my chosen currency, labelled as an estimate.
- [ ] When I choose **INR** instead of the default **USD**, I enter my budget in rupees and every cost in the plan is shown in rupees (and vice versa).
- [ ] When I leave a required field empty or enter an invalid number of days or budget, I see which field needs fixing, and no AI call is made.
- [ ] When the AI fails, times out or the key is missing, I see a friendly message, not a crash or a blank page.

## 3. Not now
- Asking follow-up questions in a chat: the form collects everything up front
- Saving, sharing or editing a plan
- Maps, photos, bookings or live prices
- Multiple agents (later milestones)
- Accounts, a database or analytics
- Reference data files for travel times and seasons (`data/india-travel-times.json`, `data/india-seasons.json`): for now Gemini estimates these and the app labels them as estimates. Next spec.
- Converting between currencies: costs are estimated directly in the chosen currency, so no exchange rate is needed

---
<!-- Everything below is drafted by the AI and approved by you before any code. -->

## 4. Plan

- **Files:**
  - `lib/prompts.ts` (new): `TRIP_PLANNER_SYSTEM_PROMPT`, your system prompt word for word, plus a few added lines for form use: *"All required details are provided in the request; do not ask questions; plan directly."*, *"Give every cost as an estimated range in the requested currency."* and *"Travel hours and season advice are your best estimates; say so in the tips."*
  - `lib/itinerary.ts` (new): the Zod schemas `TripRequest` (the form) and `Itinerary` (the model's reply), plus their TypeScript types. No secrets, so both the form and the server can import it.
  - `app/api/plan/route.ts` (new): `POST /api/plan`. It checks the body against `TripRequest`, checks that the key is set, calls Gemini with structured output (`generateObject` + `Itinerary`), and returns the itinerary. Errors use the friendly messages in `lib/gemini-errors.ts`.
  - `components/trip-form.tsx` (new, `"use client"`): the form (Starting city is prefilled with "Mangalore, Karnataka"), field errors, loading state, and the result.
  - `components/day-card.tsx` (new): draws one day, with the cost shown as e.g. "≈ $50–70 (estimate)" or "≈ ₹4,000–6,000 (estimate)". No interactivity, so it has no `"use client"`.
  - `app/page.tsx` (changed): adds the form below the heading. The quote and joke buttons stay where they are. Adds a changelog entry.
  - `README.md`, `CLAUDE.md`, `AGENTS.md`, `GEMINI.md` (changed): list `POST /api/plan` under Commands.

- **Data shapes:**
  ```ts
  // What the form sends (checked in the browser and again on the server)
  TripRequest = {
    startCity: string,     // where the trip begins; prefilled "Mangalore, Karnataka", editable; 1–100 chars
    region: string,        // "Rajasthan" or "Delhi, Agra, Jaipur"; 1–100 chars
    month: "January" | … | "December",
    days: number,          // whole number, 1–14
    travelers: string,     // "2 adults, 1 senior (uses a cane)"; 1–200 chars
    currency: "USD" | "INR", // defaults to "USD"
    budget: number,        // whole number above 0, in the chosen currency
    interests: string,     // "Forts, food"; 1–200 chars
  }

  // What Gemini must return (your shape)
  Itinerary = {
    tripTitle: string,
    summary: string,
    days: Array<{
      day: number,
      city: string,
      theme: string,
      morning: string,
      afternoon: string,
      evening: string,
      travel: { mode: string, from: string, to: string, hours: number } | null, // null on days with no intercity travel
      estCost: { min: number, max: number },  // a range in the requested currency (renamed from estCostINR)
    }>,
    tips: string[],
  }
  ```

- **Model call:**
  - Model: `GEMINI_MODEL` from `lib/model.ts`, currently `gemini-3.5-flash-lite`. No model name is typed anywhere else.
  - System: `TRIP_PLANNER_SYSTEM_PROMPT`.
  - Prompt: the form values written out as a short list, including the currency.
  - Reply: an `Itinerary` object, checked by Zod. If it doesn't match the shape, the user sees a friendly "Couldn't build a plan, please try again" message.
  - It runs only when the form is submitted (POST), never at build time, so `npm run build` still passes with no key.

## Decisions (answered)

1. **Travel times and seasons:** Gemini estimates them for the MVP. The cards and tips label them as estimates. The missing data files are a known gap and become the next spec.
2. **No follow-up questions:** every form field is required, and the prompt tells the model to plan directly.
3. **Starting city:** a required field, prefilled with "Mangalore, Karnataka". Day 1 includes the travel from there.
4. **Currency:** USD by default, with an INR option on the form. Gemini estimates the budget and costs directly in the chosen currency (no exchange rate). Costs stay as min–max ranges, per the prompt's "give ranges" rule.
5. **Day limit:** 1–14 days.

## 5. Tasks
<!-- One at a time. Run `npm run lint` and `npm run build` after each. -->
- [x] 1. Add `lib/prompts.ts` with the system prompt.
- [x] 2. Add `lib/itinerary.ts` with the `TripRequest` and `Itinerary` Zod schemas.
- [x] 3. Add `POST /api/plan`: check the input, call Gemini with structured output, return friendly errors. Test it once with a sample request.
- [x] 4. Add `components/day-card.tsx` to draw one day (city, theme, three parts of the day, travel, estimated cost).
- [x] 5. Add `components/trip-form.tsx`: eight fields (Starting city prefilled with "Mangalore, Karnataka"; currency USD/INR, default USD) with inline errors, a submit button with a loading state, and the result (title, summary, day cards, tips) or a friendly error.
- [x] 6. Put the form on `app/page.tsx`, add a changelog entry, and update the Commands section in README and the rules files.
- [ ] 7. Try the Rajasthan example in the browser and work through **Check**.

## 6. Check
- [ ] Every line in "Done when" is true
- [ ] `docs/critic-checklist.md` passes (known gap: travel times and seasons are model estimates until the data files exist)
- [ ] `npm run lint` and `npm run build` pass
