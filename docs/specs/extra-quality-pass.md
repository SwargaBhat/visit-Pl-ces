# Spec: Quality and UX pass

**Milestone:** Extra · **Status:** Approved

## 1. Why
As a traveler using World Trip Planner, I want the app to feel polished, fast and hard to get wrong, so that I trust the plan it gives me and enjoy using it.

## 2. Done when
<!-- Each line is something you can try in the browser. Drafted by the AI from your request: edit freely. -->
- [ ] The **Starting city** box is empty, with the hint "Type your starting city", so nobody plans from Mangalore by mistake. Leaving it empty shows "Starting city is required".
- [ ] Typing a budget the way people write it ("1,500", "1 500", "1,50,000") works.
- [ ] While a plan is being made, I see placeholder day cards and "This usually takes 10–30 seconds", not just a button label.
- [ ] When the plan arrives, the page scrolls to it. When the form has mistakes, the cursor jumps to the first one.
- [ ] Each day's travel line shows an icon that matches the mode (✈️ flight, 🚆 train, 🚌 bus, 🚗 car, ⛴️ ferry).
- [ ] On a phone, a **💬 Ask about your trip** link at the top of the plan jumps to the chat.
- [ ] If the server sends back an error page or the connection drops, the message says what happened in plain words. It doesn't say "Is it running?".
- [ ] The page uses the intended Geist font. The browser console shows no React warnings.
- [ ] Sharing the link in a chat app shows the title and description.
- [ ] `npm test` runs automated checks and they pass.

## 3. Not now
- New features beyond the optional list in the Plan (accounts, saving trips, maps, bookings)
- Changing the look and colours: this pass fixes and polishes, it doesn't redesign
- Translating the games' screen-reader-only labels (a known gap, noted below)

---
<!-- Everything below is drafted by the AI and approved by you before any code. -->

## 4. Plan

### What the audit found
Ranked most important first. The confirmed items were found by reading the code or by testing with `curl`.

| # | Finding | Effect on users | Status |
|---|---------|-----------------|--------|
| 1 | Starting city is prefilled "Mangalore, Karnataka" | Easy to plan from the wrong city without noticing | Confirmed |
| 2 | Budget "1,500" or "1 500" is rejected as "not a number" | The most natural way to type money fails | Confirmed |
| 3 | A plan takes 10–30 s and the only sign is the button text | Feels frozen; people click away | Confirmed |
| 4 | When the plan arrives the page doesn't move, focus stays on the button, and screen readers hear nothing | People miss the result, especially on phones | Confirmed |
| 5 | Form errors don't move the cursor to the first wrong field | Hard to find what to fix in a 9-field form | Confirmed |
| 6 | If the server returns a non-JSON page (e.g. a Vercel timeout page), the app says "Couldn't reach the server. Is it running?" | Wrong, developer-style message for real users | Confirmed |
| 7 | `globals.css` sets `font-family: Arial`, so the Geist font is downloaded but never shown | Slower page and the wrong look | Confirmed |
| 8 | The changelog uses `milestone` as the React key, and 4 entries are "Extra" | Duplicate-key warnings; React may mix up list items | Confirmed |
| 9 | The travel line always shows 🚆, even for flights | Looks careless | Confirmed |
| 10 | On phones the chat sits below a long plan | Many people never find it | Confirmed |
| 11 | No theme colour or link-preview (Open Graph) tags | Plain grey preview when the link is shared | Confirmed |
| 12 | No automated tests; translation checks live only in a temporary script | Regressions slip in unnoticed | Confirmed |
| 13 | The Hangman secret box is a password field; Chrome may offer to "save password" | Confusing pop-up | Plausible: check in the browser |
| 14 | Games' screen-reader labels are English only | Gap for screen-reader users in other languages | Confirmed, left for later |

### Changes
- **Form** (`components/trip-form.tsx`):
  - **Starting city:** empty by default, with the new placeholder text `trip.startCityPlaceholder` ("Type your starting city"), plus autocomplete hints.
  - **Budget:** spaces, commas and apostrophes are removed before the number is read. The parsing lives in `lib/parse.ts`, so it can be tested.
  - **Mistakes:** after a failed check, the cursor moves to the first field with a mistake.
  - **While planning:** three placeholder day cards that gently pulse, plus the note `trip.wait` ("This usually takes 10–30 seconds").
  - **When the plan arrives:** the page scrolls smoothly to it and focus moves to the trip title, so screen readers read it out.
  - **Error messages:** a dropped connection says `common.offline`, reworded to "Couldn't connect. Check your internet and try again." A reply that isn't JSON says `common.error`. The quote and joke buttons get the same fix.
