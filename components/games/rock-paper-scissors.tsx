"use client";

import { useT } from "@/components/i18n/language-provider";
import { useState } from "react";
import { primaryButton, secondaryButton, statusText } from "./styles";

const CHOICES = [
  { id: "rock", icon: "✊", label: "rps.rock", beats: "scissors" },
  { id: "paper", icon: "✋", label: "rps.paper", beats: "rock" },
  { id: "scissors", icon: "✌️", label: "rps.scissors", beats: "paper" },
] as const;

type Choice = (typeof CHOICES)[number];
type Round = { you: Choice; computer: Choice; result: "win" | "lose" | "draw" };

const NO_SCORE = { win: 0, lose: 0, draw: 0 };

function randomChoice(): Choice {
  return CHOICES[Math.floor(Math.random() * CHOICES.length)];
}

/** Rock, paper, scissors against a random computer, with a running score. */
export function RockPaperScissors() {
  const { t } = useT();
  const [round, setRound] = useState<Round | null>(null);
  const [score, setScore] = useState(NO_SCORE);

  function play(you: Choice) {
    const computer = randomChoice();
    const result =
      you.id === computer.id
        ? "draw"
        : you.beats === computer.id
          ? "win"
          : "lose";
    setRound({ you, computer, result });
    setScore((s) => ({ ...s, [result]: s[result] + 1 }));
  }

  const message = !round
    ? t("rps.pick")
    : t("rps.result", {
        you: round.you.icon,
        cpu: round.computer.icon,
        result: t(
          round.result === "win"
            ? "game.youWin"
            : round.result === "lose"
              ? "game.cpuWins"
              : "game.draw",
        ),
      });

  return (
    <div className="flex flex-col items-center gap-4">
      <p className={statusText} aria-live="polite">
        {message}
      </p>
      <div className="flex gap-3">
        {CHOICES.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => play(c)}
            className={`${primaryButton} text-base`}
          >
            {c.icon} {t(c.label)}
          </button>
        ))}
      </div>
      <p className="text-sm text-white/70">
        {t("rps.score", {
          wins: score.win,
          losses: score.lose,
          draws: score.draw,
        })}
      </p>
      <button
        type="button"
        onClick={() => {
          setScore(NO_SCORE);
          setRound(null);
        }}
        className={secondaryButton}
      >
        {t("rps.reset")}
      </button>
    </div>
  );
}
