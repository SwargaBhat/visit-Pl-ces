import { NoObjectGeneratedError, NoOutputGeneratedError } from "ai";
import { z } from "zod";
import { AllAgentsFailedError, planTrip } from "@/lib/agents";
import { TripRequest } from "@/lib/itinerary";
import {
  MISSING_KEY_MESSAGE,
  describeGeminiError,
  hasGeminiKey,
} from "@/lib/gemini-errors";

// Seven experts in parallel, then the composer: give the function time.
export const maxDuration = 60;

const TIMEOUT_MS = 55_000;

/**
 * POST /api/plan
 *
 * Takes the trip form (TripRequest) and runs the M2 multi-agent planner:
 * weather, transport, accommodation, food, sites, activities and budget
 * experts in parallel, then a composer that returns the Itinerary (lib/agents). Server-only: the key is read on
 * the server and never sent to the browser.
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

  try {
    const { itinerary } = await planTrip(trip, {
      abortSignal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return Response.json({ itinerary, currency: trip.currency });
  } catch (error) {
    // No agent answered: report why the first one failed (e.g. a bad key).
    if (error instanceof AllAgentsFailedError) {
      return Response.json(
        { error: describeGeminiError(error.cause) },
        { status: 502 },
      );
    }
    if (
      NoObjectGeneratedError.isInstance(error) ||
      NoOutputGeneratedError.isInstance(error)
    ) {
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
