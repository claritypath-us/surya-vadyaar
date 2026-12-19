/**
 * Run the bot as your own WhatsApp agent, from this machine: `npm run bot:agent`
 * with the agent's key in `WHATSAPP_AGENT_KEY`. Stop it with Ctrl+C.
 */
/// <reference types="node" />
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { env } from 'node:process';
import { matchPlaces, type CityFile } from '../src/lib/engine/cities';
import { Agent, AgentError, type AgentMessage } from './agent-api';
import { parseConfig } from './config';
import { converse, type UserState } from './converse';
import configText from './bot.yml?raw';

/** What survives a restart. The key is never written. */
interface Saved { offset: number; user: UserState }

/** The platform allows 15 polls a minute. */
const MIN_POLL_MS = 4_100;
/** Messages older than this when the bot starts are left unanswered. */
const BACKLOG_MS = 10 * 60_000;

const key = env.WHATSAPP_AGENT_KEY?.trim();
if (!key) {
  console.error('Set WHATSAPP_AGENT_KEY to the key from WhatsApp: the agent chat, Chat info, API key.');
  process.exit(1);
}

const config = parseConfig(configText);
const agent = new Agent(key, env.WHATSAPP_AGENT_URL);
const folder = join(env.XDG_STATE_HOME || join(homedir(), '.local', 'state'), 'surya-vadyaar');
const file = join(folder, 'agent.json');
let cities: CityFile | undefined;

/** The saved state, or a fresh one. */
function load(): Saved {
  try {
    return JSON.parse(readFileSync(file, 'utf8')) as Saved;
  } catch {
    return { offset: 0, user: {} };
  }
}

/** Keep the state for the next run, readable by this user only. */
function save(saved: Saved): void {
  mkdirSync(folder, { recursive: true, mode: 0o700 });
  writeFileSync(file, JSON.stringify(saved), { mode: 0o600 });
}

/** Answer one message and remember what was said about name and city. */
async function answer(message: AgentMessage, saved: Saved): Promise<void> {
  try {
    const turn = await converse(message.text, saved.user, config, new Date(), async (query) => {
      cities ??= JSON.parse(readFileSync(new URL('../public/data/cities.json', import.meta.url), 'utf8')) as CityFile;
      return matchPlaces(cities, query, 1);
    });
    saved.user = turn.state ?? {};
    await agent.send(message.from, turn.reply);
  } catch (error) {
    console.error('Message failed', error);
    await agent.send(message.from, { text: config.error }).catch((failure: unknown) => console.error(failure));
  }
}

const saved = load();
const since = Date.now() - BACKLOG_MS;
let wait = 0;
console.log('Listening. Send your agent "hi" on WhatsApp.');
for (;;) {
  const started = Date.now();
  try {
    const updates = await agent.poll(saved.offset);
    for (const message of updates.messages.filter((m) => m.sentAt >= since)) await answer(message, saved);
    saved.offset = updates.offset;
    save(saved);
    wait = 0;
  } catch (error) {
    // A wrong key, or a second copy of the bot, will not fix itself.
    if (error instanceof AgentError && [400, 401, 403, 409].includes(error.status)) {
      console.error(error.message);
      process.exit(1);
    }
    wait = Math.min(wait ? wait * 2 : MIN_POLL_MS, 60_000);
    console.error(`${error instanceof Error ? error.message : String(error)}. Retrying in ${Math.round(wait / 1000)} s.`);
  }
  await new Promise((done) => setTimeout(done, Math.max(wait, MIN_POLL_MS - (Date.now() - started))));
}
