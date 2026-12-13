# Spec: Activities expert

**Milestone:** M2 extension (7 specialists) · **Status:** Approved · **Order:** 6 of 7 (weather → transport → accommodation → food → sites → activities → team)

## 1. Why
As a traveler, I want things to *do* beyond sightseeing, such as experiences, outdoor trips, classes, evenings out, events that month and rainy-day backups, so that the trip is fun and flexible.

## 2. Done when
<!-- Drafted by the AI from your request: edit freely. -->
- [x] `npm run agent -- activities` shows an activities guide for the sample Japan trip. It has 3–10 **activities**, each with:
  - a type (experience, outdoor, class, nightlife, shopping, wellness, family);
  - the city;
  - why it suits these travelers;
  - which interest it matches;
  - its **duration**;
  - who it **suits**.

  It also gives **events usually held that month** and **rainy-day options**.
- [x] Every event says "check the dates" (enforced in code, as in today's culture agent).
- [x] For the interests "hiking, wildlife", the activities change to match. *(Tried: the Fushimi Inari mountain hike, the Arashiyama monkey park, the Daimonji trail and the Minoh waterfall.)*
- [x] A bad model reply fails the Zod check with a clear error.

## 3. Not now
- Booking tours or tickets, or live event listings
- Activity prices (the budget expert covers costs)

---
<!-- Everything below is drafted by the AI and approved by you before any code. -->

## 4. Plan
- **New agent, split from the culture agent:** it takes the events and the `markEventDates` rule. `lib/agents/activities.ts`, following the same conventions.
- **Data shape (Zod):**
  ```ts
  ActivitiesGuide = z.object({
    activities: z.array(z.object({
      name: z.string(), city: z.string(),
      type: z.enum(["experience", "outdoor", "class", "nightlife", "shopping", "wellness", "family"]),
      why: z.string(),
      interest: z.string().nullable(),
      hours: z.number().positive(),
      suits: z.string().describe("e.g. 'all ages', 'fit walkers', 'not for small children'"),
    })).min(3).max(10),
    events: z.array(z.object({ name: z.string(), city: z.string(), when: z.string(), note: z.string() })),
    rainyDay: z.array(z.string()).max(5),
    confidence: Confidence,
  });
  ```
- **Prompt:**
  - You are an activities expert.
  - Suggest things to do (not sights to look at), matching the interests and the group.
  - List only events usually held that month, with typical timing, and say to check the dates.
  - Suggest rainy-day backups.
  - Never invent prices or booking details.
  - Stay on activities.
- **Files:**
  - `lib/agents/activities.ts`;
  - `tests/agents/activities.test.ts`, including the `markEventDates` tests moved from culture;
  - `npm run agent -- activities`.

## 5. Tasks
<!-- One at a time. Run `npm run lint`, `npm test` and `npm run build` after each. -->
- [x] 1. The schema, prompt, builder and `markEventDates`, plus tests.
- [x] 2. `runActivitiesAgent`. Try it on Japan, Japan with hiking, and Rajasthan in July (family), then adjust. *(First run: generic events such as "Spring Food and Craft Markets", and palace tours that overlap the sites expert. The prompt now asks only for named, recurring events (an empty list is fine), sets interest to null when nothing matches, and leaves forts, palaces, temples and museums to the sites expert. Second run: the Miyako Odori for Japan; no events for Rajasthan in July; a block-printing workshop, a folk show and a lake cruise. Every event said to check the dates. Runs took 1.6–12 s.)*

## 6. Check
- [x] Every line in "Done when" is true
- [x] `docs/critic-checklist.md` passes (known gap: events are model knowledge; dates must be checked)
- [x] `npm run lint`, `npm test` and `npm run build` pass
