import { google } from "@ai-sdk/google";
import { NoObjectGeneratedError, generateObject } from "ai";
import { z } from "zod";
import { englishNameOf } from "@/lib/i18n/languages";
import { Itinerary, TripRequest } from "@/lib/itinerary";
import {
  MISSING_KEY_MESSAGE,
  describeGeminiError,
  hasGeminiKey,
} from "@/lib/gemini-errors";
import { GEMINI_MODEL } from "@/lib/model";
import { TRIP_PLANNER_SYSTEM_PROMPT } from "@/lib/prompts";

// A full itinerary takes longer than a quick check; give the function time.
export const maxDuration = 60;

const TIMEOUT_MS = 55_000;

/**
 * POST /api/plan
 *
 * Takes the trip form (TripRequest), asks Gemini for a day-by-day plan with
 * structured output, and returns it as an Itinerary. Server-only: the key
 * is read here and never sent to the browser.
 */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: "The request wasn't valid JSON." },
      { status: 400 },
    );
  }

  const parsed = TripRequest.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      {
        error: "Some trip details need fixing.",
        fieldErrors: z.flattenError(parsed.error).fieldErrors,
      },
      { status: 400 },
    );
  }
  const trip = parsed.data;

  if (!hasGeminiKey()) {
    return Response.json({ error: MISSING_KEY_MESSAGE }, { status: 503 });
  }

  const prompt = [
    "Plan this trip:",
    `- Starting city: ${trip.startCity}`,
    `- Region or cities: ${trip.region}`,
    `- Month: ${trip.month}`,
    `- Days: ${trip.days}`,
    `- Travelers: ${trip.travelers}`,
    `- Total budget: ${trip.budget} ${trip.currency}`,
    `- Interests: ${trip.interests}`,
    `- Currency for all costs: ${trip.currency}`,
    `- Language for all text: ${englishNameOf(trip.language)}`,
  ].join("\n");

  try {
    const { object } = await generateObject({
      model: google(GEMINI_MODEL),
      schema: Itinerary,
      system: TRIP_PLANNER_SYSTEM_PROMPT,
      prompt,
      abortSignal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return Response.json({ itinerary: object, currency: trip.currency });
  } catch (error) {
    if (NoObjectGeneratedError.isInstance(error)) {
      return Response.json(
        { error: "Couldn't build a plan this time. Please try again." },
        { status: 502 },
      );
    }
    if (
      error instanceof Error &&
      (error.name === "TimeoutError" || error.name === "AbortError")
    ) {
      return Response.json(
        {
          error:
            "Planning took too long. Please try again, maybe with fewer days.",
        },
        { status: 504 },
      );
    }
    return Response.json(
      { error: describeGeminiError(error) },
      { status: 502 },
    );
  }
}
