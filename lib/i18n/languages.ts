import { z } from "zod";

/**
 * Every language the site offers. `name` is written in the language itself
 * (what the picker shows); `english` is what we tell Gemini.
 */
export const LANGUAGES = [
  // India
  { code: "en", name: "English", english: "English" },
  { code: "hi", name: "हिन्दी", english: "Hindi" },
  { code: "kn", name: "ಕನ್ನಡ", english: "Kannada" },
  { code: "ta", name: "தமிழ்", english: "Tamil" },
  { code: "te", name: "తెలుగు", english: "Telugu" },
  { code: "ml", name: "മലയാളം", english: "Malayalam" },
  { code: "bn", name: "বাংলা", english: "Bengali" },
  { code: "mr", name: "मराठी", english: "Marathi" },
  // Europe
  { code: "fr", name: "Français", english: "French" },
  { code: "de", name: "Deutsch", english: "German" },
  { code: "es", name: "Español", english: "Spanish" },
  { code: "pt", name: "Português", english: "Portuguese" },
  { code: "it", name: "Italiano", english: "Italian" },
  { code: "nl", name: "Nederlands", english: "Dutch" },
  { code: "sv", name: "Svenska", english: "Swedish" },
  { code: "pl", name: "Polski", english: "Polish" },
  { code: "ru", name: "Русский", english: "Russian" },
  { code: "uk", name: "Українська", english: "Ukrainian" },
  { code: "el", name: "Ελληνικά", english: "Greek" },
  { code: "tr", name: "Türkçe", english: "Turkish" },
  // Asia and Africa
  { code: "ja", name: "日本語", english: "Japanese" },
  { code: "zh", name: "中文（简体）", english: "Simplified Chinese" },
  { code: "ko", name: "한국어", english: "Korean" },
  { code: "id", name: "Bahasa Indonesia", english: "Indonesian" },
  { code: "vi", name: "Tiếng Việt", english: "Vietnamese" },
  { code: "th", name: "ไทย", english: "Thai" },
  { code: "sw", name: "Kiswahili", english: "Swahili" },
] as const;

export type LanguageCode = (typeof LANGUAGES)[number]["code"];

export const LANGUAGE_CODES = LANGUAGES.map((l) => l.code) as [
  LanguageCode,
  ...LanguageCode[],
];

export const DEFAULT_LANGUAGE: LanguageCode = "en";

/** Zod check for a language code coming from the browser. */
export const LanguageCodeSchema = z.enum(LANGUAGE_CODES);

/** The English name of a language, for prompts ("Write in Hindi"). */
export function englishNameOf(code: LanguageCode): string {
  return LANGUAGES.find((l) => l.code === code)?.english ?? "English";
}
