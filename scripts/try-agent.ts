// Dev tool: run one M2 expert on a sample trip and print what it returns.
//   npm run agent -- <agent> [sample]
//   e.g. npm run agent -- weather rajasthan-july
// Reads the key from .env.local (Node's --env-file); never prints it.
import { SAMPLE_TRIPS, type SampleName } from "@/tests/agents/samples";

type Runner = (
  trip: (typeof SAMPLE_TRIPS)[SampleName],
  options: { abortSignal?: AbortSignal },
) => Promise<unknown>;

// Each agent is registered here as it is built.
const AGENTS: Record<string, () => Promise<Runner>> = {
  weather: async () => (await import("@/lib/agents/weather")).runWeatherAgent,
  transport: async () =>
    (await import("@/lib/agents/transport")).runTransportAgent,
  accommodation: async () =>
    (await import("@/lib/agents/accommodation")).runAccommodationAgent,
  food: async () => (await import("@/lib/agents/food")).runFoodAgent,
  sites: async () => (await import("@/lib/agents/sites")).runSitesAgent,
  activities: async () =>
    (await import("@/lib/agents/activities")).runActivitiesAgent,
  budget: async () => (await import("@/lib/agents/budget")).runBudgetAgent,
  // The whole pipeline: seven experts in parallel, then the composer.
  composer: async () => async (trip, options) =>
    (await import("@/lib/agents")).planTrip(trip, options),
};

const [name, sample = "japan"] = process.argv.slice(2);

if (!name || !(name in AGENTS)) {
  console.error(
    `Unknown agent "${name ?? ""}". Try one of: ${Object.keys(AGENTS).join(", ") || "(none yet)"}`,
  );
  process.exit(1);
}
if (!(sample in SAMPLE_TRIPS)) {
  console.error(
    `Unknown sample "${sample}". Try one of: ${Object.keys(SAMPLE_TRIPS).join(", ")}`,
  );
  process.exit(1);
}
if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
  console.error(
    "GOOGLE_GENERATIVE_AI_API_KEY is not set. Add it to .env.local.",
  );
  process.exit(1);
}

const run = await AGENTS[name]();
const started = Date.now();
try {
  const result = await run(SAMPLE_TRIPS[sample as SampleName], {
    abortSignal: AbortSignal.timeout(55_000),
  });
  console.log(JSON.stringify(result, null, 2));
  console.error(
    `\n${name} on "${sample}" took ${((Date.now() - started) / 1000).toFixed(1)} s`,
  );
} catch (error) {
  // Only the error's name and message: never request details or the key.
  console.error(
    `${name} failed:`,
    error instanceof Error ? `${error.name}: ${error.message}` : error,
  );
  process.exit(1);
}
