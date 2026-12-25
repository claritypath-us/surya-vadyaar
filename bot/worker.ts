/** Cloudflare Worker that answers WhatsApp messages from the panchangam engine. */
import { matchPlaces, type CityFile } from '../src/lib/engine/cities';
import { parseConfig } from './config';
import { converse, type FindPlaces, type UserState } from './converse';
import configText from './bot.yml?raw';
import { hmacHex, incomingMessages, send, validSignature, type Incoming } from './whatsapp';

/** The slice of Workers KV the bot uses. */
interface KV {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
  delete(key: string): Promise<void>;
}

/** Bindings from `wrangler.toml` and `wrangler secret put`. */
interface Env {
  VAULT: { fetch(url: string, init?: RequestInit): Promise<Response> };
  VAULT_URL: string;
  VAULT_TOKEN: string;
  VAULT_CONTEXT: string;
  GRAPH_VERSION: string;
  BOT_STATE: KV;
}

interface Context { waitUntil(work: Promise<unknown>): void }

interface Secrets { token: string; appSecret: string; verifyToken: string; allowed: string[] }

const config = parseConfig(configText);

let secrets: Promise<Secrets> | undefined;
let cities: Promise<CityFile> | undefined;

/** Read one value from the edgevault vault; an absent optional key is empty. */
async function fromVault(env: Env, key: string, optional = false): Promise<string> {
  const response = await env.VAULT.fetch(`${env.VAULT_URL}/v1/secrets/${env.VAULT_CONTEXT}/${key}`, { headers: { Authorization: `Bearer ${env.VAULT_TOKEN}` } });
  if (optional && response.status === 404) return '';
  if (!response.ok) throw new Error(`Vault ${env.VAULT_CONTEXT}/${key}: HTTP ${response.status}`);
  return ((await response.json()) as { value: string }).value;
}

/** Secrets of this app, read once per Worker instance. */
function loadSecrets(env: Env): Promise<Secrets> {
  secrets ??= Promise.all([
    fromVault(env, 'WHATSAPP_TOKEN'),
    fromVault(env, 'WHATSAPP_APP_SECRET'),
    fromVault(env, 'WHATSAPP_VERIFY_TOKEN'),
    fromVault(env, 'WHATSAPP_ALLOWED_NUMBERS', true),
  ]).then(([token, appSecret, verifyToken, allowed]) => ({ token, appSecret, verifyToken, allowed: allowed.split(/[\s,;+]+/).filter(Boolean) }))
    .catch((error: unknown) => { secrets = undefined; throw error; });
  return secrets;
}

/** City search over the list the web app publishes. */
const findPlaces: FindPlaces = async (query) => {
  cities ??= fetch(new URL('data/cities.json', config.app_url)).then((r) => {
    if (!r.ok) throw new Error(`City list: HTTP ${r.status}`);
    return r.json() as Promise<CityFile>;
  }).catch((error: unknown) => { cities = undefined; throw error; });
  return matchPlaces(await cities, query, 1);
};

/** Answer one message and remember what the person told the bot. */
async function handle(message: Incoming, env: Env, keys: Secrets): Promise<void> {
  // Meta redelivers a message it thinks was missed.
  const seen = `seen:${message.id}`;
  if (await env.BOT_STATE.get(seen)) return;
  await env.BOT_STATE.put(seen, '1', { expirationTtl: 86_400 });

  const account = { phoneNumberId: message.phoneNumberId, token: keys.token, version: env.GRAPH_VERSION };
  try {
    // Stored under a keyed hash, so the store holds no phone numbers.
    const user = `user:${await hmacHex(keys.appSecret, message.from)}`;
    const stored = await env.BOT_STATE.get(user);
    const state: UserState = stored ? (JSON.parse(stored) as UserState) : {};
    const turn = await converse(message.text, state, config, new Date(), findPlaces);
    if (turn.state === null) await env.BOT_STATE.delete(user);
    else if (JSON.stringify(turn.state) !== JSON.stringify(state)) await env.BOT_STATE.put(user, JSON.stringify(turn.state));
    await send(message.from, turn.reply, account);
  } catch (error) {
    console.error('Message failed', error);
    await send(message.from, { text: config.error }, account);
  }
}

export default {
  /** `GET /` confirms the webhook to Meta; `POST /` delivers messages. */
  async fetch(request: Request, env: Env, context: Context): Promise<Response> {
    if (request.method !== 'GET' && request.method !== 'POST') return new Response('Method not allowed', { status: 405 });
    const keys = await loadSecrets(env);
    if (request.method === 'GET') {
      const query = new URL(request.url).searchParams;
      const confirmed = query.get('hub.mode') === 'subscribe' && query.get('hub.verify_token') === keys.verifyToken;
      return confirmed ? new Response(query.get('hub.challenge') ?? '') : new Response('Forbidden', { status: 403 });
    }
    const body = await request.text();
    if (!(await validSignature(body, request.headers.get('X-Hub-Signature-256'), keys.appSecret))) return new Response('Forbidden', { status: 403 });
    const messages = incomingMessages(JSON.parse(body)).filter((m) => keys.allowed.length === 0 || keys.allowed.includes(m.from));
    // Meta wants a quick 200; the work carries on after it.
    context.waitUntil(Promise.all(messages.map((m) => handle(m, env, keys).catch((error: unknown) => console.error('Reply failed', error)))));
    return new Response('OK');
  },
};
