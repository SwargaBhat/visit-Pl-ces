"use client";

import { LanguageCodeSchema } from "@/lib/i18n/languages";
import { AVAILABLE_LANGUAGES, useT } from "./language-provider";

/** The language menu in the top-right corner. */
export function LanguagePicker() {
  const { lang, setLang, t } = useT();

  return (
    <label className="flex items-center gap-2 rounded-full border border-white/25 bg-slate-950/60 py-1 pl-3 pr-1 text-sm text-white backdrop-blur-sm">
      <span aria-hidden="true">🌐</span>
      <span className="sr-only">{t("lang.label")}</span>
      <select
        value={lang}
        onChange={(e) => {
          const parsed = LanguageCodeSchema.safeParse(e.target.value);
          if (parsed.success) setLang(parsed.data);
        }}
        className="cursor-pointer rounded-full bg-transparent py-1 pr-2 text-sm text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-200 [&>option]:bg-slate-900"
      >
        {AVAILABLE_LANGUAGES.map((l) => (
          <option key={l.code} value={l.code}>
            {l.name}
          </option>
        ))}
      </select>
    </label>
  );
}
