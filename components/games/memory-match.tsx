"use client";

import { useT } from "@/components/i18n/language-provider";
import { useEffect, useRef, useState } from "react";
import { secondaryButton, statusText } from "./styles";

const EMOJI = ["🍎", "🚗", "🏠", "⚽", "🌙", "🐶"];

type Card = { id: number; emoji: string; matched: boolean };

function shuffledDeck(): Card[] {
  const deck = [...EMOJI, ...EMOJI].map((emoji, id) => ({
    id,
    emoji,
    matched: false,
  }));
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

/**
 * Memory match: find the 6 pairs. Only mounted when its tab is opened,
 * so the shuffle always happens in the browser (no server mismatch).
 */
export function MemoryMatch() {
  const { t } = useT();
  const [cards, setCards] = useState(shuffledDeck);
  const [open, setOpen] = useState<number[]>([]); // indexes face up this turn
  const [moves, setMoves] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const won = cards.every((c) => c.matched);

  function flip(i: number) {
    if (open.length === 2 || open.includes(i) || cards[i].matched) return;
    const nowOpen = [...open, i];
    setOpen(nowOpen);
    if (nowOpen.length < 2) return;

    setMoves((m) => m + 1);
    const [a, b] = nowOpen;
    if (cards[a].emoji === cards[b].emoji) {
      setCards((cs) =>
        cs.map((c, k) => (k === a || k === b ? { ...c, matched: true } : c)),
      );
      setOpen([]);
    } else {
      timer.current = setTimeout(() => setOpen([]), 800);
    }
  }

  function restart() {
    if (timer.current) clearTimeout(timer.current);
    setCards(shuffledDeck());
    setOpen([]);
    setMoves(0);
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <p className={statusText} aria-live="polite">
        {won ? t("memory.won", { moves }) : t("memory.moves", { moves })}
      </p>
      <div className="grid grid-cols-4 gap-2">
        {cards.map((card, i) => {
          const faceUp = card.matched || open.includes(i);
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => flip(i)}
              aria-label={faceUp ? card.emoji : "Hidden card"}
              className={`flex size-16 items-center justify-center rounded-lg border text-3xl transition sm:size-20 ${
                card.matched
                  ? "border-emerald-300/60 bg-emerald-300/15"
                  : faceUp
                    ? "border-amber-300 bg-amber-300/15"
                    : "border-white/20 bg-white/10 hover:bg-white/20"
              }`}
            >
              {faceUp ? card.emoji : "❔"}
            </button>
          );
        })}
      </div>
      <button type="button" onClick={restart} className={secondaryButton}>
        {t("game.newGame")}
      </button>
    </div>
  );
}
