import { z } from "zod";
import { LanguageCodeSchema } from "@/lib/i18n/languages";
import { Itinerary, TripRequest } from "@/lib/itinerary";

/** The most messages (questions and answers) sent with each question. */
export const MAX_MESSAGES = 20;

/** The longest question a traveler can type. */
export const MAX_QUESTION = 500;

/** The largest request body the chat route reads, in characters. */
export const MAX_BODY = 100_000;

/** One line of the conversation. Answers can be longer than questions. */
export const ChatMessage = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1).max(4000),
});
export type ChatMessage = z.infer<typeof ChatMessage>;

/**
 * What the chat box sends with every question. The server keeps nothing,
 * so the trip, the plan on screen and the conversation so far come along.
 */
export const ChatRequest = z.object({
  trip: TripRequest, // the form values the plan was made from
  itinerary: Itinerary, // the plan on screen, re-checked rather than trusted
  messages: z
    .array(ChatMessage)
    .min(1)
    .max(MAX_MESSAGES)
    .refine(
      (messages) => {
        const last = messages[messages.length - 1];
        return last.role === "user" && last.content.length <= MAX_QUESTION;
      },
      {
        message: `The last message must be a question of at most ${MAX_QUESTION} characters.`,
      },
    ),
  language: LanguageCodeSchema.default("en"), // the picker's language now
});
export type ChatRequest = z.infer<typeof ChatRequest>;
