# SURYA VADYAAR

Svelte 5 + Vite + TypeScript + Tailwind v4 SPA, hash routing, PWA, GitHub Pages
(`base: '/surya-vadyaar/'`). No backend.

## Exceptions to the codebox and ClarityPath defaults

- Svelte, not React (matches TAXFLOW).
- Colours come from the Surya Vadyaar logo (`src/app.css`), not ClarityPath sage and mint.

## Rules for changes

- `src/lib/engine/` is pure TypeScript with no DOM or storage access: Kula and a
  future WhatsApp bot import it. Keep it that way.
- Drik ganita, Lahiri ayanamsha. Festival rules live in `engine/rules.yml`; add a
  test with a published date for every rule changed.
- User data stays in IndexedDB. The only request carrying any of it is the AI
  reading (`src/lib/llm.ts`): user-initiated, chart positions and gender only
  (`engine/reading.ts`). Never send name, birth date, time or place. API keys
  never go in backups or in the repo.
- No real person's birth data in code, tests or fixtures.
- `npm test`, `npm run check` and `npm run build` must pass.
- `scripts/make_fixtures.py` regenerates Swiss Ephemeris reference values;
  `scripts/build_cities.py` rebuilds `public/data/cities.json` from GeoNames.
