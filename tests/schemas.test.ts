import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { z } from "zod";
import { ChatRequest, MAX_MESSAGES, MAX_QUESTION } from "@/lib/chat";
import { TripRequest } from "@/lib/itinerary";
import { itinerary, trip } from "./fixtures";

/** The first error message for a field, or undefined if the input is valid. */
function errorFor(schema: z.ZodType, input: unknown, field: string) {
  const result = schema.safeParse(input);
  if (result.success) return undefined;
  const errors = z.flattenError(result.error).fieldErrors as Record<
    string,
    string[] | undefined
  >;
  return errors[field]?.[0];
}

describe("TripRequest (the trip form)", () => {
  it("accepts a complete trip", () => {
    assert.equal(TripRequest.safeParse(trip).success, true);
  });

  it("requires a starting city, ignoring spaces", () => {
    assert.equal(
      errorFor(TripRequest, { ...trip, startCity: "   " }, "startCity"),
      "err.required",
    );
  });

  it("requires a destination", () => {
    assert.equal(
      errorFor(TripRequest, { ...trip, destination: "" }, "destination"),
      "err.required",
    );
  });

  it("limits days to 1–14 whole days", () => {
    assert.equal(
      errorFor(TripRequest, { ...trip, days: 0 }, "days"),
      "err.daysMin",
    );
    assert.equal(
      errorFor(TripRequest, { ...trip, days: 15 }, "days"),
      "err.daysMax",
    );
    assert.equal(
      errorFor(TripRequest, { ...trip, days: 2.5 }, "days"),
      "err.daysWhole",
    );
  });

  it("rejects unknown currencies and months", () => {
    assert.equal(
      errorFor(TripRequest, { ...trip, currency: "XYZ" }, "currency"),
      "err.currency",
    );
    assert.equal(
      errorFor(TripRequest, { ...trip, month: "Smarch" }, "month"),
      "err.month",
    );
  });

  it("needs a positive whole budget", () => {
    assert.equal(
      errorFor(TripRequest, { ...trip, budget: Number.NaN }, "budget"),
      "err.budgetNumber",
    );
    assert.equal(
      errorFor(TripRequest, { ...trip, budget: -5 }, "budget"),
      "err.budgetPositive",
    );
  });

  it("defaults the language to English and rejects unknown ones", () => {
    const noLanguage: Partial<TripRequest> = { ...trip };
    delete noLanguage.language;
    assert.equal(TripRequest.parse(noLanguage).language, "en");
    assert.equal(
      TripRequest.safeParse({ ...trip, language: "xx" }).success,
      false,
    );
  });
});

describe("ChatRequest (the trip chat)", () => {
  const question = { role: "user" as const, content: "What should we pack?" };
  const chat = { trip, itinerary, messages: [question], language: "en" };

  it("accepts a question about a plan", () => {
    assert.equal(ChatRequest.safeParse(chat).success, true);
  });

  it("needs the last message to be a question", () => {
    const messages = [question, { role: "assistant", content: "Layers." }];
    assert.equal(ChatRequest.safeParse({ ...chat, messages }).success, false);
  });

  it(`limits a question to ${MAX_QUESTION} characters`, () => {
    const long = { role: "user", content: "a".repeat(MAX_QUESTION + 1) };
    assert.equal(
      ChatRequest.safeParse({ ...chat, messages: [long] }).success,
      false,
    );
    const max = { role: "user", content: "a".repeat(MAX_QUESTION) };
    assert.equal(
      ChatRequest.safeParse({ ...chat, messages: [max] }).success,
      true,
    );
  });

  it(`limits history to ${MAX_MESSAGES} messages`, () => {
    const messages = Array.from({ length: MAX_MESSAGES + 1 }, () => question);
    assert.equal(ChatRequest.safeParse({ ...chat, messages }).success, false);
  });

  it("re-checks the plan instead of trusting it", () => {
    const broken = { ...itinerary, days: [] };
    assert.equal(
      ChatRequest.safeParse({ ...chat, itinerary: broken }).success,
      false,
    );
  });
});
