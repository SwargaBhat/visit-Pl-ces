import { google } from "@ai-sdk/google";
import { generateObject } from "ai";
import { z } from "zod";
import {
  MISSING_KEY_MESSAGE,
  describeGeminiError,
  hasGeminiKey,
} from "@/lib/gemini-errors";
import { GEMINI_MODEL } from "@/lib/model";

const quoteSchema = z.object({
  quote: z.string().min(1).describe("The quote itself, without quotation marks"),
  author: z.string().min(1).describe("The person who said or wrote it"),
});

/**
 * POST /api/quote
 *
 * Asks Gemini for one famous quote: a calm way to check the connection
 * from the landing page. POST, so it only runs when someone clicks the
 * button (never on prefetch or at build time).
 */
export async function POST() {
  if (!hasGeminiKey()) {
    return Response.json({ error: MISSING_KEY_MESSAGE }, { status: 503 });
  }

  try {
    const { object } = await generateObject({
      model: google(GEMINI_MODEL),
      schema: quoteSchema,
      system:
        "You share famous quotes. Pick one well-known, real quote whose wording and attribution you are confident about. Prefer quotes about travel, curiosity or discovery. Pick a different quote each time.",
      prompt: "Give me a famous quote.",
      maxOutputTokens: 200,
    });
    return Response.json({ ...object, model: GEMINI_MODEL });
  } catch (error) {
    return Response.json(
      { error: describeGeminiError(error) },
      { status: 502 },
    );
  }
}
