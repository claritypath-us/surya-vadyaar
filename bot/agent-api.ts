/**
 * The parts of the WhatsApp Agent Platform the bot uses: an agent on a personal
 * account that only its creator can talk to. Polled, so it needs no webhook.
 * Manual: https://www.whatsapp.com/developer/WhatsApp-Agent-Platform-Developer-Manual.pdf
 */
import type { Reply } from './converse';

/** One incoming text message. */
export interface AgentMessage { id: string; from: string; text: string; sentAt: number }

/** What one poll returned. */
export interface Updates { messages: AgentMessage[]; offset: number }

interface Payload {
  entry?: { changes?: { value?: { messages?: { id?: string; from?: string; timestamp?: string; type?: string; text?: { body?: string } }[] } }[] }[];
  next_offset?: number;
}

/** A call the platform refused, with its HTTP status. */
export class AgentError extends Error {
  /**
   * @param status HTTP status.
   * @param detail The response body.
   */
  constructor(readonly status: number, detail: string) {
    super(`WhatsApp agent API: HTTP ${status} ${detail}`);
  }
}

/**
 * Text messages in a poll response.
 * @param payload Parsed response body.
 * @param offset The offset polled with, kept when the response names no other.
 */
export function readUpdates(payload: unknown, offset: number): Updates {
  const body = payload as Payload | null;
  const messages: AgentMessage[] = [];
  for (const entry of body?.entry ?? []) {
    for (const change of entry.changes ?? []) {
      for (const m of change.value?.messages ?? []) {
        if (m.id && m.from && m.type === 'text' && m.text?.body) messages.push({ id: m.id, from: m.from, text: m.text.body, sentAt: Number(m.timestamp) * 1000 });
      }
    }
  }
  return { messages, offset: body?.next_offset ?? offset };
}

/** Client for one agent. */
export class Agent {
  private readonly media = new Map<string, string>();

  /**
   * @param key The agent's API key.
   * @param base API address.
   */
  constructor(private readonly key: string, private readonly base = 'https://api.whatsapp.com/agent/v1') {}

  /** Call the API, raising {@link AgentError} on a refusal. */
  private async call(path: string, init: RequestInit = {}): Promise<Response> {
    const response = await fetch(`${this.base}${path}`, {
      ...init,
      headers: { Authorization: `Bearer ${this.key}`, ...(typeof init.body === 'string' ? { 'Content-Type': 'application/json' } : {}) },
      signal: AbortSignal.timeout(60_000),
    });
    if (!response.ok) throw new AgentError(response.status, await response.text());
    return response;
  }

  /** Wait up to 25 seconds for messages after `offset`. */
  async poll(offset: number): Promise<Updates> {
    const response = await this.call(`/updates?offset=${offset}&limit=50&timeout=25`);
    // 204 means nothing arrived, and has no body.
    return response.status === 204 ? { messages: [], offset } : readUpdates(await response.json(), offset);
  }

  /** Upload an image once and return its media id. */
  private async upload(url: string): Promise<string> {
    const known = this.media.get(url);
    if (known) return known;
    const source = await fetch(url);
    if (!source.ok) throw new Error(`Image ${url}: HTTP ${source.status}`);
    const form = new FormData();
    form.set('messaging_product', 'whatsapp');
    form.set('type', 'image/png');
    form.set('file', new Blob([await source.arrayBuffer()], { type: 'image/png' }), 'logo.png');
    const { id } = (await (await this.call('/media', { method: 'POST', body: form })).json()) as { id: string };
    this.media.set(url, id);
    return id;
  }

  /**
   * Send one reply. A logo that cannot be uploaded is dropped and the text sent.
   * @param to The `from` of the message being answered.
   * @param reply Text, or an image with the text as caption.
   */
  async send(to: string, reply: Reply): Promise<void> {
    const image = reply.imageUrl
      ? await this.upload(reply.imageUrl).catch((error: unknown) => { console.error(error); return ''; })
      : '';
    const content = image
      ? { type: 'image', image: { id: image, caption: reply.text.slice(0, 1024) } }
      : { type: 'text', text: { body: reply.text.slice(0, 4096) } };
    await this.call('/messages', { method: 'POST', body: JSON.stringify({ messaging_product: 'whatsapp', to, ...content }) });
  }
}
