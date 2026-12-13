<script lang="ts">
  import type { Person } from './db';
  import { chartFacts, type Jatakam } from './engine';
  import Markdown from './Markdown.svelte';
  import PromptRunner from './PromptRunner.svelte';
  import { change, session } from './session.svelte';

  let { person, chart }: { person: Person; chart: Jatakam } = $props();
  const facts = $derived(chartFacts(chart, { gender: person.gender, timeKnown: person.timeKnown }));
  const reading = $derived(session.profile?.readings[person.id]);
</script>

{#if reading}
  <article class="card report">
    <h2 class="report-title">Jatakam reading</h2>
    <Markdown text={reading.text} />
    <p class="hint pt-4">Written by AI ({reading.model}, {reading.provider}) on {reading.date}. It is an interpretation to reflect on, not a priest’s judgement, and it can be wrong.</p>
    {#if reading.source !== facts}<p class="text-vermilion">The birth details have changed since this was written.</p>{/if}
  </article>
{/if}

<section class="card no-print">
  <h2>{reading ? 'Write another reading' : 'Narrative reading'}</h2>
  <p class="hint pb-3">The chart positions{person.gender ? ' and gender' : ''} are included. Name, birth date, time and place are not, though positions can reveal roughly when someone was born.</p>
  {#key person.id}
    <PromptRunner kind="jatakam" values={{ chart: facts }} sendLabel={reading ? 'Write again' : 'Write the reading'}
      onsend={() => {
        const [owner, id, source] = [session.profile!.id, person.id, facts];
        return (answer) => change(owner, (p) => (p.readings[id] = { ...answer, date: new Date().toISOString().slice(0, 10), source }));
      }} />
  {/key}
</section>
