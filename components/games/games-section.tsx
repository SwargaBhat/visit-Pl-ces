"use client";

import { useState, type ComponentType } from "react";
import { FourInARow } from "./four-in-a-row";
import { Hangman } from "./hangman";
import { KiteFlight } from "./kite-flight";
import { MemoryMatch } from "./memory-match";
import { RockPaperScissors } from "./rock-paper-scissors";
import { Snake } from "./snake";
import { TicTacToe } from "./tic-tac-toe";

type Game = {
  id: string;
  label: string;
  icon: string;
  Component: ComponentType;
};

const GAMES: Game[] = [
  { id: "tic-tac-toe", label: "Tic-tac-toe", icon: "❌", Component: TicTacToe },
  { id: "memory", label: "Memory match", icon: "🃏", Component: MemoryMatch },
  {
    id: "rps",
    label: "Rock, paper, scissors",
    icon: "✊",
    Component: RockPaperScissors,
  },
  { id: "hangman", label: "Hangman", icon: "🔤", Component: Hangman },
  { id: "four", label: "Four in a row", icon: "🟡", Component: FourInARow },
  { id: "snake", label: "Snake", icon: "🐍", Component: Snake },
  { id: "kite", label: "Kite Flight", icon: "🪁", Component: KiteFlight },
];

/**
 * The Games section: one tab per game, one game shown at a time.
 * Only the active game is mounted, so switching tabs pauses and resets it.
 */
export function GamesSection() {
  const [active, setActive] = useState(GAMES[0].id);
  const game = GAMES.find((g) => g.id === active) ?? GAMES[0];

  return (
    <section aria-labelledby="games-heading" className="mb-14">
      <h2
        id="games-heading"
        className="text-sm font-medium uppercase tracking-widest text-amber-300"
      >
        🎮 Games
      </h2>

      <div
        role="tablist"
        aria-label="Choose a game"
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
              {g.icon} {g.label}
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
