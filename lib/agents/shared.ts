import { google } from "@ai-sdk/google";
import { Output, generateText } from "ai";
import { z } from "zod";
import type { TripRequest } from "@/lib/itinerary";
import { GEMINI_MODEL } from "@/lib/model";

/*
 * Shared by the seven M2 experts and the composer. Server-only: import these
 * from app/api/** (through lib/agents/index.ts) or scripts, never from a
 * "use client" component.
 */

/** How sure an agent is. Low for vague places or thin knowledge. */
export const Confidence = z.enum(["high", "medium", "low"]);

/** The trip as plain lines, so every agent sees it the same way. */
export function describeTrip(trip: TripRequest): string {
  return [
    `- Starting city: ${trip.startCity}`,
    `- Destination: ${trip.destination}`,
    `- Month: ${trip.month}`,
    `- Days: ${trip.days}`,
    `- Travelers: ${trip.travelers}`,
    `- Total budget: ${trip.budget} ${trip.currency}`,
    `- Interests: ${trip.interests}`,
    `- Currency for all costs: ${trip.currency}`,
  ].join("\n");
}

/** Every agent writes its notes in English; the composer translates. */
export const AGENT_LANGUAGE_RULE =
  "Write all text in English: these are notes for another planner, not the traveler.";

/**
 * One structured Gemini call, checked against the schema.
 * Uses generateText with Output.object (generateObject is deprecated in this
 * AI SDK version). Throws if the reply doesn't match the schema.
 */
export async function askGemini<T>({
  schema,
  system,
  prompt,
  abortSignal,
}: {
  schema: z.ZodType<T>;
  system: string;
  prompt: string;
  abortSignal?: AbortSignal;
}): Promise<T> {
  const { output } = await generateText({
    model: google(GEMINI_MODEL),
    output: Output.object({ schema }),
    system,
    prompt,
    abortSignal,
  });
  return output as T;
}
