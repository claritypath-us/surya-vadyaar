<script lang="ts">
  import { loadLlm, loadReading, saveReading, type Profile, type Reading } from './db';
  import { readingMessages, type Jatakam } from './engine';
  import { activeProvider, complete, type Provider } from './llm';
  import Markdown from './Markdown.svelte';

  let { profile, chart }: { profile: Profile; chart: Jatakam } = $props();
  let provider = $state<Provider | null>(null);
  let reading = $state<Reading | null>(null);
  let busy = $state(false);
  let error = $state('');

  const messages = $derived(readingMessages(chart, { gender: profile.gender, timeKnown: profile.timeKnown }));
  const source = $derived(messages[1]!.content);
  const host = $derived(provider ? (URL.canParse(provider.baseUrl) ? new URL(provider.baseUrl).host : provider.baseUrl) : '');

  $effect(() => {
    const id = profile.id;
    reading = null;
    error = '';
    Promise.all([loadLlm(), loadReading(id)]).then(([settings, saved]) => {
      if (id !== profile.id) return;
      provider = activeProvider(settings);
      reading = saved;
    }).catch(() => (error = 'Could not open this browser’s storage.'));
  });

  async function write() {
    if (!provider) return;
    const [id, from, using] = [profile.id, source, $state.snapshot(provider)];
    busy = true;
    error = '';
    try {
      const { text, model } = await complete(using, messages);
      const saved: Reading = { text, model, provider: using.name, date: new Date().toISOString().slice(0, 10), source: from };
      await saveReading(id, saved);
      if (id === profile.id) reading = saved;
    } catch (problem) {
      if (id === profile.id) error = problem instanceof Error ? problem.message : 'The reading could not be written.';
    } finally {
      busy = false;
    }
  }
</script>

<section class="card">
  <h2>Narrative reading</h2>
  {#if reading}
    <p class="hint">Written by AI ({reading.model}, {reading.provider}) on {reading.date}. It is an interpretation to reflect on, not a priest’s judgement, and it can be wrong.</p>
    {#if reading.source !== source}<p class="text-vermilion">The birth details have changed since this was written.</p>{/if}
    <Markdown text={reading.text} />
  {/if}
  {#if provider}
    <p class="hint pt-4">Writing sends the chart positions{profile.gender ? ' and gender' : ''} to {host}. Name, birth date, time and place are not sent, though positions can reveal roughly when someone was born.</p>
    <details><summary class="min-h-11 py-2 text-maroon">See exactly what is sent</summary><pre class="overflow-x-auto text-xs whitespace-pre-wrap">{messages.map((m) => m.content).join('\n\n')}</pre></details>
    <div class="flex flex-wrap items-center gap-3 pt-2">
      <button class="btn" onclick={write} disabled={busy}>{busy ? 'Writing… this can take a minute' : reading ? 'Write again' : 'Write the reading'}</button>
      <a class="text-maroon underline" href="#/data">Using {provider.name}. Change</a>
    </div>
  {/if}
  {#if error}<p class="pt-2 text-vermilion" role="alert">{error}</p>{/if}
</section>
