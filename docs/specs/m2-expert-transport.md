# Spec: Transport expert

**Milestone:** M2 extension (7 specialists) · **Status:** Draft · **Order:** 2 of 7 (weather → transport → accommodation → food → sites → activities → team)

## 1. Why
As a traveler, I want a realistic route and clear advice on getting there and getting around (passes, airport transfers, what to book ahead), so that travel days work and I don't waste hours or money on the wrong tickets.

## 2. Done when
<!-- Drafted by the AI from your request: edit freely. -->
- [ ] `npm run agent -- transport` shows a transport plan for the sample Japan trip. It has everything today's logistics agent gives (arrival, bases with nights, legs with hours, departure, pace, warnings), plus:
  - **airport transfers**;
  - **local transport per city**;
  - **passes or cards worth buying**;
  - **what to book ahead**.
- [ ] The over-packed India request still gets pace `packed` and a warning to drop stops. Nights still never exceed the days; if they do, a warning is added.
- [ ] A bad model reply fails the Zod check with a clear error.

## 3. Not now
- Timetables, live prices or bookings
- Exact fares (the budget expert gives cost ranges)

---
<!-- Everything below is drafted by the AI and approved by you before any code. -->

## 4. Plan
- **Replaces the logistics agent:** `logistics.ts` becomes `lib/agents/transport.ts`, keeping `Leg`, the bases, `totalNights`, `checkNights` and the stay-on-topic rule.
- **New in the schema:**
  ```ts
  airportTransfers: z.array(z.object({ city: z.string(), how: z.string(), hours: z.number().positive() })),
  localTransport: z.array(z.object({                // was a list of strings
    city: z.string(),
    options: z.array(z.string()).describe("e.g. 'subway + IC card', 'auto-rickshaw: agree the fare first'"),
  })),
  passes: z.array(z.object({ name: z.string(), worthIt: z.string() }))
    .describe("Rail passes, transit cards; empty if none help"),
  bookAhead: z.array(z.string()),
  ```
- **Prompt:** today's logistics prompt, plus the new fields. It still says: no costs, no sights.
- **Files:**
  - `lib/agents/transport.ts`;
  - `tests/agents/transport.test.ts`, moved from the logistics tests plus the new fields;
  - `npm run agent -- transport`.

## 5. Tasks
<!-- One at a time. Run `npm run lint`, `npm test` and `npm run build` after each. -->
- [ ] 1. Create `transport.ts` from `logistics.ts` with the new fields, plus the tests.
- [ ] 2. Try it on Japan, Rajasthan in December and the over-packed request, then adjust.

## 6. Check
- [ ] Every line in "Done when" is true
- [ ] `docs/critic-checklist.md` passes (known gap: travel times are model estimates; no data file)
- [ ] `npm run lint`, `npm test` and `npm run build` pass
