import type { LanguageCode } from "./languages";
import type { Messages } from "./messages/en";

type Loader = () => Promise<{ default: Messages }>;

/**
 * One loader per language besides English. Each file is downloaded only
 * when someone picks that language. TypeScript requires an entry for every
 * language in languages.ts, so a missing translation fails the build.
 */
export const loaders: Record<Exclude<LanguageCode, "en">, Loader> = {
  hi: () => import("./messages/hi"),
  kn: () => import("./messages/kn"),
  ta: () => import("./messages/ta"),
  te: () => import("./messages/te"),
  ml: () => import("./messages/ml"),
  bn: () => import("./messages/bn"),
  mr: () => import("./messages/mr"),
  fr: () => import("./messages/fr"),
  de: () => import("./messages/de"),
  es: () => import("./messages/es"),
  pt: () => import("./messages/pt"),
  it: () => import("./messages/it"),
  nl: () => import("./messages/nl"),
  sv: () => import("./messages/sv"),
  pl: () => import("./messages/pl"),
  ru: () => import("./messages/ru"),
  uk: () => import("./messages/uk"),
  el: () => import("./messages/el"),
  tr: () => import("./messages/tr"),
  ja: () => import("./messages/ja"),
  zh: () => import("./messages/zh"),
  ko: () => import("./messages/ko"),
  id: () => import("./messages/id"),
  vi: () => import("./messages/vi"),
  th: () => import("./messages/th"),
  sw: () => import("./messages/sw"),
};
