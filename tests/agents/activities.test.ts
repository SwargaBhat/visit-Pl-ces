import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  ActivitiesGuide,
  buildActivitiesPrompt,
  markEventDates,
} from "@/lib/agents/activities";
import { SAMPLE_TRIPS } from "./samples";

const activity = {
  name: "Tea ceremony",
  city: "Kyoto",
  type: "class" as const,
  why: "A calm, hands-on taste of Kyoto tradition",
  interest: "temples",
  hours: 1.5,
  suits: "all ages",
};

const guide: ActivitiesGuide = {
  activities: [activity, activity, { ...activity, interest: null }],
  events: [
    {
      name: "Miyako Odori",
      city: "Kyoto",
      when: "Usually throughout April (check the dates)",
      note: "Geiko dance performances.",
    },
  ],
  rainyDay: ["Kyoto Railway Museum"],
  confidence: "high",
};

describe("activities expert", () => {
  it("accepts a well-formed guide", () => {
    assert.equal(ActivitiesGuide.safeParse(guide).success, true);
  });

  it("allows a month with no known events", () => {
    assert.equal(
      ActivitiesGuide.safeParse({ ...guide, events: [] }).success,
      true,
    );
  });

  it("needs 3 to 10 activities, a known type and a positive duration", () => {
    assert.equal(
      ActivitiesGuide.safeParse({ ...guide, activities: [activity] }).success,
      false,
    );
    const odd = {
      ...guide,
      activities: [{ ...activity, type: "sightseeing" }, activity, activity],
    };
    assert.equal(ActivitiesGuide.safeParse(odd).success, false);
    const instant = {
      ...guide,
      activities: [{ ...activity, hours: 0 }, activity, activity],
    };
    assert.equal(ActivitiesGuide.safeParse(instant).success, false);
  });

  it("gives the model the interests and travelers", () => {
    const prompt = buildActivitiesPrompt(SAMPLE_TRIPS["japan-hiking"]);
    assert.ok(prompt.includes("hiking, wildlife"));
    assert.ok(prompt.includes("2 adults"));
  });

  it("tells the traveler to check every event's dates", () => {
    const unmarked = {
      ...guide,
      events: [
        { ...guide.events[0], when: "Usually early April", note: "Busy." },
      ],
    };
    assert.match(markEventDates(unmarked).events[0].when, /check the dates/);
    // Already marked: left alone, not doubled.
    assert.equal(markEventDates(guide).events[0].when, guide.events[0].when);
  });
});
