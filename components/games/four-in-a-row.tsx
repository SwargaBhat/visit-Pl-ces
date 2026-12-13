"use client";

import { useT } from "@/components/i18n/language-provider";
import { useState } from "react";
import { secondaryButton, statusText } from "./styles";

const ROWS = 6;
const COLS = 7;
type Disc = "you" | "cpu" | null;
type Board = Disc[]; // index = row * COLS + col, row 0 is the top

const EMPTY: Board = Array(ROWS * COLS).fill(null);
const CENTRE_FIRST = [3, 2, 4, 1, 5, 0, 6];
const DIRECTIONS = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
];

/** Drops a disc into a column. Returns the new board, or null if it's full. */
function drop(board: Board, col: number, who: "you" | "cpu"): Board | null {
  for (let row = ROWS - 1; row >= 0; row--) {
    const i = row * COLS + col;
    if (!board[i]) {
      const next = [...board];
      next[i] = who;
      return next;
    }
  }
  return null;
}

/** The four winning cells, or null. */
function winningLine(board: Board): number[] | null {
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const who = board[row * COLS + col];
      if (!who) continue;
      for (const [dr, dc] of DIRECTIONS) {
        const line = [0, 1, 2, 3].map((k) => [row + dr * k, col + dc * k]);
        if (
          line.every(
            ([r, c]) =>
              r >= 0 &&
              r < ROWS &&
              c >= 0 &&
              c < COLS &&
              board[r * COLS + c] === who,
          )
        ) {
          return line.map(([r, c]) => r * COLS + c);
        }
      }
    }
  }
  return null;
}

/**
 * Win if possible, else block, else avoid handing you a win, preferring the
 * middle columns with a little randomness.
 */
function computerColumn(board: Board): number {
  const open = CENTRE_FIRST.filter((c) => drop(board, c, "cpu"));
  for (const who of ["cpu", "you"] as const) {
    for (const c of open) {
      if (winningLine(drop(board, c, who)!)) return c;
    }
  }
  const safe = open.filter((c) => {
    const after = drop(board, c, "cpu")!;
    return !CENTRE_FIRST.some((y) => {
      const next = drop(after, y, "you");
      return next && winningLine(next);
    });
  });
  const pool = (safe.length ? safe : open).slice(0, 2);
  return pool[Math.floor(Math.random() * pool.length)];
}

/** Four in a row: you are amber, the computer is blue. */
export function FourInARow() {
  const { t } = useT();
  const [board, setBoard] = useState<Board>(EMPTY);

  const line = winningLine(board);
  const winner = line ? board[line[0]] : null;
  const full = board.every(Boolean);
  const over = Boolean(winner) || full;

  function play(col: number) {
    if (over) return;
    const afterYou = drop(board, col, "you");
    if (!afterYou) return;
    if (winningLine(afterYou) || afterYou.every(Boolean)) {
      setBoard(afterYou);
      return;
    }
    setBoard(drop(afterYou, computerColumn(afterYou), "cpu")!);
  }

  const message =
    winner === "you"
      ? t("game.youWin")
      : winner === "cpu"
        ? t("game.cpuWins")
        : full
          ? t("game.draw")
          : t("four.turn");

  return (
    <div className="flex flex-col items-center gap-4">
      <p className={statusText} aria-live="polite">
        {message}
      </p>
      <div className="flex gap-1 rounded-xl bg-sky-950/70 p-2 sm:gap-1.5">
        {Array.from({ length: COLS }, (_, col) => (
          <button
            key={col}
            type="button"
            onClick={() => play(col)}
            disabled={over || !drop(board, col, "you")}
            aria-label={`Drop in column ${col + 1}`}
            className="flex flex-col gap-1 rounded-lg p-0.5 transition enabled:hover:bg-white/10 sm:gap-1.5"
          >
            {Array.from({ length: ROWS }, (_, row) => {
              const i = row * COLS + col;
              const disc = board[i];
              return (
                <span
                  key={row}
                  className={`block size-8 rounded-full sm:size-10 ${
                    disc === "you"
                      ? "bg-amber-300"
                      : disc === "cpu"
                        ? "bg-sky-400"
                        : "bg-slate-900/80"
                  } ${line?.includes(i) ? "ring-4 ring-white" : ""}`}
                />
              );
            })}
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
