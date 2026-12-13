"use client";

import type { MessageKey } from "@/lib/i18n/messages/en";
import { useT } from "./language-provider";

/**
 * Translated text for server components: <T k="page.title" />.
 * The server renders English; the browser switches to the chosen language.
 */
export function T({
  k,
  vars,
}: {
  k: MessageKey;
  vars?: Record<string, string | number>;
}) {
  const { t } = useT();
  return <>{t(k, vars)}</>;
}
