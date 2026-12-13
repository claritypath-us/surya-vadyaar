# SURYA VADYAAR

Panchangam, rahu kalam, jatakam, Vedic roots, a yearly calendar and the traditional cosmic time scales, computed
entirely in your browser (Drik ganita). What you enter stays on your device.

- **Profiles**: family members, readings, AI providers and keys, your own prompt
  templates and timeline events. Export and import as one file, optionally with
  a passphrase.
- **AI answers (bring your own key)**: any OpenAI-compatible provider. The whole
  prompt is shown and editable before it is sent. Built-in styles are in
  `src/lib/engine/prompts.yml`.
- **Timeline**: slide from before the Earth formed to the end of the present
  kalpa. Events are in `src/lib/engine/timeline.yml`.
- **Jatakam report**: print or save as PDF.

```bash
npm install
npm run dev     # http://localhost:5173
npm test
npm run build   # app in dist/, engine module in dist/lib/
```

To publish, push to `main` of a GitHub repo named `surya-vadyaar` with Pages set
to "GitHub Actions".

City data: [GeoNames](https://www.geonames.org/), CC BY 4.0.

## Chat bot (later)

`dist/lib/vadyaar-engine.js` has what a bot needs: `askFacts`, `buildMessages`,
`templatesFor`, `complete`. It can read providers and templates from an exported
profile (version 2 JSON).
