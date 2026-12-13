# Spec: Language switcher (English by default)

**Milestone:** Extra (not part of M0–M4) · **Status:** Approved

<!-- Sections 1–3 were drafted by the AI from your request and answers. They're yours: edit them freely before approving. -->

## 1. Why
As a traveller who may be more comfortable in another language, I want to switch the whole site and my trip plan into my language, so that I can understand and use it easily.

## 2. Done when
- [ ] When I open the home page, I see a language menu in the **top-right corner** set to **English**. It lists 27 languages, each written in its own script:
  - **India:** English, हिन्दी, ಕನ್ನಡ, தமிழ், తెలుగు, മലയാളം, বাংলা, मराठी
  - **Europe:** Français, Deutsch, Español, Português, Italiano, Nederlands, Svenska, Polski, Русский, Українська, Ελληνικά, Türkçe
  - **Asia and Africa:** 日本語, 中文（简体）, 한국어, Bahasa Indonesia, Tiếng Việt, ไทย, Kiswahili
- [ ] When I pick a language, the page text switches straight away: headings, the quote and joke buttons, every trip form label, placeholder and field error, the day cards, and all 7 games (tabs, messages and buttons). The changelog, the 122 jokes and the 122 quotes stay in English, with a small "(in English)" note where needed.
- [ ] When I plan a trip or show a quote with a language picked, Gemini writes the itinerary and the quote's travel note in that language.
- [ ] When I reload the page or come back later, my last choice is still selected, and the page's `lang` attribute matches it for screen readers.

## 3. Not now
- Translating the changelog, the jokes or the quotes. Puns don't survive translation, and famous quotes read best as written.
- Separate web addresses per language (like `/hi/...`), or picking a language automatically from the browser
- Right-to-left languages (such as Arabic, Urdu or Hebrew): they need a mirrored layout, so they'd be a separate spec
- Translating technical server errors (missing API key, rate limits). These stay in English.
- Hangman words: still Indian city names guessed with the A–Z alphabet
- Any i18n library or new dependency
- Professional translation review: see the note under Plan

---
<!-- Everything below is drafted by the AI and approved by you before any code. -->

## 4. Plan

- **How it works (no new dependency):**
  - Each language is a plain TypeScript file of texts, typed against the English file. If any language is missing a text, `npm run build` fails, so nothing is ever half-translated.
  - A small React "language provider" holds the current language, remembers it in the browser (`localStorage`), and updates `<html lang>`. Components call `t("trip.submit")` to get the text in the current language.
  - **Trade-off:** the server always renders English. On a return visit in another language, the page shows English for a split second before switching. Avoiding that would need per-language URLs (see Not now).

- **Files:**
  - `lib/i18n/languages.ts` (new): the 27 languages (code, native name, English name) and a Zod `LanguageCode` enum.
  - `lib/i18n/messages/en.ts` (new): every English text, which is the source of truth. Texts with numbers use placeholders, for example `"You won in {moves} moves!"`.
  - `lib/i18n/messages/<code>.ts` (new): one file per language (26 besides English), all typed as `Messages`. They're loaded only when picked, so visitors who stay in English don't download the other 26.
  - `components/i18n/language-provider.tsx` (new, `"use client"`): the context, `useT()`, the saved choice, and `<html lang>`.
  - `components/i18n/language-picker.tsx` (new, `"use client"`): a labelled `<select>` pinned to the top-right corner.
  - `components/i18n/t.tsx` (new, `"use client"`): a tiny `<T k="..."/>` component, so the server-rendered page can show translated text without being rewritten.
  - `app/layout.tsx` (changed): wraps the page in the provider.
  - `app/page.tsx` (changed): adds the picker, and the heading, tagline, badge and section titles use `<T>`.
  - Changed to use `t()`: `quote-button`, `joke-button`, `trip-form`, `day-card`, all 7 games, and `games-section`. Kite Flight's canvas text ("Tap to fly", "Game over") is translated too.
  - `lib/itinerary.ts` (changed): field errors become message keys (for example `"errors.days.max"`), which the form translates. `TripRequest` gains `language: LanguageCode`, defaulting to `"en"`.
  - `app/api/plan/route.ts` and `lib/prompts.ts` (changed): the prompt adds *"Write every text field of the plan in {English name of the language}."* The JSON keys stay the same.
  - `app/api/quote/route.ts` (changed): accepts `{ language }` in the body, checked with Zod and defaulting to English, and asks for the travel note in that language.
  - `README.md` (changed): folder tour, and how to add a language.

- **Data shapes:**
  ```ts
  LanguageCode = "en" | "hi" | "kn" | "ta" | "te" | "ml" | "bn" | "mr"
             | "fr" | "de" | "es" | "pt" | "it" | "nl" | "sv" | "pl" | "ru" | "uk" | "el" | "tr"
             | "ja" | "zh" | "ko" | "id" | "vi" | "th" | "sw"
  TripRequest  = { ...as before, language: LanguageCode }   // default "en"
  QuoteRequest = { language: LanguageCode }                 // default "en"
  ```

- **Model calls:** the same model and schemas as now. Only one prompt line changes. Day cards keep using the same `Itinerary` shape.

- **Month names** come from the browser's built-in `Intl` formatting in each language, so they don't need translating by hand.
- **Fonts:** Geist only covers Latin letters. Indian, Cyrillic, Greek, CJK and Thai scripts fall back to the device's built-in fonts, which phones, Windows and macOS all have. No new font downloads.

- **Translation quality:** the AI writes the translations. They should read naturally, but a native speaker should look over each language before you rely on it. Every file is plain text and easy to edit.

## 5. Tasks
<!-- One at a time. Run `npm run lint` and `npm run build` after each. -->
- [x] 1. Add the language list, the English messages, the provider, `<T>` and the picker (top-right). Wire them into `layout.tsx` and `page.tsx`. Only English exists at this step.
- [x] 2. Move the page, quote and joke buttons, trip form, day cards and field errors onto `t()`.
- [x] 3. Move the games section and all 7 games onto `t()`, including Kite Flight's canvas text.
- [ ] 4. Send the language to `/api/plan` and `/api/quote`, so Gemini answers in it. Test once in Hindi.
- [x] 5. Add Hindi and Kannada.
- [x] 6. Add Tamil, Telugu, Malayalam, Bengali and Marathi.
- [x] 7. Add the 12 European languages.
- [x] 8. Add the 7 Asian and African languages.
- [x] 9. Add the changelog entry and the README notes, then work through **Check**.

## 6. Check
- [ ] Every line in "Done when" is true
- [ ] `docs/critic-checklist.md` passes
- [x] `npm run lint` and `npm run build` pass
