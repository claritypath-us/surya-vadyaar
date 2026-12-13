/** Client for any OpenAI-compatible chat API, called straight from the browser. */
import type { Message } from './engine';

export interface Provider { id: string; name: string; baseUrl: string; model: string; apiKey: string }
export interface LlmSettings { providers: Provider[]; activeId: string }

/** Ready-made providers. Only LLM7 works without a key, within a small free allowance. */
export const PRESETS: readonly Provider[] = [
  { id: 'llm7', name: 'LLM7 (free tier)', baseUrl: 'https://api.llm7.io/v1', model: 'default', apiKey: '' },
  { id: 'openrouter', name: 'OpenRouter', baseUrl: 'https://openrouter.ai/api/v1', model: '', apiKey: '' },
  { id: 'groq', name: 'Groq', baseUrl: 'https://api.groq.com/openai/v1', model: '', apiKey: '' },
  { id: 'gemini', name: 'Google Gemini', baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai', model: '', apiKey: '' },
  { id: 'openai', name: 'OpenAI', baseUrl: 'https://api.openai.com/v1', model: '', apiKey: '' },
  { id: 'ollama', name: 'Ollama on this computer', baseUrl: 'http://localhost:11434/v1', model: '', apiKey: '' },
];

export const DEFAULT_SETTINGS: LlmSettings = { providers: [{ ...PRESETS[0]! }], activeId: 'llm7' };

/** The provider in use. */
export const activeProvider = (s: LlmSettings): Provider => s.providers.find((p) => p.id === s.activeId) ?? s.providers[0] ?? PRESETS[0]!;

/** Reject addresses that would send a key or chart unencrypted over a network. */
export function checkBaseUrl(baseUrl: string): string {
  let url: URL;
  try {
    url = new URL(baseUrl);
  } catch {
    throw new Error('The API address is not a valid web address.');
  }
  if (url.protocol !== 'https:' && !['localhost', '127.0.0.1'].includes(url.hostname)) throw new Error('The API address must start with https://');
  return url.href.replace(/\/+$/, '');
}

const headers = (p: Provider): Record<string, string> => (p.apiKey ? { Authorization: `Bearer ${p.apiKey}` } : {});

async function request(provider: Provider, path: string, init: RequestInit): Promise<unknown> {
  const url = `${checkBaseUrl(provider.baseUrl)}${path}`;
  let response: Response;
  try {
    response = await fetch(url, init);
  } catch (error) {
    if ((error as Error).name === 'TimeoutError') throw new Error(`${provider.name} took too long to answer. Try again.`);
    throw new Error(`Could not reach ${provider.name}. Check the connection and address; the service must also allow requests from web pages.`);
  }
  const body = (await response.json().catch(() => null)) as { error?: { message?: string } | string } | null;
  if (response.ok && body) return body;
  const detail = (typeof body?.error === 'string' ? body.error : body?.error?.message) ?? `HTTP ${response.status}`;
  if (response.status === 429) throw new Error(`${provider.name} limit reached: ${detail}`);
  if (response.status === 401 || response.status === 403) throw new Error(`${provider.name} refused the request. Check the API key. (${detail})`);
  throw new Error(`${provider.name}: ${detail}`);
}

/** Ask the model for one completion and return its text and the model that answered. */
export async function complete(provider: Provider, messages: Message[]): Promise<{ text: string; model: string }> {
  if (!provider.model) throw new Error(`Choose a model for ${provider.name} under My data.`);
  const body = (await request(provider, '/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers(provider) },
    body: JSON.stringify({ model: provider.model, messages }),
    signal: AbortSignal.timeout(180_000),
  })) as { model?: string; choices?: { message?: { content?: string } }[] };
  const text = body.choices?.[0]?.message?.content?.replace(/<think>[\s\S]*?<\/think>/g, '').trim();
  if (!text) throw new Error(`${provider.name} returned an empty answer. Try another model.`);
  return { text, model: body.model ?? provider.model };
}

/** Model names offered by a provider. Models marked paid-only are left out when no key is set. */
export async function listModels(provider: Provider): Promise<string[]> {
  const body = (await request(provider, '/models', { headers: headers(provider), signal: AbortSignal.timeout(30_000) })) as { data?: { id: string; tier?: string }[] };
  return (body.data ?? []).filter((m) => provider.apiKey || m.tier !== 'pro').map((m) => m.id).sort();
}
