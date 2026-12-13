"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  DEFAULT_LANGUAGE,
  LANGUAGES,
  LanguageCodeSchema,
  type LanguageCode,
} from "@/lib/i18n/languages";
import { loaders } from "@/lib/i18n/loaders";
import en, { type MessageKey, type Messages } from "@/lib/i18n/messages/en";

type Vars = Record<string, string | number>;

type LanguageContextValue = {
  lang: LanguageCode;
  setLang: (code: LanguageCode) => void;
  /** The text for `key` in the current language, with {placeholders} filled in. */
  t: (key: MessageKey, vars?: Vars) => string;
  /** Like t(), but passes through text that isn't a message key. */
  tMaybe: (keyOrText: string, vars?: Vars) => string;
};

const STORAGE_KEY = "language";
const CHANGE_EVENT = "language-change";

/** Languages that have a translation file. English always does. */
export const AVAILABLE_LANGUAGES = LANGUAGES.filter(
  (l) => l.code === "en" || l.code in loaders,
);

function isAvailable(code: LanguageCode) {
  return AVAILABLE_LANGUAGES.some((l) => l.code === code);
}

// The saved choice lives in localStorage; React reads it as an external store.
function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

function readSavedLanguage(): LanguageCode {
  const parsed = LanguageCodeSchema.safeParse(
    localStorage.getItem(STORAGE_KEY),
  );
  return parsed.success && isAvailable(parsed.data)
    ? parsed.data
    : DEFAULT_LANGUAGE;
}

// The server always renders English.
const serverLanguage = (): LanguageCode => DEFAULT_LANGUAGE;

function fill(template: string, vars?: Vars) {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in vars ? String(vars[name]) : match,
  );
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const lang = useSyncExternalStore(
    subscribe,
    readSavedLanguage,
    serverLanguage,
  );
  const [loaded, setLoaded] = useState<Partial<Record<LanguageCode, Messages>>>(
    {
      en,
    },
  );

  // Fetch the chosen language's texts the first time it's picked.
  useEffect(() => {
    if (lang === "en" || loaded[lang]) return;
    const load = loaders[lang];
    if (!load) return;
    let active = true;
    load().then((mod) => {
      if (active) setLoaded((l) => ({ ...l, [lang]: mod.default }));
    });
    return () => {
      active = false;
    };
  }, [lang, loaded]);

  // Tell browsers and screen readers which language the page is in.
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((code: LanguageCode) => {
    localStorage.setItem(STORAGE_KEY, code);
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, []);

  const messages = loaded[lang] ?? en; // English until the file arrives

  const value = useMemo<LanguageContextValue>(() => {
    const t = (key: MessageKey, vars?: Vars) =>
      fill(messages[key] ?? en[key], vars);
    const tMaybe = (keyOrText: string, vars?: Vars) =>
      keyOrText in en ? t(keyOrText as MessageKey, vars) : keyOrText;
    return { lang, setLang, t, tMaybe };
  }, [lang, setLang, messages]);

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

/** Use inside any client component: const { t } = useT(); */
export function useT() {
  const value = useContext(LanguageContext);
  if (!value) throw new Error("useT() must be used inside <LanguageProvider>");
  return value;
}
