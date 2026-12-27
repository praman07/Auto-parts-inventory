import type { ProductRow } from "@/lib/api-hooks";
import { AssistantError, type AssistantEvent, type AssistantProvider, type AssistantSource } from "./types";

/**
 * Local stand-in for the RAG backend. It does a tiny "retrieve then answer"
 * over the products already in the React Query cache so the UI (statuses,
 * streaming, citations, errors) can be exercised end to end today.
 *
 * Testing hooks: a message containing "#error" fails with a retryable error;
 * "#fatal" fails with a non-retryable one.
 */

const sleep = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => {
      clearTimeout(t);
      reject(new DOMException("Aborted", "AbortError"));
    });
  });

const rupees = (minor: number) => `₹${(minor / 100).toLocaleString("en-IN")}`;

function toSource(p: ProductRow, snippet?: string): AssistantSource {
  return {
    id: p.id,
    kind: "product",
    title: p.name,
    snippet: snippet ?? `${p.stock_quantity} on shelf · ${rupees(p.selling_price_minor)}`,
    href: `/dashboard/inventory?q=${encodeURIComponent(p.name)}`,
  };
}

function answer(question: string, products: ProductRow[]): { text: string; sources: AssistantSource[] } {
  const q = question.toLowerCase();
  if (products.length === 0) {
    return {
      text: "I don't see any parts in your inventory yet. Add a part and I'll be able to answer questions about stock, prices and reorders.",
      sources: [],
    };
  }

  if (/(low|reorder|running out|restock|out of stock)/.test(q)) {
    const low = products
      .filter((p) => p.stock_quantity <= p.low_stock_threshold)
      .sort((a, b) => a.stock_quantity - b.stock_quantity)
      .slice(0, 5);
    if (low.length === 0) return { text: "Good news — nothing is at or below its reorder level right now.", sources: [] };
    const lines = low.map((p) => `• ${p.name}: ${p.stock_quantity} left (reorder at ${p.low_stock_threshold})`).join("\n");
    return {
      text: `${low.length} part${low.length > 1 ? "s are" : " is"} at or below the reorder level:\n${lines}\n\nScan them in on the Scan screen once the delivery arrives.`,
      sources: low.map((p) => toSource(p, `${p.stock_quantity} left · reorder at ${p.low_stock_threshold}`)),
    };
  }

  if (/(value|worth|total|how much stock)/.test(q)) {
    const value = products.reduce((s, p) => s + p.cost_price_minor * p.stock_quantity, 0);
    const units = products.reduce((s, p) => s + p.stock_quantity, 0);
    const top = [...products].sort((a, b) => b.cost_price_minor * b.stock_quantity - a.cost_price_minor * a.stock_quantity).slice(0, 3);
    return {
      text: `You're holding ${units.toLocaleString("en-IN")} units across ${products.length} parts, worth about ${rupees(value)} at cost. The biggest chunks of that are ${top.map((p) => p.name).join(", ")}.`,
      sources: top.map((p) => toSource(p, `${rupees(p.cost_price_minor * p.stock_quantity)} at cost`)),
    };
  }

  if (/(margin|profit|expensive|price)/.test(q)) {
    const withMargin = products
      .filter((p) => p.cost_price_minor > 0)
      .map((p) => ({ p, m: (p.selling_price_minor - p.cost_price_minor) / p.cost_price_minor }))
      .sort((a, b) => b.m - a.m)
      .slice(0, 3);
    if (withMargin.length === 0) return { text: "None of your parts have a cost price yet, so I can't work out margins.", sources: [] };
    return {
      text: `Your best margins are on ${withMargin.map(({ p, m }) => `${p.name} (${Math.round(m * 100)}%)`).join(", ")}.`,
      sources: withMargin.map(({ p, m }) => toSource(p, `${Math.round(m * 100)}% margin`)),
    };
  }

  const terms = q.split(/[^a-z0-9]+/).filter((t) => t.length > 2 && !["the", "and", "have", "how", "many", "for", "what", "with", "do", "any"].includes(t));
  const hits = products
    .map((p) => ({ p, score: terms.filter((t) => `${p.name} ${p.sku ?? ""} ${p.part_number ?? ""} ${p.category_name ?? ""}`.toLowerCase().includes(t)).length }))
    .filter((h) => h.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((h) => h.p);
  if (hits.length > 0) {
    const lines = hits.map((p) => `• ${p.name} — ${p.stock_quantity} on shelf at ${rupees(p.selling_price_minor)}`).join("\n");
    return { text: `Here's what matches in your inventory:\n${lines}`, sources: hits.map((p) => toSource(p)) };
  }

  return {
    text: `I couldn't find parts matching that. I can answer things like "what's running low?", "what's my stock worth?" or "do we have brake pads?". (This is a preview — full answers over bills and documents arrive with the RAG backend.)`,
    sources: [],
  };
}

export function stubProvider(getProducts: (businessId: string) => ProductRow[]): AssistantProvider {
  return {
    name: "stub",
    async *stream({ businessId, messages, signal }): AsyncIterable<AssistantEvent> {
      const question = [...messages].reverse().find((m) => m.role === "user")?.content ?? "";
      yield { type: "status", text: "Searching your inventory" };
      await sleep(650, signal);
      if (question.includes("#fatal")) throw new AssistantError("The assistant isn't enabled for this business yet.", false);
      if (question.includes("#error")) throw new AssistantError("The assistant timed out. Please try again.");
      const { text, sources } = answer(question, getProducts(businessId));
      if (sources.length) yield { type: "sources", sources };
      yield { type: "status", text: "Writing answer" };
      await sleep(250, signal);
      // Stream word-by-word so the UI shows the real progressive render path.
      for (const chunk of text.match(/\S+\s*/g) ?? []) {
        await sleep(18 + Math.random() * 30, signal);
        yield { type: "token", text: chunk };
      }
      yield { type: "done" };
    },
  };
}
