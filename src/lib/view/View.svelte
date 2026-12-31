<script lang="ts">
  import type { Person } from '../db';
  import { castJatakam } from '../engine';
  import JatakamReport from '../JatakamReport.svelte';
  import Markdown from '../Markdown.svelte';
  import type { Reading } from './index';

  let { person, reading }: { person: Person; reading: Reading | null } = $props();
  const chart = $derived(person.birthDate ? castJatakam(person.birthDate, person.birthTime, person.place) : null);
</script>

<div class="space-y-4 p-1">
  <JatakamReport {person} {chart} />
  {#if reading}
    <article class="card report">
      <h2 class="report-title">Jatakam reading</h2>
      <Markdown text={reading.text} />
      <p class="hint pt-4">Written by AI{reading.model ? ` (${reading.model})` : ''}{reading.date ? `, ${reading.date}` : ''}. It can be wrong.</p>
    </article>
  {/if}
  <p class="print-only hint">Drik ganita, Lahiri ayanamsha. claritypath.us/surya-vadyaar</p>
</div>
