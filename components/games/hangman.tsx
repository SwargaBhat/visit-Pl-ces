"use client";

import { useT } from "@/components/i18n/language-provider";
import { useState, type KeyboardEvent } from "react";
import { secondaryButton, statusText } from "./styles";

const CITIES = [
  "JAIPUR",
  "MYSURU",
  "VARANASI",
  "UDAIPUR",
  "KOCHI",
  "AMRITSAR",
  "HAMPI",
  "SHIMLA",
  "MUNNAR",
  "PUDUCHERRY",
  "DARJEELING",
  "RISHIKESH",
  "JODHPUR",
  "MANGALURU",
  "AGRA",
  "MADURAI",
  "GANGTOK",
  "HYDERABAD",
  "KOLKATA",
  "OOTY",
];

const MAX_WRONG = 6;
const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

function randomCity() {
  return CITIES[Math.floor(Math.random() * CITIES.length)];
}

/** The figure, one piece per wrong guess. */
function Figure({ wrong }: { wrong: number }) {
  const stroke = "stroke-white/80";
  return (
    <svg
      viewBox="0 0 120 130"
      className="h-32 w-28"
      fill="none"
      strokeWidth={4}
      strokeLinecap="round"
      aria-hidden="true"
    >
      {/* Gallows */}
      <path d="M10 125 H70 M30 125 V8 H80 V22" className="stroke-white/40" />
      {wrong > 0 && <circle cx="80" cy="34" r="12" className={stroke} />}
      {wrong > 1 && <path d="M80 46 V82" className={stroke} />}
      {wrong > 2 && <path d="M80 56 L64 70" className={stroke} />}
      {wrong > 3 && <path d="M80 56 L96 70" className={stroke} />}
      {wrong > 4 && <path d="M80 82 L66 104" className={stroke} />}
      {wrong > 5 && <path d="M80 82 L94 104" className={stroke} />}
    </svg>
  );
}

/** Hangman with Indian city names. Tap the letters or type them. */
export function Hangman() {
  const { t } = useT();
  const [word, setWord] = useState(randomCity);
  const [guessed, setGuessed] = useState<string[]>([]);

  const wrong = guessed.filter((l) => !word.includes(l)).length;
  const won = word.split("").every((l) => guessed.includes(l));
  const lost = wrong >= MAX_WRONG;
  const over = won || lost;

  function guess(letter: string) {
    if (over || guessed.includes(letter)) return;
    setGuessed((g) => [...g, letter]);
  }

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const letter = e.key.toUpperCase();
    if (/^[A-Z]$/.test(letter)) guess(letter);
  }

  function restart() {
    setWord(randomCity());
    setGuessed([]);
  }

  const message = won
    ? t("hangman.won")
    : lost
      ? t("hangman.lost", { word })
      : t("hangman.prompt", { left: MAX_WRONG - wrong });

  return (
    <div
      tabIndex={0}
      onKeyDown={onKeyDown}
      aria-label="Hangman. Type letters to guess."
      className="flex flex-col items-center gap-4 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-amber-200/60"
    >
      <p className={statusText} aria-live="polite">
        {message}
      </p>
      <Figure wrong={wrong} />
      <p
        className="font-mono text-2xl tracking-[0.35em] text-amber-200 sm:text-3xl"
        aria-label={`Word: ${word
          .split("")
          .map((l) => (guessed.includes(l) || lost ? l : "blank"))
          .join(", ")}`}
      >
        {word
          .split("")
          .map((l) => (guessed.includes(l) || lost ? l : "_"))
          .join("")}
      </p>
      <div className="flex max-w-md flex-wrap justify-center gap-1.5">
        {LETTERS.map((l) => {
          const used = guessed.includes(l);
          return (
            <button
              key={l}
              type="button"
              onClick={() => guess(l)}
              disabled={used || over}
              className={`size-9 rounded-md border text-sm font-semibold transition ${
                used
                  ? word.includes(l)
                    ? "border-emerald-300/50 bg-emerald-300/20 text-emerald-200"
                    : "border-rose-300/40 bg-rose-300/10 text-rose-200/60"
                  : "border-white/20 bg-white/10 text-white enabled:hover:bg-white/20"
              } disabled:cursor-default`}
            >
              {l}
            </button>
          );
        })}
      </div>
      <button type="button" onClick={restart} className={secondaryButton}>
        {t("hangman.newWord")}
      </button>
    </div>
  );
}
