"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowUp, Square, RotateCcw, Package, Boxes, ReceiptText, FileText, Sparkles, Eraser, AlertCircle } from "lucide-react";
import Link from "@/components/ui/app-link";
import { useTenant } from "@/context/tenant-context";
import { useProducts } from "@/lib/api-hooks";
import {
  AssistantError,
  createAssistantProvider,
  type AssistantSource,
} from "@/lib/assistant";
import { cn } from "@/lib/utils";

type Msg =
  | { id: string; role: "user"; content: string }
  | {
      id: string;
      role: "assistant";
      content: string;
      sources: AssistantSource[];
      status: "thinking" | "streaming" | "done" | "error" | "stopped";
      statusText?: string;
      error?: { message: string; retryable: boolean };
    };

const SUGGESTIONS = [
  { text: "What's running low?", hint: "Reorder list" },
  { text: "What's my stock worth?", hint: "Inventory value" },
  { text: "Do we have brake pads?", hint: "Find a part" },
  { text: "Where are my best margins?", hint: "Pricing" },
];

const SOURCE_ICON = { product: Package, stock: Boxes, sale: ReceiptText, document: FileText } as const;

const uid = () => (typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : String(Math.random()));

export default function AssistantPage() {
  const { activeBusiness } = useTenant();
  const qc = useQueryClient();
  const provider = useMemo(() => createAssistantProvider(qc), [qc]);
  // Make sure the inventory the stub retrieves from is loaded/cached.
  const { isLoading: inventoryLoading } = useProducts();

  const [messages, setMessages] = useState<Msg[]>([]);
  const [draft, setDraft] = useState("");
  const abortRef = useRef<AbortController | null>(null);
  const listEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const busy = messages.some((m) => m.role === "assistant" && (m.status === "thinking" || m.status === "streaming"));

  useEffect(() => () => abortRef.current?.abort(), []);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [messages]);

  const patch = (id: string, fn: (m: Extract<Msg, { role: "assistant" }>) => Partial<Extract<Msg, { role: "assistant" }>>) =>
    setMessages((prev) => prev.map((m) => (m.id === id && m.role === "assistant" ? { ...m, ...fn(m) } : m)));

  const run = useCallback(
    async (history: Msg[], assistantId: string) => {
      if (!activeBusiness) return;
      const controller = new AbortController();
      abortRef.current = controller;
      try {
        for await (const ev of provider.stream({
          businessId: activeBusiness.id,
          signal: controller.signal,
          messages: history.filter((m) => m.role === "user" || m.status === "done").map((m) => ({ role: m.role, content: m.content })),
        })) {
          if (ev.type === "status") patch(assistantId, () => ({ statusText: ev.text }));
          else if (ev.type === "sources") patch(assistantId, () => ({ sources: ev.sources }));
          else if (ev.type === "token") patch(assistantId, (m) => ({ status: "streaming", content: m.content + ev.text }));
          else if (ev.type === "done") patch(assistantId, () => ({ status: "done" }));
        }
        patch(assistantId, (m) => (m.status === "streaming" || m.status === "thinking" ? { status: "done" } : {}));
      } catch (err) {
        if ((err as Error).name === "AbortError") {
          patch(assistantId, () => ({ status: "stopped" }));
        } else {
          const e = err instanceof AssistantError ? err : new AssistantError("Something went wrong.");
          patch(assistantId, () => ({ status: "error", error: { message: e.message, retryable: e.retryable } }));
        }
      } finally {
        if (abortRef.current === controller) abortRef.current = null;
        inputRef.current?.focus();
      }
    },
    [activeBusiness, provider]
  );

  const send = (text: string) => {
    const content = text.trim();
    if (!content || busy) return;
    const user: Msg = { id: uid(), role: "user", content };
    const assistant: Msg = { id: uid(), role: "assistant", content: "", sources: [], status: "thinking" };
    const history = [...messages, user];
    setMessages([...history, assistant]);
    setDraft("");
    void run(history, assistant.id);
  };

  const retry = (assistantId: string) => {
    const idx = messages.findIndex((m) => m.id === assistantId);
    if (idx < 0) return;
    const history = messages.slice(0, idx);
    setMessages([...history, { id: assistantId, role: "assistant", content: "", sources: [], status: "thinking" }]);
    void run(history, assistantId);
  };

  const empty = messages.length === 0;

  return (
    <div className="taste-scope mx-auto flex min-h-[calc(100dvh-12rem)] max-w-2xl flex-col md:min-h-[calc(100dvh-9rem)]">
      <div className="flex-1">
        <AnimatePresence mode="wait" initial={false}>
          {empty ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="pt-[12vh]"
            >
              <span className="grid h-10 w-10 place-items-center rounded-[0.75rem] bg-[var(--taste-surface-muted)] text-[var(--taste-ink)]">
                <Sparkles className="h-5 w-5" strokeWidth={1.75} />
              </span>
              <h1 className="mt-5 text-[28px] font-medium leading-[1.1] tracking-[-0.02em] text-[var(--taste-ink)] sm:text-[34px]">
                Ask about your stock
              </h1>
              <p className="mt-2 max-w-md text-[14px] leading-relaxed text-[var(--taste-ink-soft)]">
                Answers come from your own inventory, with the parts they&apos;re based on linked underneath.
              </p>
              <ul className="mt-8 grid gap-2 sm:grid-cols-2">
                {SUGGESTIONS.map((s, i) => (
                  <motion.li
                    key={s.text}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.04 * i + 0.05, duration: 0.2 }}
                  >
                    <button
                      type="button"
                      onClick={() => send(s.text)}
                      disabled={!activeBusiness}
                      className="group flex w-full cursor-pointer flex-col items-start rounded-[0.75rem] bg-white px-4 py-3 text-left shadow-[0_0_0_1px_var(--taste-line),0_1px_2px_rgba(0,0,0,0.03)] transition-[transform,box-shadow] duration-200 hover:-translate-y-px hover:shadow-[0_0_0_1px_rgba(0,0,0,0.12),0_4px_12px_-4px_rgba(0,0,0,0.08)] active:translate-y-0 active:scale-[0.99] disabled:opacity-50"
                    >
                      <span className="text-[14px] font-medium text-[var(--taste-ink)]">{s.text}</span>
                      <span className="text-[12px] text-[var(--taste-ink-soft)]">{s.hint}</span>
                    </button>
                  </motion.li>
                ))}
              </ul>
              {inventoryLoading && (
                <p className="mt-6 text-[12px] text-[var(--taste-ink-soft)]">Loading your inventory…</p>
              )}
            </motion.div>
          ) : (
            <motion.ol key="thread" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8 pb-6 pt-4" aria-live="polite">
              {messages.map((m) =>
                m.role === "user" ? (
                  <motion.li key={m.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="flex justify-end">
                    <p className="max-w-[85%] whitespace-pre-wrap break-words rounded-[1rem] rounded-br-[0.375rem] bg-[var(--taste-surface-muted)] px-4 py-2.5 text-[14.5px] leading-relaxed text-[var(--taste-ink)]">
                      {m.content}
                    </p>
                  </motion.li>
                ) : (
                  <motion.li key={m.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
                    {m.status === "thinking" && <ThinkingSkeleton label={m.statusText} />}

                    {m.content && (
                      <p className="whitespace-pre-wrap break-words text-[15px] leading-[1.65] text-[var(--taste-ink)]">
                        {m.content}
                        {m.status === "streaming" && (
                          <span className="ms-0.5 inline-block h-[1.05em] w-[2px] translate-y-[3px] animate-pulse bg-[#3074fe]" aria-hidden />
                        )}
                      </p>
                    )}

                    {m.sources.length > 0 && (m.status === "streaming" || m.status === "done" || m.status === "stopped") && (
                      <SourceChips sources={m.sources} />
                    )}

                    {m.status === "stopped" && <p className="text-[12px] text-[var(--taste-ink-soft)]">Stopped.</p>}

                    {m.status === "error" && m.error && (
                      <div role="alert" className="flex flex-wrap items-center gap-3 rounded-[0.75rem] bg-red-50 px-4 py-3 text-[13.5px] text-red-900 ring-1 ring-red-200/80">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <span className="min-w-0 flex-1">{m.error.message}</span>
                        {m.error.retryable && (
                          <button
                            type="button"
                            onClick={() => retry(m.id)}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-[0.5rem] bg-white px-2.5 py-1 text-[12.5px] font-medium text-red-900 ring-1 ring-red-200 transition-transform active:scale-95"
                          >
                            <RotateCcw className="h-3.5 w-3.5" /> Retry
                          </button>
                        )}
                      </div>
                    )}
                  </motion.li>
                )
              )}
              <div ref={listEndRef} />
            </motion.ol>
          )}
        </AnimatePresence>
      </div>

      {/* Composer: sticky offsets are measured from <main>'s content box, whose
          bottom padding already clears the mobile tab bar — so bottom-0 here. */}
      <div className="sticky bottom-0 z-10 bg-gradient-to-t from-background from-70% to-transparent pb-1 pt-6">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(draft);
          }}
          className="relative rounded-[1rem] bg-white shadow-[0_0_0_1px_var(--taste-line),0_8px_24px_-12px_rgba(0,0,0,0.18)] transition-shadow focus-within:shadow-[0_0_0_1px_#3074fe,0_0_0_4px_rgba(48,116,254,0.12),0_8px_24px_-12px_rgba(0,0,0,0.18)]"
        >
          <label htmlFor="assistant-input" className="sr-only">Ask the assistant</label>
          <textarea
            id="assistant-input"
            ref={inputRef}
            rows={1}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                send(draft);
              }
            }}
            placeholder={empty ? "Ask anything about your parts…" : "Ask a follow-up…"}
            maxLength={2000}
            className="block max-h-40 min-h-[52px] w-full resize-none bg-transparent py-[15px] pl-4 pr-28 text-[15px] leading-snug text-[var(--taste-ink)] outline-none [field-sizing:content] placeholder:text-zinc-400"
          />
          <div className="absolute bottom-2 right-2 flex items-center gap-1">
            {!empty && !busy && (
              <button
                type="button"
                onClick={() => setMessages([])}
                aria-label="Clear conversation"
                title="Clear conversation"
                className="grid h-9 w-9 cursor-pointer place-items-center rounded-[0.625rem] text-[var(--taste-ink-soft)] transition-[background-color,transform] hover:bg-[var(--taste-surface-muted)] active:scale-95"
              >
                <Eraser className="h-4 w-4" />
              </button>
            )}
            {busy ? (
              <button
                type="button"
                onClick={() => abortRef.current?.abort()}
                aria-label="Stop generating"
                className="grid h-9 w-9 cursor-pointer place-items-center rounded-[0.625rem] bg-[var(--taste-ink)] text-white transition-transform active:scale-95"
              >
                <Square className="h-3.5 w-3.5" fill="currentColor" />
              </button>
            ) : (
              <button
                type="submit"
                aria-label="Send"
                disabled={!draft.trim() || !activeBusiness}
                className="taste-btn-primary grid h-9 w-9 cursor-pointer place-items-center transition-transform active:scale-95 disabled:cursor-not-allowed disabled:opacity-35"
              >
                <ArrowUp className="h-4 w-4" />
              </button>
            )}
          </div>
        </form>
        <p className="mt-2 text-center text-[11.5px] text-[var(--taste-ink-soft)]">
          Preview — answers use your product list only. Bills and documents come with the full assistant.
        </p>
      </div>
    </div>
  );
}

