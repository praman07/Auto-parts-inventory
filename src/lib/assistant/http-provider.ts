import { AssistantError, type AssistantEvent, type AssistantProvider } from "./types";

/**
 * Streams from a server endpoint.
 *
 * Request:  POST <endpoint>   headers: x-business-id
 *           body: { messages: [{ role, content }] }
 * Response: 200, newline-delimited JSON (one AssistantEvent per line), e.g.
 *           {"type":"status","text":"Searching inventory"}
 *           {"type":"sources","sources":[{"id":"p1","kind":"product","title":"Brake pad"}]}
 *           {"type":"token","text":"You have "}
 *           {"type":"done"}
 * Errors:   non-2xx → JSON { error, retryable? }.
 */
export function httpProvider(endpoint: string): AssistantProvider {
  return {
    name: "http",
    async *stream({ businessId, messages, signal }) {
      let res: Response;
      try {
        res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-business-id": businessId },
          body: JSON.stringify({ messages }),
          signal,
        });
      } catch (err) {
        if ((err as Error).name === "AbortError") throw err;
        throw new AssistantError("Can't reach the assistant. Check your connection.");
      }
      if (!res.ok || !res.body) {
        const body = (await res.json().catch(() => ({}))) as { error?: string; retryable?: boolean };
        throw new AssistantError(body.error || `Assistant error (${res.status})`, body.retryable ?? res.status >= 500);
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let nl: number;
        while ((nl = buffer.indexOf("\n")) !== -1) {
          const line = buffer.slice(0, nl).trim();
          buffer = buffer.slice(nl + 1);
          if (line) yield JSON.parse(line) as AssistantEvent;
        }
      }
      if (buffer.trim()) yield JSON.parse(buffer) as AssistantEvent;
    },
  };
}
