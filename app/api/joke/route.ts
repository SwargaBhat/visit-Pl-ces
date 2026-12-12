import { z } from "zod";
import jokesData from "@/data/jokes.json";

const jokes = z
  .array(z.object({ setup: z.string().min(1), punchline: z.string().min(1) }))
  .min(1)
  .parse(jokesData);

/**
 * POST /api/joke
 *
 * Returns one random joke from data/jokes.json. No model call and no API
 * key needed: the jokes are reference data. POST, so a fresh joke comes
 * back on every click and nothing is cached or prefetched.
 */
export async function POST() {
  const joke = jokes[Math.floor(Math.random() * jokes.length)];
  return Response.json(joke);
}
