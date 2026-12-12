import { GamesSection } from "@/components/games/games-section";
import { JokeButton } from "@/components/joke-button";
import { QuoteButton } from "@/components/quote-button";
import { Rangoli } from "@/components/rangoli";
import { TripForm } from "@/components/trip-form";

type ChangelogEntry = {
  milestone: string;
  title: string;
  changes: string[];
};

// Newest first. Add an entry here each time you finish a milestone.
const changelog: ChangelogEntry[] = [
  {
    milestone: "Extra",
    title: "Mini games",
    changes: [
      "Games section at the top: Tic-tac-toe, Memory match, Rock paper scissors, Hangman, Four in a row, Snake and Kite Flight",
      "Everything runs in the browser: no AI calls, no new dependencies",
    ],
  },
  {
    milestone: "M1",
    title: "Trip planner MVP",
    changes: [
      "Trip form: starting city (Mangalore by default), region, month, days, travelers, budget in USD or INR, interests",
      "Gemini builds a day-by-day plan with structured output, checked by a Zod Itinerary schema",
      "One card per day with travel and estimated cost ranges, plus tips",
    ],
  },
  {
    milestone: "M0",
    title: "Placeholder app live",
    changes: [
      "Next.js, TypeScript and Tailwind starter, deployed on Vercel",
      "Gemini API key kept on the server, checked by /api/health",
      "Model ID set in one place: lib/model.ts",
      "Shared project rules for AI coding assistants",
      "Night-sky landing page with rangoli-inspired art",
      "\"Show me a quote\" button to check the Gemini connection",
      "\"Tell me a joke\" button with 122 jokes from data/jokes.json",
    ],
  },
];

export default function Home() {
  return (
    <main className="bg-palace-night relative flex flex-1 items-center justify-center overflow-hidden px-6 py-24 text-white">
      {/* Decorative rangoli art, behind everything */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <Rangoli className="absolute bottom-0 left-1/2 w-[150vmin] max-w-none -translate-x-1/2 translate-y-1/2 opacity-20 sm:w-[100vmin]" />
        <Rangoli className="absolute -left-20 -top-20 w-52 opacity-15 sm:-left-28 sm:-top-28 sm:w-80" />
        <Rangoli className="absolute -right-20 -top-20 w-52 opacity-15 sm:-right-28 sm:-top-28 sm:w-80" />
      </div>

      <div className="relative w-full max-w-xl text-center">
        <GamesSection />

        <p className="text-sm font-medium uppercase tracking-widest text-amber-300">
          AI Developers Workshop
        </p>
        <h1 className="mt-4 text-4xl font-semibold tracking-tight sm:text-5xl">
          India Trip Planner
        </h1>
        <p className="mt-4 text-lg text-white/75">
          A multi-agent assistant that plans realistic trips across India.
        </p>
        <p className="mt-10 inline-block rounded-full border border-white/25 bg-white/10 px-5 py-2 text-sm backdrop-blur-sm">
          ✨ Now planning trips: try the form below
        </p>

        {/* Quote on the left, joke on the right (stacked on narrow screens) */}
        <div className="mt-8 grid items-start gap-6 sm:grid-cols-2">
          <QuoteButton />
          <JokeButton />
        </div>

        <TripForm />

        <section aria-labelledby="changelog" className="mt-16 text-left">
          <h2
            id="changelog"
            className="text-sm font-medium uppercase tracking-widest text-white/60"
          >
            Changelog
          </h2>
          <ol className="mt-4 space-y-4">
            {changelog.map((entry) => (
              <li
                key={entry.milestone}
                className="rounded-xl border border-white/15 bg-slate-950/40 p-5 backdrop-blur-sm"
              >
                <p className="flex items-baseline gap-3">
                  <span className="rounded-md bg-amber-300/15 px-2 py-0.5 font-mono text-xs font-semibold text-amber-200">
                    {entry.milestone}
                  </span>
                  <span className="font-medium">{entry.title}</span>
                </p>
                <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-white/80">
                  {entry.changes.map((change) => (
                    <li key={change}>{change}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </main>
  );
}
