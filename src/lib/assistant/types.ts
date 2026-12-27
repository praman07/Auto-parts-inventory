/**
 * Assistant contract — the seam where a real RAG backend plugs in.
 *
 * The UI only talks to an `AssistantProvider`. Today `stubProvider` answers
 * locally from the cached inventory; set `VITE_ASSISTANT_ENDPOINT` and
 * `httpProvider` streams from your server instead (see http-provider.ts for
 * the wire format). Nothing in the page needs to change.
 */

export type AssistantRole = "user" | "assistant";

export interface AssistantMessageInput {
  role: AssistantRole;
  content: string;
}

/** A retrieved chunk the answer is grounded in (rendered as a citation chip). */
export interface AssistantSource {
  id: string;
  kind: "product" | "stock" | "sale" | "document";
  title: string;
  /** Short supporting detail, e.g. "3 on shelf · reorder at 5". */
  snippet?: string;
  /** In-app link to open the source. */
  href?: string;
}

export type AssistantEvent =
  | { type: "status"; text: string }
  | { type: "sources"; sources: AssistantSource[] }
  | { type: "token"; text: string }
  | { type: "done" };

export class AssistantError extends Error {
  constructor(message: string, readonly retryable = true) {
    super(message);
    this.name = "AssistantError";
  }
}

export interface AssistantRequest {
  businessId: string;
  messages: AssistantMessageInput[];
  signal: AbortSignal;
}

export interface AssistantProvider {
  readonly name: string;
  stream(req: AssistantRequest): AsyncIterable<AssistantEvent>;
}
