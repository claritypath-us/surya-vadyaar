import { defineConfig } from 'vite';

/** Builds the WhatsApp Worker and the terminal chat, kept out of the Pages upload in `dist/`. */
export default defineConfig({
  publicDir: false,
  build: {
    ssr: true,
    outDir: 'dist-bot',
    rollupOptions: { input: { worker: 'bot/worker.ts', chat: 'bot/chat.ts', agent: 'bot/agent.ts' } },
  },
  ssr: { target: 'webworker', noExternal: true },
});