function ThinkingSkeleton({ label }: { label?: string }) {
  return (
    <div className="space-y-3" aria-label={label ?? "Thinking"}>
      <p className="flex items-center gap-2 text-[12.5px] font-medium text-[var(--taste-ink-soft)]">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#3074fe] opacity-60 motion-reduce:hidden" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-[#3074fe]" />
        </span>
        {label ?? "Thinking"}…
      </p>
      <div className="space-y-2">
        <div className="taste-shimmer h-3.5 w-[92%] rounded-full" />
        <div className="taste-shimmer h-3.5 w-[78%] rounded-full" />
        <div className="taste-shimmer h-3.5 w-[54%] rounded-full" />
      </div>
      <div className="flex gap-2 pt-1">
        <div className="taste-shimmer h-7 w-28 rounded-full" />
        <div className="taste-shimmer h-7 w-24 rounded-full" />
      </div>
    </div>
  );
}

function SourceChips({ sources }: { sources: AssistantSource[] }) {
  return (
    <div>
      <p className="mb-1.5 text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--taste-ink-soft)]">Sources</p>
      <ul className="flex flex-wrap gap-1.5">
        {sources.map((s, i) => {
          const Icon = SOURCE_ICON[s.kind];
          const chip = (
            <>
              <span className="grid h-4 w-4 place-items-center rounded-full bg-[var(--taste-surface-muted)] text-[10px] font-semibold tabular-nums text-[var(--taste-ink-soft)]">{i + 1}</span>
              <Icon className="h-3.5 w-3.5 shrink-0 text-[var(--taste-ink-soft)]" />
              <span className="max-w-[180px] truncate font-medium text-[var(--taste-ink)]">{s.title}</span>
              {s.snippet && <span className="hidden max-w-[160px] truncate text-[var(--taste-ink-soft)] sm:inline">· {s.snippet}</span>}
            </>
          );
          const cls = "inline-flex h-7 items-center gap-1.5 rounded-full bg-white px-2 text-[12px] shadow-[0_0_0_1px_var(--taste-line)] transition-[transform,box-shadow] duration-150";
          return (
            <motion.li key={s.id} initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.04 }}>
              {s.href ? (
                <Link href={s.href} title={s.snippet ? `${s.title} — ${s.snippet}` : s.title} className={cn(cls, "hover:-translate-y-px hover:shadow-[0_0_0_1px_rgba(0,0,0,0.14)]")}>
                  {chip}
                </Link>
              ) : (
                <span className={cls}>{chip}</span>
              )}
            </motion.li>
          );
        })}
      </ul>
    </div>
  );
}
