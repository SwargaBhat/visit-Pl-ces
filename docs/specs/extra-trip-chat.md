# Spec: Follow-up chat next to the itinerary

**Milestone:** Extra · **Status:** Approved

## 1. Why
As a traveler who has just got a day-by-day plan, I want to ask follow-up questions about that plan in a chat beside it, so that I can check details (what to pack, where to eat, how to fill a rainy afternoon) without re-planning the whole trip.

## 2. Done when
<!-- Each line is something you can try in the browser. Drafted by the AI from your request: edit freely. -->
- [ ] After a plan appears, an **Ask about your trip** chat sits to the right of the itinerary on a laptop, and below it on a phone.
- [ ] When I ask a question (for example "What should we pack for day 2?"), the answer appears word by word as it is written, and it is about **my** plan: it knows the destination, days, month, travelers, budget and currency.
- [ ] I can ask several questions in a row, and the chat remembers the earlier ones ("and on day 3?").
- [ ] A **Stop** button ends an answer early and keeps what was written so far.
- [ ] Answers come in the language I picked in the top-right menu.
- [ ] When I plan a new trip, the chat starts fresh.
- [ ] When the answer fails (no key, timeout, server offline), I see a friendly message in the chat and can try again.

## 3. Not now
- The chat changing the itinerary or the day cards (it only answers questions)
- Saving the chat between visits, or sharing it
- Live prices, bookings, maps, weather or web search
- Formatted answers (bold, links, tables): answers are plain text
- Voice input, file uploads, starter-question buttons

---
<!-- Everything below is drafted by the AI and approved by you before any code. -->

## 4. Plan
- **How it works, in one picture:**
  ```
  Browser (chat box) ──POST /api/chat {trip, itinerary, messages, language}──▶ Route handler
          ▲                                                             │ checks it with Zod
          │  text arrives in small pieces (a stream)                    │ streamText(Gemini)
          └──────────────────────────────────────────────────────────────┘
  ```
  The server keeps nothing. Every question sends the trip, the plan and the conversation so far, so there is no database.

- **Files:**
  - `lib/chat.ts` (new): the Zod schemas below, plus `MAX_MESSAGES = 20` and `MAX_QUESTION = 500` characters.
  - `lib/prompts.ts` (changed): a new `TRIP_CHAT_SYSTEM_PROMPT`.
  - `app/api/chat/route.ts` (new): checks the body, then calls `streamText` with `GEMINI_MODEL` and returns `result.toTextStreamResponse()`. The key is read only here, on the server, as today. It sets `maxDuration = 60` and a 55-second timeout like `/api/plan`. A bad body gets the same `{error, fieldErrors}` reply as `/api/plan`. If the model fails, the server logs only the error's name, never the message or the key.
  - `components/trip-chat.tsx` (new, `"use client"`): shows the message list, a text box (Enter sends, Shift+Enter adds a new line), **Send**, and **Stop** while an answer is coming.
    - It reads the reply with `fetch` and `response.body.getReader()`, adding each piece to the last message as it arrives, so no new package is needed.
    - **Stop** uses an `AbortController`.
    - It sends at most the last 20 messages.
    - The message list scrolls by itself, and a status line ("Planner is typing…") is read out to screen readers instead of every word.
  - `components/trip-form.tsx` (changed):
    - It keeps the submitted trip next to the plan.
    - Once a plan is shown, it puts `<TripChat>` beside the itinerary.
    - The chat gets `key` set to the plan, so a new plan resets it.
    - On wide screens (`lg` and up), the results become two columns: itinerary on the left, the chat on the right. The chat sticks in view while you scroll the days. The page column is narrow today, so the results area widens to about 72rem on large screens.
    - On phones, the chat sits under the tips.
  - `lib/i18n/messages/*.ts` (changed): about 8 new chat texts in all 27 languages, as listed in the Data shapes below.
  - Changelog in `app/page.tsx`, README, and the command list in `CLAUDE.md`, `AGENTS.md` and `GEMINI.md`: add `POST /api/chat`, changing all three rules files together.

- **Data shapes (Zod):**
  ```ts
  ChatMessage = z.object({
    role: z.enum(["user", "assistant"]),
    content: z.string().trim().min(1).max(4000), // assistant answers can be longer than questions
  });
  ChatRequest = z.object({
    trip: TripRequest,          // the form values the plan was made from
    itinerary: Itinerary,       // the plan on screen, checked with the same schema as /api/plan's output
    messages: z.array(ChatMessage).min(1).max(MAX_MESSAGES)
      .refine(last message is from "user" and at most MAX_QUESTION characters),
    language: LanguageCodeSchema.default("en"),
  });
  ```
  New texts: `chat.heading` "Ask about your trip", `chat.intro` "Ask follow-up questions about this plan, like what to pack or where to eat.", `chat.placeholder` "Type your question…", `chat.send` "Send", `chat.stop` "Stop", `chat.you` "You", `chat.planner` "Planner", `chat.typing` "Planner is typing…", `chat.error` "Couldn't get an answer. Please try again."

- **Model call:** `streamText({ model: google(GEMINI_MODEL), system, messages, abortSignal })`.
  - The system prompt contains:
    - the trip details;
    - the itinerary as JSON;
    - the language line.
  - It also gives these rules:
    - Answer only about this trip, in under about 120 words.
    - Plain text, no Markdown.
    - Prices are estimated ranges in the trip's currency, marked as estimates.
    - Travel times and season advice are best estimates.
    - If you don't know, say so.
    - Don't claim to have changed the plan; suggest what the traveler could change.
    - Politely steer off-topic questions back to the trip.
  - The reply is plain text that arrives in pieces. It is not JSON, so there is no Zod schema for the answer. The rule "validate structured output with Zod" still holds for the plan, and the chat's *input* is fully checked with Zod.

- **Cost and safety:**
  - Each question is one model call.
  - Questions are capped at 500 characters and history at 20 messages, which keeps each request small.
  - The itinerary comes from the browser, so the server re-checks it with the `Itinerary` schema rather than trusting it.

## 5. Tasks
<!-- One at a time. Run `npm run lint` and `npm run build` after each. -->
- [x] 1. Schemas and prompt: `lib/chat.ts` and `TRIP_CHAT_SYSTEM_PROMPT`.
- [x] 2. Route: `app/api/chat/route.ts` with streaming, the timeout and friendly errors. Test with `curl -N` to see the pieces arrive.
- [x] 3. Chat box: `components/trip-chat.tsx` with streaming display, **Stop** and error messages, using the English texts.
- [x] 4. Layout: two columns next to the itinerary on wide screens, stacked on phones, and a reset on each new plan.
- [x] 5. The chat texts in the other 26 languages, then the placeholder check.
- [ ] 6. Test in the browser: a follow-up in English, one in Hindi, an off-topic question and **Stop**. Then the changelog, README and rules files, and **Check**. (route, languages, off-topic and Stop tested with curl; docs done; browser check left)

## 6. Check
- [ ] Every line in "Done when" is true
- [x] `docs/critic-checklist.md` passes (known gap: travel times and seasons are model estimates)
- [x] `npm run lint` and `npm run build` pass
