/**
 * Player 1's Hangman word, cleaned up: upper case, single spaces.
 * Returns null unless it is 2–20 letters A–Z (spaces allowed between words).
 */
export function cleanWord(raw: string): string | null {
  const word = raw.trim().replace(/\s+/g, " ").toUpperCase();
  const letters = word.replace(/ /g, "").length;
  if (!/^[A-Z ]+$/.test(word) || letters < 2 || letters > 20) return null;
  return word;
}