- **Day cards:** a helper in `lib/money.ts` (moved out of `day-card.tsx`, so it can be tested) picks the travel icon from the mode, using English keywords and 🧭 when none match.
- **Phones:** a `lg:hidden` link **💬 Ask about your trip** under the trip title jumps to the chat.
- **Page and layout:**
  - The body uses the Geist font.
  - The changelog's React key becomes `milestone + title`.
  - `layout.tsx` gets `viewport.themeColor` and Open Graph title and description.
- **Hangman:** if the browser check confirms the save-password pop-up, the box becomes a text field with dot masking (`-webkit-text-security`) and `autoComplete="off"`.
- **Texts:** 3 new or changed texts (`trip.startCityPlaceholder`, `trip.wait`, `common.offline`), in all 27 languages.
- **Tests** (`npm test`, using Node's built-in test runner and Node 26's built-in TypeScript support, so no new packages):
  - **Setup:** a small `scripts/test-resolve.mjs` hook lets the tests use the `@/` imports.
  - **`tests/schemas.test.ts`:** TripRequest and ChatRequest accept good input and reject bad input (empty city, 15 days, an unknown currency, a 501-character question, a last message that isn't a question).
  - **`tests/parse.test.ts`:** budgets like "1,500", "1 500" and "1,50,000", plus non-numbers.
  - **`tests/money.test.ts`:** money for all 10 currencies, Indian grouping for INR, and travel icons.
  - **`tests/hangman.test.ts`:** the secret-word check, after moving `cleanWord` to `lib/hangman.ts`.
  - **`scripts/check-i18n.mjs`:** checks that every language has every text with the same `{placeholders}`. It runs as part of `npm test`.
  - The tests don't call Gemini, need no key, and cost nothing.

### Optional items: all five approved (A–E)
- **A. Planner first:** move the games under the planner. Top travel apps lead with their main job, and the page title would also come before the games' heading for screen readers. You asked for games at the top, so this is your choice.
- **B. Starter questions in the chat:** three tap-to-ask buttons, for example "What should I pack?". The chat spec left these out.
- **C. Copy plan:** a button that copies the whole plan as text, to paste into WhatsApp or email.
- **D. Keep the last plan after a refresh**, saved in the browser only.
- **E. Hide the model name** under the quote ("✓ Gemini connected · gemini-…"). It's useful in the workshop but technical for travelers.

How they are built:
- **A:** the page order becomes: title → planner (and its results) → games → quote and joke → changelog.
- **B:** while the chat is empty, three buttons ask "What should we pack?", "Where should we eat on day 1?" and "How can we save money on this trip?". Tapping one sends it.
- **C:** a **📋 Copy plan** button above the days. It copies the title, summary, every day and the tips as plain text, then shows "✓ Copied". If the browser blocks copying, it says so.
- **D:** each new plan is saved in this browser (`localStorage`), read through `useSyncExternalStore` like the language choice. After a refresh the last plan shows again, with "Your last plan, saved on this device" and a **Clear plan** button. The chat isn't saved, as agreed in the chat spec.
- **E:** the caption keeps "✓ Gemini connected" and drops the model ID.
- **New texts for A–E**, in all 27 languages: `plan.copy`, `plan.copied`, `plan.copyFailed`, `plan.saved`, `plan.clear`, `chat.suggest1`, `chat.suggest2` and `chat.suggest3`.

## 5. Tasks
<!-- One at a time. Run `npm run lint` and `npm run build` after each. -->
- [x] 1. Tests first: the test runner, moving `cleanWord` and the money helpers into `lib/`, schema tests, and the i18n check. The budget parser (`lib/parse.ts`) was written here with its tests and wired into the form in task 3.
- [x] 2. Bugs: the font, changelog keys, error messages for non-JSON replies, and meta tags.
- [x] 3. Form: the empty starting city, budget parsing, focus on the first mistake, the loading cards, and scrolling to the plan.
- [x] 4. Plan view: travel icons and the phone link to the chat.
- [x] 5. Optional items A–E.
- [x] 6. All new texts (3 + 8) in all 27 languages.
- [ ] 7. Test pass: `npm test`, lint and build; API edge cases with `curl`; a real plan and chat. Then a checklist for your browser check (phone width, keyboard only, a language switch, Hangman in Chrome). Then the changelog and **Check**. (automated checks, served-page checks and docs done; browser checklist left)

## 6. Check
- [ ] Every line in "Done when" is true
- [x] `docs/critic-checklist.md` passes (known gap: travel times and seasons are model estimates)
- [x] `npm run lint`, `npm run build` and `npm test` pass
