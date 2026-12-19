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
- **Vedic roots**: gotra, pravara and its type, Veda, shakha, sutra and kula
  devatha for each family member.
- **Calendar**: month, day-sheet and list views with South Indian and Indian
  festivals and your family's shraddha, janma nakshatra, birthdays and
  anniversaries. Print the whole year, or save it as `.ics`.
- **KULA**: import a `.kula` family tree. [KULA](https://claritypath.us/family/)
  also uses this app's engine for its own Vedic features, but nothing here
  needs KULA.

```bash
npm install
npm run dev     # http://localhost:5173
npm test
npm run build   # app in dist/, engine module in dist/lib/
```

To publish, push to `main` of a GitHub repo named `surya-vadyaar` with Pages set
to "GitHub Actions".

City data: [GeoNames](https://www.geonames.org/), CC BY 4.0.

## WhatsApp bot

Answers from the same engine. Wording and shortcuts are in `bot/bot.yml`; setup
is in [`bot/README.md`](bot/README.md).
