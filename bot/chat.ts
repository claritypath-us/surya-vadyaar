/** Talk to the bot in a terminal, with no WhatsApp account: `npm run bot:chat`. */
/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { matchPlaces, type CityFile } from '../src/lib/engine/cities';
import { parseConfig } from './config';
import { converse, type UserState } from './converse';
import configText from './bot.yml?raw';

const config = parseConfig(configText);
let state: UserState = {};
let cities: CityFile | undefined;

const lines = createInterface({ input: process.stdin, output: process.stdout, prompt: 'you> ' });
lines.prompt();
for await (const line of lines) {
  if (line.trim()) {
    const turn = await converse(line, state, config, new Date(), async (query) => {
      cities ??= JSON.parse(readFileSync(new URL('../public/data/cities.json', import.meta.url), 'utf8')) as CityFile;
      return matchPlaces(cities, query, 1);
    });
    state = turn.state ?? {};
    if (turn.reply.imageUrl) console.log(`[logo ${turn.reply.imageUrl}]`);
    console.log(`${turn.reply.text}\n`);
  }
  lines.prompt();
}
