"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { useT } from "@/components/i18n/language-provider";
import type { MessageKey } from "@/lib/i18n/messages/en";
import { MAX_MESSAGES, MAX_QUESTION, type ChatMessage } from "@/lib/chat";
import type { Itinerary, TripRequest } from "@/lib/itinerary";

// Tap-to-ask questions, shown while the chat is empty.
const SUGGESTIONS: MessageKey[] = [
  "chat.suggest1",
  "chat.suggest2",
  "chat.suggest3",
];

// Answers sent back as history are trimmed, to keep each request small.
const MAX_HISTORY_ANSWER = 2000;

/**
 * Follow-up questions about the plan on screen. Talks only to our own
 * POST /api/chat and shows the answer as it streams in.
 */
export function TripChat({
  trip,
  itinerary,
}: {
  trip: TripRequest;
  itinerary: Itinerary;
}) {
  const { t, tMaybe, lang } = useT();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const stopRef = useRef<AbortController | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // Keep the newest words in view, inside the chat box only.
  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages]);

  // Stop any answer still streaming when the chat goes away.
  useEffect(() => () => stopRef.current?.abort(), []);

  /** Replace the answer being written (always the last message). */
  function setAnswer(content: string) {
    setMessages((m) => [...m.slice(0, -1), { role: "assistant", content }]);
  }

  /** Take back a question that got no answer, so it can be sent again. */
  function undoQuestion(question: string) {
    setMessages((m) => m.slice(0, -2));
    setDraft(question);
  }

  async function ask(text: string) {
    const question = text.trim();
    if (!question || streaming) return;

    const history: ChatMessage[] = [
      ...messages.map((m) => ({
        ...m,
        content: m.content.slice(0, MAX_HISTORY_ANSWER),
      })),
      { role: "user" as const, content: question },
    ].slice(-MAX_MESSAGES);

    if (text === draft) setDraft(""); // keep a half-typed question when a suggestion is tapped
    setError(null);
    setMessages((m) => [
      ...m,
      { role: "user", content: question },
      { role: "assistant", content: "" },
    ]);
    setStreaming(true);
    const controller = new AbortController();
    stopRef.current = controller;

    let answer = "";
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          trip,
          itinerary,
          messages: history,
          language: lang,
        }),
        signal: controller.signal,
      });
      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "chat.error");
        undoQuestion(question);
        return;
      }

      // Read the answer piece by piece as the server sends it.
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        answer += decoder.decode(value, { stream: true });
        setAnswer(answer);
      }
      answer += decoder.decode();
      if (answer.trim()) {
        setAnswer(answer);
      } else {
        setError("chat.error");
        undoQuestion(question);
      }
    } catch {
      if (controller.signal.aborted) {
        // Stop pressed: keep what was written, or take the question back.
        if (!answer.trim()) undoQuestion(question);
      } else {
        setError(answer.trim() ? "chat.error" : "common.offline");
        if (!answer.trim()) undoQuestion(question);
      }
    } finally {
      setStreaming(false);
      stopRef.current = null;
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    // Enter sends; Shift+Enter starts a new line.
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      void ask(draft);
    }
  }

  return (
    <section
      id="trip-chat"
      aria-labelledby="chat-heading"
      className="flex scroll-mt-6 flex-col rounded-xl border border-white/15 bg-slate-950/60 p-4 backdrop-blur-sm lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)]"
    >
      <h3 id="chat-heading" className="font-semibold text-white">
        💬 {t("chat.heading")}
      </h3>
      <p className="mt-1 text-sm text-white/70">{t("chat.intro")}</p>

      <div
        ref={listRef}
        className={`max-h-96 flex-1 space-y-3 overflow-y-auto pr-1 lg:max-h-none ${
          messages.length > 0 ? "mt-3 min-h-24" : ""
        }`}
      >
        {messages.map((m, i) => (
          <div
            key={i}
            className={
              m.role === "user" ? "flex justify-end" : "flex justify-start"
            }
          >
            <div
              className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm whitespace-pre-wrap ${
                m.role === "user"
                  ? "bg-amber-300 text-slate-950"
                  : "border border-white/15 bg-white/10 text-white/90"
              }`}
            >
              <span className="sr-only">
                {m.role === "user" ? t("chat.you") : t("chat.planner")}:{" "}
              </span>
              {m.content || <span className="animate-pulse">…</span>}
            </div>
          </div>
        ))}
      </div>

      {/* Screen readers hear "typing", not every word as it arrives. */}
      <p className="sr-only" aria-live="polite">
        {streaming ? t("chat.typing") : ""}
      </p>

      {error && (
        <p
          role="alert"
          className="mt-3 rounded-lg border border-rose-300/30 bg-rose-950/50 p-2 text-sm text-rose-100"
        >
          {tMaybe(error)}
        </p>
      )}

      {messages.length === 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {SUGGESTIONS.map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => void ask(t(key))}
              disabled={streaming}
              className="rounded-full border border-amber-300/40 bg-amber-300/10 px-3 py-1 text-left text-xs text-amber-100 transition hover:bg-amber-300/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200 disabled:opacity-50"
            >
              {t(key)}
            </button>
          ))}
        </div>
      )}

      <form
        onSubmit={(event: FormEvent<HTMLFormElement>) => {
          event.preventDefault();
          void ask(draft);
        }}
        className="mt-3 flex items-end gap-2"
      >
        <label htmlFor="chat-question" className="sr-only">
          {t("chat.placeholder")}
        </label>
        <textarea
          id="chat-question"
          rows={2}
          maxLength={MAX_QUESTION}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={t("chat.placeholder")}
          className="min-w-0 flex-1 resize-none rounded-lg border border-white/20 bg-slate-900/70 px-3 py-2 text-sm text-white placeholder:text-white/40 focus:border-amber-300 focus:outline-none"
        />
        {streaming ? (
          <button
            type="button"
            onClick={() => stopRef.current?.abort()}
            className="rounded-full border border-white/25 bg-white/10 px-4 py-2 text-sm text-white transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200"
          >
            {t("chat.stop")}
          </button>
        ) : (
          <button
            type="submit"
            disabled={!draft.trim()}
            className="rounded-full bg-amber-300 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-amber-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200 disabled:opacity-50"
          >
            {t("chat.send")}
          </button>
        )}
      </form>
    </section>
  );
}
