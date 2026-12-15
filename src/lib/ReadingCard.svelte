<script lang="ts">
  import { addReading, MAX_READINGS, type Person } from './db';
  import { chartFacts, type Jatakam } from './engine';
  import Info from './Info.svelte';
  import Markdown from './Markdown.svelte';
  import PromptRunner from './PromptRunner.svelte';
  import { change, session } from './session.svelte';

  let { person, chart }: { person: Person; chart: Jatakam } = $props();
  const facts = $derived(chartFacts(chart, { gender: person.gender, timeKnown: person.timeKnown }));
  /** Saved narratives for this person, newest first. */
  const saved = $derived(session.profile?.readings[person.id] ?? []);
  let shown = $state(0);
  const reading = $derived(saved[Math.min(shown, saved.length - 1)]);

  /** Forget the narrative on show. */
  async function discard() {
    if (!reading || !confirm('Delete this saved reading?')) return;
    const [owner, id, text] = [session.profile!.id, person.id, reading.text];
    shown = 0;
    await change(owner, (p) => (p.readings[id] = (p.readings[id] ?? []).filter((r) => r.text !== text)));
  }
</script>

{#if reading}
  <article class="card report">
    <h2 class="report-title">Jatakam reading</h2>
    {#if saved.length > 1}
      <div class="no-print flex flex-wrap gap-2 pb-2" role="tablist" aria-label="Saved readings">
        {#each saved as r, i}
          <button type="button" role="tab" aria-selected={i === shown} class="chip" class:chip-on={i === shown} onclick={() => (shown = i)}>{r.date || 'Earlier'}{r.model ? ` · ${r.model}` : ''}</button>
        {/each}
      </div>
    {/if}
    <Markdown text={reading.text} />
    <p class="hint pt-4">Written by AI{reading.model ? ` (${reading.model})` : ''}{reading.date ? `, ${reading.date}` : ''}. It can be wrong.</p>
    {#if reading.source && reading.source !== facts}<p class="text-vermilion">The birth details have changed since this was written.</p>{/if}
    <p class="no-print pt-2"><button type="button" class="btn-quiet" onclick={discard}>Delete this reading</button></p>
  </article>
{/if}

<section class="card no-print">
  <h2>{reading ? 'Write another reading' : 'Narrative reading'} <Info title="What is sent" text="The chart positions{person.gender ? ' and gender' : ''}. Name, birth date, time and place are not included, though positions can reveal roughly when someone was born. The reading is an interpretation to reflect on, not a priest’s judgement." /></h2>
  {#if saved.length}<p class="hint">The last {MAX_READINGS} readings are kept on this device, so reopening one costs no AI call. A new one pushes out the oldest.</p>{/if}
  {#key person.id}
    <PromptRunner kind="jatakam" values={{ chart: facts }} sendLabel={reading ? 'Write again' : 'Write the reading'}
      onsend={() => {
        const [owner, id, source] = [session.profile!.id, person.id, facts];
        shown = 0;
        return (answer) => change(owner, (p) => (p.readings[id] = addReading(p.readings[id], { ...answer, date: new Date().toISOString().slice(0, 10), source })));
      }} />
  {/key}
</section>
