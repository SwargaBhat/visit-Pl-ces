"use client";

import { useState } from "react";
import { primaryButton, secondaryButton, statusText } from "./styles";

const CHOICES = [
  { id: "rock", icon: "✊", label: "Rock", beats: "scissors" },
  { id: "paper", icon: "✋", label: "Paper", beats: "rock" },
  { id: "scissors", icon: "✌️", label: "Scissors", beats: "paper" },
] as const;

type Choice = (typeof CHOICES)[number];
type Round = { you: Choice; computer: Choice; result: "win" | "lose" | "draw" };

const NO_SCORE = { win: 0, lose: 0, draw: 0 };

function randomChoice(): Choice {
  return CHOICES[Math.floor(Math.random() * CHOICES.length)];
}

/** Rock, paper, scissors against a random computer, with a running score. */
export function RockPaperScissors() {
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
    ? "Pick one to play."
    : `You: ${round.you.icon} · Computer: ${round.computer.icon} · ${
        round.result === "win"
          ? "🎉 You win!"
          : round.result === "lose"
            ? "🤖 Computer wins."
            : "🤝 Draw."
      }`;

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
            {c.icon} {c.label}
          </button>
        ))}
      </div>
      <p className="text-sm text-white/70">
        Wins {score.win} · Losses {score.lose} · Draws {score.draw}
      </p>
      <button
        type="button"
        onClick={() => {
          setScore(NO_SCORE);
          setRound(null);
        }}
        className={secondaryButton}
      >
        Reset score
      </button>
    </div>
  );
}
