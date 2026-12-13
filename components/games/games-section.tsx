"use client";

import { useT } from "@/components/i18n/language-provider";
import { useState, type ComponentType } from "react";
import type { MessageKey } from "@/lib/i18n/messages/en";
import { FourInARow } from "./four-in-a-row";
import { Hangman } from "./hangman";
import { KiteFlight } from "./kite-flight";
import { MemoryMatch } from "./memory-match";
import { RockPaperScissors } from "./rock-paper-scissors";
import { Snake } from "./snake";
import { TicTacToe } from "./tic-tac-toe";

type Game = {
  id: string;
  label: MessageKey;
  icon: string;
  Component: ComponentType;
};

const GAMES: Game[] = [
  {
    id: "tic-tac-toe",
    label: "games.ticTacToe",
    icon: "❌",
    Component: TicTacToe,
  },
  { id: "memory", label: "games.memory", icon: "🃏", Component: MemoryMatch },
  {
    id: "rps",
    label: "games.rps",
    icon: "✊",
    Component: RockPaperScissors,
  },
  { id: "hangman", label: "games.hangman", icon: "🔤", Component: Hangman },
  { id: "four", label: "games.four", icon: "🟡", Component: FourInARow },
  { id: "snake", label: "games.snake", icon: "🐍", Component: Snake },
  { id: "kite", label: "games.kite", icon: "🪁", Component: KiteFlight },
];

/**
 * The Games section: one tab per game, one game shown at a time.
 * Only the active game is mounted, so switching tabs pauses and resets it.
 */
export function GamesSection() {
  const { t } = useT();
  const [active, setActive] = useState(GAMES[0].id);
  const game = GAMES.find((g) => g.id === active) ?? GAMES[0];

  return (
    <section aria-labelledby="games-heading" className="mt-16">
      <h2
        id="games-heading"
        className="text-sm font-medium uppercase tracking-widest text-amber-300"
      >
        {t("games.heading")}
      </h2>

      <div
        role="tablist"
        aria-label={t("games.choose")}
        className="-mx-2 mt-4 flex gap-2 overflow-x-auto px-2 pb-2"
      >
        {GAMES.map((g) => {
          const selected = g.id === active;
          return (
            <button
              key={g.id}
              type="button"
              role="tab"
              id={`tab-${g.id}`}
              aria-selected={selected}
              aria-controls={`panel-${g.id}`}
              onClick={() => setActive(g.id)}
              className={`shrink-0 rounded-full border px-4 py-1.5 text-sm transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200 ${
                selected
                  ? "border-amber-300 bg-amber-300 font-semibold text-slate-950"
                  : "border-white/20 bg-white/10 text-white/85 hover:bg-white/20"
              }`}
            >
              {g.icon} {t(g.label)}
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id={`panel-${game.id}`}
        aria-labelledby={`tab-${game.id}`}
        className="mt-4 rounded-xl border border-white/15 bg-slate-950/40 p-4 backdrop-blur-sm sm:p-6"
      >
        <game.Component key={game.id} />
      </div>
    </section>
  );
}
