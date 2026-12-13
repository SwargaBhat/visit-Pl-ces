"use client";

import { useT } from "@/components/i18n/language-provider";
import { useState } from "react";
import { secondaryButton, statusText } from "./styles";

type Cell = "X" | "O" | null;

const LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

function winnerOf(board: Cell[]): { player: "X" | "O"; line: number[] } | null {
  for (const line of LINES) {
    const [a, b, c] = line;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { player: board[a], line };
    }
  }
  return null;
}

function randomOf<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

/** Win if possible, else block, else centre, else a corner, else anything. */
function computerMove(board: Cell[]): number {
  const free = board.flatMap((c, i) => (c ? [] : [i]));
  for (const player of ["O", "X"] as const) {
    for (const i of free) {
      const next = [...board];
      next[i] = player;
      if (winnerOf(next)) return i;
    }
  }
  if (free.includes(4)) return 4;
  const corners = [0, 2, 6, 8].filter((i) => free.includes(i));
  return randomOf(corners.length ? corners : free);
}

const EMPTY: Cell[] = Array(9).fill(null);

/** Tic-tac-toe: you are X, the computer is O and replies straight away. */
export function TicTacToe() {
  const { t } = useT();
  const [board, setBoard] = useState<Cell[]>(EMPTY);

  const win = winnerOf(board);
  const full = board.every(Boolean);
  const over = Boolean(win) || full;

  function play(i: number) {
    if (board[i] || over) return;
    const next = [...board];
    next[i] = "X";
    if (!winnerOf(next) && next.some((c) => !c)) {
      next[computerMove(next)] = "O";
    }
    setBoard(next);
  }

  const message = win
    ? win.player === "X"
      ? t("game.youWin")
      : t("game.cpuWins")
    : full
      ? t("game.draw")
      : t("ttt.turn");

  return (
    <div className="flex flex-col items-center gap-4">
      <p className={statusText} aria-live="polite">
        {message}
      </p>
      <div className="grid grid-cols-3 gap-2" role="grid" aria-label="Board">
        {board.map((cell, i) => (
          <button
            key={i}
            type="button"
            onClick={() => play(i)}
            disabled={Boolean(cell) || over}
            aria-label={`Square ${i + 1}: ${cell ?? "empty"}`}
            className={`flex size-20 items-center justify-center rounded-lg border text-4xl font-bold transition sm:size-24 ${
              win?.line.includes(i)
                ? "border-amber-300 bg-amber-300/20"
                : "border-white/20 bg-white/5 enabled:hover:bg-white/15"
            } ${cell === "X" ? "text-amber-300" : "text-sky-300"}`}
          >
            {cell}
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={() => setBoard(EMPTY)}
        className={secondaryButton}
      >
        {t("game.newGame")}
      </button>
    </div>
  );
}
