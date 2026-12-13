import { google } from "@ai-sdk/google";
import { streamText } from "ai";
import { z } from "zod";
import { ChatRequest, MAX_BODY } from "@/lib/chat";
import {
  MISSING_KEY_MESSAGE,
  describeGeminiError,
  hasGeminiKey,
} from "@/lib/gemini-errors";
import { englishNameOf } from "@/lib/i18n/languages";
import { GEMINI_MODEL } from "@/lib/model";
import { TRIP_CHAT_SYSTEM_PROMPT } from "@/lib/prompts";

// Answers stream for a while; give the function time.
export const maxDuration = 60;

const TIMEOUT_MS = 55_000;

/** True when the error is our timeout or the traveler pressing Stop. */
function isAbort(error: unknown) {
  return (
    error instanceof Error &&
    (error.name === "TimeoutError" || error.name === "AbortError")
  );
}

/** A friendly JSON error for problems before any text has been sent. */
function errorResponse(error: unknown) {
  if (isAbort(error)) {
    return Response.json(
      { error: "The answer took too long. Please try again." },
      { status: 504 },
    );
  }
  return Response.json({ error: describeGeminiError(error) }, { status: 502 });
}

/**
 * POST /api/chat
 *
 * Answers a follow-up question about the plan on screen. The browser sends
 * the trip, the plan and the conversation so far (ChatRequest); the answer
 * comes back as plain text, streamed piece by piece. Server-only: the key is
 * read here and never sent to the browser.
 */
export async function POST(request: Request) {
  const raw = await request.text();
  if (raw.length > MAX_BODY) {
    return Response.json(
      { error: "This chat is too long. Plan the trip again to start fresh." },
      { status: 413 },
    );
  }

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return Response.json(
      { error: "The request wasn't valid JSON." },
      { status: 400 },
    );
  }

  const parsed = ChatRequest.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      {
        error: "The question couldn't be sent. Please try again.",
        fieldErrors: z.flattenError(parsed.error).fieldErrors,
      },
      { status: 400 },
    );
  }
  const { trip, itinerary, messages, language } = parsed.data;

  if (!hasGeminiKey()) {
    return Response.json({ error: MISSING_KEY_MESSAGE }, { status: 503 });
  }

  const system = [
    TRIP_CHAT_SYSTEM_PROMPT,
    "",
    "Trip details:",
    `- Starting city: ${trip.startCity}`,
    `- Destination: ${trip.destination}`,
    `- Month: ${trip.month}`,
    `- Days: ${trip.days}`,
    `- Travelers: ${trip.travelers}`,
    `- Total budget: ${trip.budget} ${trip.currency}`,
    `- Interests: ${trip.interests}`,
    `- Currency for all costs: ${trip.currency}`,
    "",
    "Itinerary (JSON):",
    JSON.stringify(itinerary),
    "",
    `Answer in ${englishNameOf(language)}. Keep place names recognisable.`,
  ].join("\n");

  const result = streamText({
    model: google(GEMINI_MODEL),
    system,
    messages,
    // Stop the model call on our timeout, or when the browser presses Stop.
    abortSignal: AbortSignal.any([
      request.signal,
      AbortSignal.timeout(TIMEOUT_MS),
    ]),
    onError: ({ error }) => {
      // Log only the error's name: the full error may echo request details.
      console.error(
        "Chat stream failed:",
        error instanceof Error ? error.name : "unknown",
      );
    },
  });

  // Wait for the first piece of text, so an early failure (bad key, quota,
  // timeout) becomes a friendly JSON error with the right status code.
  const parts = result.stream[Symbol.asyncIterator]();
  let first = "";
  try {
    while (!first) {
      const next = await parts.next();
      if (next.done) break;
      if (next.value.type === "error") return errorResponse(next.value.error);
      if (next.value.type === "text-delta") first = next.value.text;
    }
  } catch (error) {
    return errorResponse(error);
  }
  if (!first) {
    return Response.json(
      { error: "Couldn't get an answer this time. Please try again." },
      { status: 502 },
    );
  }

  // Then stream the rest as plain UTF-8 text.
  const encoder = new TextEncoder();
  const answer = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(encoder.encode(first));
    },
    async pull(controller) {
      try {
        // Skip non-text parts (step and finish markers): a pull that sends
        // nothing isn't called again, and the answer would never end.
        while (true) {
          const next = await parts.next();
          if (next.done || next.value.type === "error") {
            controller.close();
            return;
          }
          if (next.value.type === "text-delta") {
            controller.enqueue(encoder.encode(next.value.text));
            return;
          }
        }
      } catch {
        // A failure part-way through: end the answer where it got to.
        controller.close();
      }
    },
    async cancel() {
      await parts.return?.();
    },
  });

  return new Response(answer, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
