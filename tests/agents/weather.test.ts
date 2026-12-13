import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  WeatherReport,
  applyAssumptionRule,
  buildWeatherPrompt,
} from "@/lib/agents/weather";
import { SAMPLE_TRIPS } from "./samples";

const report: WeatherReport = {
  assumedPlace: null,
  summary: "Spring: mild days and cherry blossoms.",
  weather: "Mostly dry and sunny, occasional showers.",
  temperatureC: { min: 9, max: 20 },
  byArea: [],
  season: "peak",
  crowds: "high",
  hazards: [],
  goodFor: ["Temple walks", "Blossom viewing"],
  avoid: ["Golden Week at the start of May"],
  packing: ["Light jacket", "Comfortable shoes"],
  confidence: "high",
  caveats: ["Blossom timing varies by a week or two each year."],
};

describe("weather expert", () => {
  it("accepts a well-formed report", () => {
    assert.equal(WeatherReport.safeParse(report).success, true);
  });

  it("allows no temperature range for places that vary too much", () => {
    assert.equal(
      WeatherReport.safeParse({ ...report, temperatureC: null }).success,
      true,
    );
  });

  it("accepts different weather for different areas", () => {
    const split = {
      ...report,
      byArea: [
        {
          area: "Rajasthan",
          conditions: "Hot and humid, scattered monsoon showers",
          temperatureC: { min: 27, max: 36 },
        },
        {
          area: "Kerala",
          conditions: "Heavy monsoon rain most days",
          temperatureC: null,
        },
      ],
    };
    assert.equal(WeatherReport.safeParse(split).success, true);
    assert.equal(
      WeatherReport.safeParse({
        ...report,
        byArea: [{ area: "Kerala" }],
      }).success,
      false,
    );
  });

  it("rejects unknown season, crowd or confidence values", () => {
    assert.equal(
      WeatherReport.safeParse({ ...report, season: "summer" }).success,
      false,
    );
    assert.equal(
      WeatherReport.safeParse({ ...report, crowds: "huge" }).success,
      false,
    );
    assert.equal(
      WeatherReport.safeParse({ ...report, confidence: "sure" }).success,
      false,
    );
  });

  it("gives the model every trip detail it needs", () => {
    const prompt = buildWeatherPrompt(SAMPLE_TRIPS.japan);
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
