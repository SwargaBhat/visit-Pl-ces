import { google } from "@ai-sdk/google";
import { generateObject } from "ai";
import { z } from "zod";
import quotesData from "@/data/quotes.json";
import { LanguageCodeSchema, englishNameOf } from "@/lib/i18n/languages";
import {
  MISSING_KEY_MESSAGE,
  describeGeminiError,
  hasGeminiKey,
} from "@/lib/gemini-errors";
import { GEMINI_MODEL } from "@/lib/model";

// The quotes come from our own reference file, so the wording and author
// are always right. Gemini only writes the short note that goes with them.
const quotes = z
  .array(z.object({ quote: z.string().min(1), author: z.string().min(1) }))
  .min(1)
  .parse(quotesData);

const noteSchema = z.object({
  note: z
    .string()
    .min(1)
    .describe("One short sentence linking the quote to travelling in India"),
});

// Optional body: { language }. Anything invalid falls back to English.
const QuoteRequest = z.object({ language: LanguageCodeSchema.default("en") });

/**
 * POST /api/quote
 *
 * Picks a random famous quote from data/quotes.json and asks Gemini for a
 * one-line travel note about it: a calm way to check the connection from
 * the landing page. POST, so it only runs when someone clicks the button
 * (never on prefetch or at build time).
 */
export async function POST(request: Request) {
  if (!hasGeminiKey()) {
    return Response.json({ error: MISSING_KEY_MESSAGE }, { status: 503 });
  }

  const body: unknown = await request.json().catch(() => ({}));
  const parsed = QuoteRequest.safeParse(body);
  const language = englishNameOf(parsed.success ? parsed.data.language : "en");

  const { quote, author } = quotes[Math.floor(Math.random() * quotes.length)];

  try {
    const { object } = await generateObject({
      model: google(GEMINI_MODEL),
      schema: noteSchema,
      system:
        "You are a warm, thoughtful travel companion for trips across India. Given a famous quote, write one short sentence (at most 25 words) on how it could inspire a traveller in India. Don't repeat the quote. Don't state facts like travel times, prices or seasons. Write the sentence in the language you are asked for.",
      prompt: `Quote: "${quote}" (${author})\nWrite the note in ${language}.`,
      maxOutputTokens: 120,
    });
    return Response.json({
      quote,
      author,
      note: object.note,
      model: GEMINI_MODEL,
    });
  } catch (error) {
    return Response.json(
      { error: describeGeminiError(error) },
      { status: 502 },
    );
  }
}
