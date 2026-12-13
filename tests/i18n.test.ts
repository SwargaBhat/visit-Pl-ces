import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { LANGUAGES } from "@/lib/i18n/languages";
import en from "@/lib/i18n/messages/en";

const placeholders = (text: string) =>
  [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe("translations", () => {
  for (const { code } of LANGUAGES.filter((l) => l.code !== "en")) {
    it(`${code} has every English text, with the same {placeholders}`, async () => {
      const messages: Record<string, string> = (
        await import(`@/lib/i18n/messages/${code}`)
      ).default;
      assert.deepEqual(Object.keys(messages).sort(), Object.keys(en).sort());
      for (const [key, english] of Object.entries(en)) {
        assert.ok(messages[key].trim(), `${code}: ${key} is empty`);
        assert.deepEqual(
          placeholders(messages[key]),
          placeholders(english),
          `${code}: ${key}`,
        );
      }
    });
  }
});
