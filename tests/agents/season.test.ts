import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  SeasonReport,
  applyAssumptionRule,
  buildSeasonPrompt,
} from "@/lib/agents/season";
import { SAMPLE_TRIPS } from "./samples";

const report: SeasonReport = {
  assumedPlace: null,
  summary: "Spring: mild days and cherry blossoms.",
  weather: "Mostly dry and sunny, occasional showers.",
  temperatureC: { min: 9, max: 20 },
  season: "peak",
  crowds: "high",
  hazards: [],
  goodFor: ["Temple walks", "Blossom viewing"],
  avoid: ["Golden Week at the start of May"],
  packing: ["Light jacket", "Comfortable shoes"],
  confidence: "high",
  caveats: ["Blossom timing varies by a week or two each year."],
};

describe("season agent", () => {
  it("accepts a well-formed report", () => {
    assert.equal(SeasonReport.safeParse(report).success, true);
  });

  it("allows no temperature range for places that vary too much", () => {
    assert.equal(
      SeasonReport.safeParse({ ...report, temperatureC: null }).success,
      true,
    );
  });

  it("rejects unknown season, crowd or confidence values", () => {
    assert.equal(
      SeasonReport.safeParse({ ...report, season: "summer" }).success,
      false,
    );
    assert.equal(
      SeasonReport.safeParse({ ...report, crowds: "huge" }).success,
      false,
    );
    assert.equal(
      SeasonReport.safeParse({ ...report, confidence: "sure" }).success,
      false,
    );
  });

  it("gives the model every trip detail it needs", () => {
    const prompt = buildSeasonPrompt(SAMPLE_TRIPS.japan);
    for (const part of [
      "Japan: Kyoto and Osaka",
      "April",
      "5",
      "2 adults",
      "temples, food",
    ]) {
      assert.ok(prompt.includes(part), `missing ${part}`);
    }
  });

  it("marks a guessed destination as low confidence", () => {
    const guessed = applyAssumptionRule({
      ...report,
      assumedPlace: "Tenerife",
    });
    assert.equal(guessed.confidence, "low");
    assert.equal(applyAssumptionRule(report).confidence, "high");
  });
});
