"use client";

import { useT } from "@/components/i18n/language-provider";
import { useState, type FormEvent, type KeyboardEvent } from "react";
import { primaryButton, secondaryButton, statusText } from "./styles";

const MAX_WRONG = 6;
const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

/**
 * Player 1's word, cleaned up: upper case, single spaces.
 * Returns null unless it is 2–20 letters A–Z (spaces allowed between words).
 */
function cleanWord(raw: string): string | null {
  const word = raw.trim().replace(/\s+/g, " ").toUpperCase();
  const letters = word.replace(/ /g, "").length;
  if (!/^[A-Z ]+$/.test(word) || letters < 2 || letters > 20) return null;
  return word;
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

/** Player 1 types a secret word without player 2 seeing it. */
function Setup({ onStart }: { onStart: (word: string) => void }) {
  const { t } = useT();
  const [draft, setDraft] = useState("");
  const [invalid, setInvalid] = useState(false);

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const word = cleanWord(draft);
    if (!word) {
      setInvalid(true);
      return;
    }
    onStart(word);
  }

  return (
    <form
      onSubmit={submit}
      noValidate
      className="flex w-full max-w-xs flex-col items-center gap-3"
    >
      <p className={statusText}>{t("hangman.setup")}</p>
      <label htmlFor="hangman-secret" className="sr-only">
        {t("hangman.secretLabel")}
      </label>
      <input
        id="hangman-secret"
        type="password"
        autoComplete="off"
        spellCheck={false}
        maxLength={40}
        value={draft}
        onChange={(e) => {
          setDraft(e.target.value);
          setInvalid(false);
        }}
        placeholder={t("hangman.secretLabel")}
        aria-invalid={invalid}
        aria-describedby="hangman-secret-hint"
        className="w-full rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-center text-white placeholder:text-white/40 focus:border-amber-200 focus:outline-none"
      />
      <p
        id="hangman-secret-hint"
        aria-live="polite"
        className={`text-xs ${invalid ? "text-rose-200" : "text-white/60"}`}
      >
        {invalid ? t("hangman.invalid") : t("hangman.hideHint")}
      </p>
      <button type="submit" className={primaryButton}>
        {t("hangman.start")}
      </button>
    </form>
  );
}

/** Two-player Hangman: player 1 sets the word, player 2 taps or types letters. */
export function Hangman() {
  const { t } = useT();
  const [word, setWord] = useState<string | null>(null);
  const [guessed, setGuessed] = useState<string[]>([]);

  if (word === null) {
    return (
      <div className="flex flex-col items-center gap-4">
        <Figure wrong={0} />
        <Setup
          onStart={(w) => {
            setWord(w);
            setGuessed([]);
          }}
        />
      </div>
    );
  }

  const secret = word;
  const wrong = guessed.filter((l) => !secret.includes(l)).length;
  const won = secret
    .replace(/ /g, "")
    .split("")
    .every((l) => guessed.includes(l));
  const lost = wrong >= MAX_WRONG;
  const over = won || lost;
  const shown = (l: string) => l === " " || guessed.includes(l) || lost;

  function guess(letter: string) {
    if (over || guessed.includes(letter)) return;
    setGuessed((g) => [...g, letter]);
  }

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const letter = e.key.toUpperCase();
    if (/^[A-Z]$/.test(letter)) guess(letter);
  }

  const message = won
    ? t("hangman.won")
    : lost
      ? t("hangman.lost", { word: secret })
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
        className="font-mono text-2xl tracking-[0.35em] whitespace-pre-wrap text-amber-200 sm:text-3xl"
        aria-label={`Word: ${secret
          .split("")
          .map((l) => (l === " " ? "space" : shown(l) ? l : "blank"))
          .join(", ")}`}
      >
        {secret
          .split("")
          .map((l) => (shown(l) ? l : "_"))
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
                  ? secret.includes(l)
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
      <button
        type="button"
        onClick={() => setWord(null)}
        className={secondaryButton}
      >
        {t("hangman.newWord")}
      </button>
    </div>
  );
}
