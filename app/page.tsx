import { GamesSection } from "@/components/games/games-section";
import { LanguagePicker } from "@/components/i18n/language-picker";
import { T } from "@/components/i18n/t";
import { JokeButton } from "@/components/joke-button";
import { QuoteButton } from "@/components/quote-button";
import { Rangoli } from "@/components/rangoli";
import { CurrencyCalculator } from "@/components/currency-calculator";
import { TripForm } from "@/components/trip-form";

type ChangelogEntry = {
  milestone: string;
  title: string;
  changes: string[];
};

// Newest first. Add an entry here each time you finish a milestone.
const changelog: ChangelogEntry[] = [
  {
    milestone: "M2",
    title: "Seven specialist experts",
    changes: [
      "Seven experts now plan in parallel: weather, transport, accommodation, food, sites, activities and budget",
      "Plans name where to stay, airport transfers and passes, dishes to try, sights at their best time of day, and rainy-day options",
      "Food advice respects vegetarian travelers; sights and stays include access notes for seniors",
      "If some experts fail, the plan still arrives with a tip saying which advice is more general",
      'Fixed: the trip chat now finishes cleanly, and a busy Gemini shows "wait a minute" instead of a vague error',
    ],
  },
  {
    milestone: "M2",
    title: "Multi-agent planner",
    changes: [
      "Four agents plan in parallel: season (weather, crowds, hazards), logistics (bases and travel times), budget (cost ranges and a verdict) and culture (sights, food, etiquette, events)",
      "A composer combines their reports into the day-by-day plan, in your language",
      "If one agent fails or is slow, the plan is still made from the other three",
      "npm run agent lets you try each agent on its own; npm test checks them with fakes",
    ],
  },
  {
    milestone: "Extra",
    title: "Currency calculator",
    changes: [
      "💱 Currency calculator for the 10 currencies, with a swap button",
      "Live daily rates from ExchangeRate-API, cached on our server for hours",
      '"Also show costs in" adds a second currency to every day of a plan',
    ],
  },
  {
    milestone: "Extra",
    title: "Quality and UX pass",
    changes: [
      "Planner first, then games; starting city is now empty so nobody plans from the wrong city",
      "Budgets like 1,500 or 1,50,000 work; the cursor jumps to the first mistake",
      "Loading cards while planning, then the page scrolls to your plan",
      "Copy plan, Clear plan, and your last plan stays after a refresh",
      "Chat suggestions, travel icons that match the mode, clearer error messages",
      "npm test: 51 automated checks, including every translation",
    ],
  },
  {
    milestone: "Extra",
    title: "Trip chat",
    changes: [
      '"Ask about your trip" chat next to the itinerary (below it on phones)',
      "Answers stream in word by word, know your plan, and follow the language menu",
      "Stop button, and a fresh chat for every new plan",
    ],
  },
  {
    milestone: "Extra",
    title: "Trips anywhere in the world",
    changes: [
      "Now called World Trip Planner: type any destination, such as Japan, Lisbon or the Swiss Alps",
      "10 currencies: USD, INR, EUR, GBP, JPY, AUD, CAD, SGD, AED and CNY",
      "Memory match uses everyday pictures; Hangman is for two players, and player 1 types the secret word",
    ],
  },
  {
    milestone: "Extra",
    title: "27 languages",
    changes: [
      "Language menu in the top-right corner, English by default, remembered between visits",
      "Page, trip form, day cards and all 7 games translated; Gemini writes plans and quote notes in the chosen language",
      "Jokes, quotes and this changelog stay in English",
    ],
  },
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
      '"Show me a quote" button to check the Gemini connection',
      '"Tell me a joke" button with 122 jokes from data/jokes.json',
    ],
  },
];

export default function Home() {
  return (
    <main className="bg-palace-night relative flex flex-1 items-center justify-center overflow-clip px-6 py-24 text-white">
      {/* Decorative rangoli art, behind everything */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <Rangoli className="absolute bottom-0 left-1/2 w-[150vmin] max-w-none -translate-x-1/2 translate-y-1/2 opacity-20 sm:w-[100vmin]" />
        <Rangoli className="absolute -left-20 -top-20 w-52 opacity-15 sm:-left-28 sm:-top-28 sm:w-80" />
        <Rangoli className="absolute -right-20 -top-20 w-52 opacity-15 sm:-right-28 sm:-top-28 sm:w-80" />
      </div>

      {/* Language menu, top-right corner */}
      <div className="absolute right-4 top-4 z-10">
        <LanguagePicker />
      </div>

      <div className="relative w-full max-w-xl text-center">
        <p className="text-sm font-medium uppercase tracking-widest text-amber-300">
          <T k="page.workshop" />
        </p>
        <h1 className="mt-4 text-4xl font-semibold tracking-tight sm:text-5xl">
          <T k="page.title" />
        </h1>
        <p className="mt-4 text-lg text-white/75">
          <T k="page.tagline" />
        </p>
        <p className="mt-10 inline-block rounded-full border border-white/25 bg-white/10 px-5 py-2 text-sm backdrop-blur-sm">
          <T k="page.badge" />
        </p>

        <TripForm />

        <CurrencyCalculator />

        {/* Something fun once the plan is done */}
        <GamesSection />

        {/* Quote on the left, joke on the right (stacked on narrow screens) */}
        <div className="mt-8 grid items-start gap-6 sm:grid-cols-2">
          <QuoteButton />
          <JokeButton />
        </div>

        <section aria-labelledby="changelog" className="mt-16 text-left">
          <h2
            id="changelog"
            className="text-sm font-medium uppercase tracking-widest text-white/60"
          >
            <T k="page.changelog" />{" "}
            <span className="normal-case tracking-normal">
              <T k="page.inEnglish" />
            </span>
          </h2>
          <ol className="mt-4 space-y-4">
            {changelog.map((entry) => (
              <li
                key={`${entry.milestone}-${entry.title}`}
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
