import { svelte } from '@sveltejs/vite-plugin-svelte';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

/** Builds the views KULA mounts. Styles travel inside the module for its shadow root. */
export default defineConfig({
  publicDir: false,
  plugins: [tailwindcss(), svelte({ compilerOptions: { css: 'injected' } })],
  build: {
    outDir: 'dist/lib',
    emptyOutDir: false,
    lib: { entry: 'src/lib/view/index.ts', formats: ['es'], fileName: () => 'vadyaar-view.js' },
  },
});
