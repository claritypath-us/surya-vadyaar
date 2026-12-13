import { defineConfig } from 'vite';

/** Builds the engine as one ES module that Kula, or a bot, can import. */
export default defineConfig({
  publicDir: false,
  build: {
    outDir: 'dist/lib',
    lib: { entry: 'src/lib/engine/index.ts', formats: ['es'], fileName: () => 'vadyaar-engine.js' },
  },
});
