# SURYA VADYAAR

Svelte 5 + Vite + TypeScript + Tailwind v4 SPA, hash routing, PWA, GitHub Pages
(`base: '/surya-vadyaar/'`). The app has no backend; the WhatsApp bot in `bot/`
is a separate Cloudflare Worker.

## Exceptions to the codebox and ClarityPath defaults

- Svelte, not React (matches TAXFLOW).
- Colours come from the Surya Vadyaar logo (`src/app.css`), not ClarityPath sage and mint.

## Rules for changes

- `src/lib/engine/` is pure TypeScript with no DOM or storage access: Kula and the
  WhatsApp bot import it. Keep it that way.
- KULA loads the built `dist/lib/vadyaar-engine.js` at runtime. Bump
  `ENGINE_CONTRACT` (`engine/index.ts`) on a breaking change and update KULA's
  `docs/assets/vadyaar.js`; deploy this app before KULA.
- KULA shows a jatakam by mounting `dist/lib/vadyaar-view.js`
  (`src/lib/view/`), the same `JatakamReport.svelte` the app uses. Change the
  report there; inside it use `asset()` for public files, never `BASE_URL`.
- Gotras, pravaras and lineage help text: `engine/roots.json`.
- Drik ganita, Lahiri ayanamsha. Festival rules live in `engine/rules.yml`; add a
  test with a published date for every rule changed.
- User data stays in IndexedDB, grouped into profiles (`src/lib/db.ts`); none is
  open until the user chooses. The only request carrying any of it is an AI
  prompt the user sends: shown in full and editable first. Built-in jatakam
  prompts carry chart positions and gender only (`engine/prompts.ts`); never add
  name, birth date, time or place to them.
- API keys are the user's own. They go only to their provider and, if the user
  chooses, into a profile export. Never into the repo. Importing must not attach
  a stored key to a different address (`keepKeys` in `src/lib/backup.ts`).
- Prompt styles: `engine/prompts.yml`. Timeline events: `engine/timeline.yml`.
  Term hints: `engine/glossary.yml`. Grahas and hastas: `engine/navagraha.yml`.
- Explanations go behind an ⓘ (`Info.svelte`, `Term.svelte`), not in paragraphs
  on the page. Keep visible only what someone needs to decide before acting.
- Graha artwork: originals in `public/brand/*.jpeg` (untracked); the app uses the
  192px copies in `public/graha/`.
- Bot wording, salutations and shortcuts live in `bot/bot.yml`, not in code. Its
  secrets come from vault context `suryavadyaar`. It keeps only a name and city
  per person, never message text or phone numbers.
- No real person's birth data in code, tests or fixtures.
- `npm test`, `npm run check` and `npm run build` must pass.
- `scripts/make_fixtures.py` regenerates Swiss Ephemeris reference values;
  `scripts/build_cities.py` rebuilds `public/data/cities.json` from GeoNames.
