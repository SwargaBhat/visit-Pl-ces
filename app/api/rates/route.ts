import { cacheLife } from "next/cache";
import { connection } from "next/server";
import { RatesResponse, toRates } from "@/lib/currency";

// ExchangeRate-API's free, keyless endpoint. It updates once a day and asks
// callers not to fetch more than about once an hour, so we cache for hours.
const RATES_URL = "https://open.er-api.com/v6/latest/USD";
const TIMEOUT_MS = 10_000;

/** Today's rates for our currencies. Cached on the server for hours. */
async function getRates() {
  "use cache";
  cacheLife("hours");

  const res = await fetch(RATES_URL, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`Rates service answered HTTP ${res.status}`);
  // Check the reply before trusting it; a failure is thrown, not cached.
  return toRates(RatesResponse.parse(await res.json()));
}

/**
 * GET /api/rates
 *
 * Exchange rates for the currency calculator and the plan's second currency.
 * No key and no traveler data: the server just asks for today's USD rates.
 */
export async function GET() {
  // Run only when someone visits, never during `npm run build`.
  await connection();

  try {
    return Response.json(await getRates());
  } catch (error) {
    console.error(
      "Rates fetch failed:",
      error instanceof Error ? error.name : "unknown",
    );
    return Response.json(
      { error: "Exchange rates aren't available right now." },
      { status: 503 },
    );
  }
}
