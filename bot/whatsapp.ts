/** The parts of Meta's WhatsApp Cloud API the bot uses. */
import type { Reply } from './converse';

/** One incoming text message. */
export interface Incoming { id: string; from: string; text: string; phoneNumberId: string }

interface Payload {
  entry?: { changes?: { value?: {
    metadata?: { phone_number_id?: string };
    messages?: { id?: string; from?: string; type?: string; text?: { body?: string } }[];
  } }[] }[];
}

const encoder = new TextEncoder();

/** Hex HMAC-SHA256 of a text. */
export async function hmacHex(secret: string, data: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(data));
  return [...new Uint8Array(signature)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Check that a webhook call really came from Meta.
 * @param body Raw request body.
 * @param header The `X-Hub-Signature-256` header.
 * @param appSecret The Meta app secret.
 */
export async function validSignature(body: string, header: string | null, appSecret: string): Promise<boolean> {
  if (!appSecret || !header) return false;
  const expected = `sha256=${await hmacHex(appSecret, body)}`;
  if (header.length !== expected.length) return false;
  let difference = 0;
  for (let i = 0; i < expected.length; i++) difference |= expected.charCodeAt(i) ^ header.charCodeAt(i);
  return difference === 0;
}

/** Text messages in a webhook body; delivery receipts and media are ignored. */
export function incomingMessages(payload: unknown): Incoming[] {
  const found: Incoming[] = [];
  for (const entry of (payload as Payload | null)?.entry ?? []) {
    for (const change of entry.changes ?? []) {
      const phoneNumberId = change.value?.metadata?.phone_number_id;
      for (const m of change.value?.messages ?? []) {
        if (phoneNumberId && m.id && m.from && m.type === 'text' && m.text?.body) found.push({ id: m.id, from: m.from, text: m.text.body, phoneNumberId });
      }
    }
  }
  return found;
}

/**
 * Send one reply.
 * @param to Recipient's number as Meta gave it.
 * @param reply Text, or an image with the text as caption.
 * @param account Sending number, access token and Graph API version.
 * @throws Error with Meta's status and response when the send is refused.
 */
export async function send(to: string, reply: Reply, account: { phoneNumberId: string; token: string; version: string }): Promise<void> {
  const content = reply.imageUrl
    ? { type: 'image', image: { link: reply.imageUrl, caption: reply.text.slice(0, 1024) } }
    : { type: 'text', text: { body: reply.text.slice(0, 4096), preview_url: false } };
  const response = await fetch(`https://graph.facebook.com/${account.version}/${account.phoneNumberId}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${account.token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ messaging_product: 'whatsapp', to, ...content }),
  });
  if (!response.ok) throw new Error(`WhatsApp refused the message: HTTP ${response.status} ${await response.text()}`);
}
