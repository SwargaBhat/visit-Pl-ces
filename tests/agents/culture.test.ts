import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  CultureGuide,
  buildCulturePrompt,
  markEventDates,
} from "@/lib/agents/culture";
import { SAMPLE_TRIPS } from "./samples";

const highlight = {
  name: "Fushimi Inari Shrine",
  city: "Kyoto",
  why: "Thousands of torii gates; go early.",
  interest: "temples",
};

const guide: CultureGuide = {
  highlights: [
    highlight,
    { ...highlight, name: "Kiyomizu-dera" },
    { ...highlight, name: "Dotonbori", city: "Osaka", interest: "food" },
  ],
  food: [
    { dish: "Takoyaki", where: "Osaka, Dotonbori", note: "Street snack." },
  ],
  etiquette: ["Bow slightly when greeting."],
  events: [
    {
      name: "Cherry blossom viewing (hanami)",
      city: "Kyoto",
      when: "Usually early April; check the dates",
      note: "Parks get crowded.",
    },
  ],
  phrases: [{ phrase: "Arigatou gozaimasu", meaning: "Thank you very much" }],
  travelerNotes: ["Many temples have stairs."],
  confidence: "high",
};

describe("culture agent", () => {
  it("accepts a well-formed guide", () => {
    assert.equal(CultureGuide.safeParse(guide).success, true);
  });

  it("needs at least 3 and at most 12 highlights", () => {
    assert.equal(
      CultureGuide.safeParse({ ...guide, highlights: [highlight] }).success,
      false,
    );
    const many = Array.from({ length: 13 }, () => highlight);
    assert.equal(
      CultureGuide.safeParse({ ...guide, highlights: many }).success,
      false,
    );
  });

  it("allows a month with no known events", () => {
    assert.equal(
      CultureGuide.safeParse({ ...guide, events: [] }).success,
      true,
    );
  });

  it("gives the model the interests and travelers", () => {
    const prompt = buildCulturePrompt(SAMPLE_TRIPS["rajasthan-dec"]);
    assert.ok(prompt.includes("forts, food"));
    assert.ok(prompt.includes("1 senior who walks slowly"));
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
