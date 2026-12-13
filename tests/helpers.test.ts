import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { describeGeminiError } from "@/lib/gemini-errors";
import { cleanWord } from "@/lib/hangman";
import { CURRENCIES } from "@/lib/itinerary";
import { currencySymbol, formatMoney, travelIcon } from "@/lib/money";
import { parseWholeNumber } from "@/lib/parse";

describe("parseWholeNumber (budget and days boxes)", () => {
  it("reads numbers the way people type them", () => {
    assert.equal(parseWholeNumber("1500"), 1500);
    assert.equal(parseWholeNumber("1,500"), 1500);
    assert.equal(parseWholeNumber(" 1 500 "), 1500);
    assert.equal(parseWholeNumber("1,50,000"), 150000);
    assert.equal(parseWholeNumber("1'500"), 1500);
  });

  it("treats an empty box as missing", () => {
    assert.equal(parseWholeNumber(""), undefined);
    assert.equal(parseWholeNumber("   "), undefined);
  });

  it("turns anything else into NaN, so the form can say so", () => {
    assert.ok(Number.isNaN(parseWholeNumber("lots")));
    assert.ok(Number.isNaN(parseWholeNumber("$1500")));
    assert.ok(Number.isNaN(parseWholeNumber("12abc")));
  });

  it("keeps decimals, so the form can ask for a whole number", () => {
    assert.equal(parseWholeNumber("7.5"), 7.5);
  });
});

describe("money", () => {
  it("formats every currency with no decimals", () => {
    for (const currency of CURRENCIES) {
      const text = formatMoney(1234.56, currency);
      assert.match(text, /1,23[45]/, `${currency}: ${text}`);
      assert.doesNotMatch(text, /\.\d/, `${currency}: ${text}`);
    }
  });

  it("uses Indian grouping for rupees in every language", () => {
    assert.equal(formatMoney(150000, "INR", "en"), "₹1,50,000");
    assert.equal(formatMoney(150000, "INR", "de"), "₹1,50,000");
  });

  it("follows the page language for other currencies", () => {
    assert.match(formatMoney(1500, "EUR", "de"), /1\.500/);
  });

  it("gives the short symbol for each currency", () => {
    assert.equal(currencySymbol("USD"), "$");
    assert.equal(currencySymbol("EUR"), "€");
    assert.equal(currencySymbol("INR"), "₹");
    assert.equal(currencySymbol("GBP"), "£");
    for (const currency of CURRENCIES) assert.ok(currencySymbol(currency));
  });
});

describe("travelIcon", () => {
  it("matches common travel modes", () => {
    assert.equal(travelIcon("flight"), "✈️");
    assert.equal(travelIcon("Flight + train"), "✈️");
    assert.equal(travelIcon("Shinkansen"), "🚆");
    assert.equal(travelIcon("train"), "🚆");
    assert.equal(travelIcon("overnight bus"), "🚌");
    assert.equal(travelIcon("private car"), "🚗");
    assert.equal(travelIcon("ferry"), "⛴️");
  });

  it("doesn't mistake an airport train for a flight", () => {
    assert.equal(travelIcon("Airport express train"), "🚆");
  });

  it("falls back to a compass for anything else", () => {
    assert.equal(travelIcon("walk"), "🧭");
    assert.equal(travelIcon("उड़ान"), "🧭");
  });
});

describe("cleanWord (Hangman secret word)", () => {
  it("upper-cases and tidies spaces", () => {
    assert.equal(cleanWord("  new   york "), "NEW YORK");
    assert.equal(cleanWord("apple"), "APPLE");
  });

  it("needs 2–20 letters A–Z", () => {
    assert.equal(cleanWord("a"), null);
    assert.equal(cleanWord("ab"), "AB");
    assert.equal(cleanWord("a".repeat(20)), "A".repeat(20));
    assert.equal(cleanWord("a".repeat(21)), null);
    assert.equal(cleanWord("café"), null);
    assert.equal(cleanWord("r2d2"), null);
    assert.equal(cleanWord("   "), null);
  });
});

describe("describeGeminiError", () => {
  it("explains a rate limit, even after the SDK's retries wrap it", () => {
    const direct = { statusCode: 429 };
    const wrapped = { name: "AI_RetryError", lastError: { statusCode: 429 } };
    assert.match(describeGeminiError(direct), /rate limit/);
    assert.match(describeGeminiError(wrapped), /rate limit/);
  });

  it("never repeats the raw error message", () => {
    const message = describeGeminiError(new Error("details from the request"));
    assert.equal(message, "Gemini call failed.");
  });
});
