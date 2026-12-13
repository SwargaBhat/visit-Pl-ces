# Spec: Sites expert

**Milestone:** M2 extension (7 specialists) · **Status:** Approved · **Order:** 5 of 7 (weather → transport → accommodation → food → sites → activities → team)

## 1. Why
As a traveler, I want the places most worth seeing for my interests, with how long they take, the best time to go and how to behave there, so that my days include the right sights at the right time, respectfully.

## 2. Done when
<!-- Drafted by the AI from your request: edit freely. -->
- [x] `npm run agent -- sites` shows a sites guide for the sample Japan trip. It has 4–12 **sites**. Each has:
  - the city;
  - why it suits these travelers;
  - which interest it matches;
  - **time needed** in hours;
  - the **best time to visit** (for example "early morning, before the crowds");
  - an **access note**.

  It also gives **etiquette** and a few useful **phrases**.
- [x] With the interests "forts", Rajasthan's sites are mostly forts and palaces. *(Tried: Amber, Nahargarh and Jaigarh forts, and the City Palace.)*
- [x] For a senior who walks slowly, the access notes are specific ("long steep ramp; jeep available").
- [x] A bad model reply fails the Zod check with a clear error.

## 3. Not now
- Opening hours, ticket prices or bookings
- Events and experiences (the activities expert covers these)

---
<!-- Everything below is drafted by the AI and approved by you before any code. -->

## 4. Plan
- **New agent, split from the culture agent:** it takes the culture agent's highlights, etiquette and phrases. `lib/agents/sites.ts`, following the same conventions.
- **Data shape (Zod):**
  ```ts
  SitesGuide = z.object({
    sites: z.array(z.object({
      name: z.string(), city: z.string(),
      why: z.string(),
      interest: z.string().nullable(),
      hoursNeeded: z.number().positive(),
      bestTime: z.string(),
      access: z.string().describe("Stairs, ramps, walking distance, dress code"),
    })).min(4).max(12),
    etiquette: z.array(z.string()).max(8),
    phrases: z.array(z.object({ phrase: z.string(), meaning: z.string() })).max(6),
    confidence: Confidence,
  });
  ```
- **Prompt:**
  - You are a sightseeing expert.
  - Pick places that match the interests first.
  - Say how long each takes and the best time of day.
  - Be specific about access for these travelers.
  - Never invent opening hours or prices.
  - Stay on places to see.
- **Files:**
  - `lib/agents/sites.ts`;
  - `tests/agents/sites.test.ts`;
  - `npm run agent -- sites`.

## 5. Tasks
<!-- One at a time. Run `npm run lint`, `npm test` and `npm run build` after each. -->
- [x] 1. The schema, prompt and builder, plus tests.
- [x] 2. `runSitesAgent`. Try it on Japan, Rajasthan in December (senior, forts) and Japan with hiking, then adjust. *(First run: food markets appeared, overlapping the food expert, and Jodhpur, about 5 h away, was in a 3-day Jaipur trip. The prompt now leaves food to the food expert and keeps trips of 3 days or fewer around one city. Second run was clean. Hiking gave Fushimi Inari, the Arashiyama monkey park and Minoh. Runs took 3–17 s.)*

## 6. Check
- [x] Every line in "Done when" is true
- [x] `docs/critic-checklist.md` passes
- [x] `npm run lint`, `npm test` and `npm run build` pass
