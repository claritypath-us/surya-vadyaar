<script lang="ts">
  import { ask, EXAMPLES, type Place } from '../engine';

  let { place, today }: { place: Place; today: string } = $props();
  let question = $state('');
  let log = $state<{ q: string; a: string }[]>([]);

  function send(text: string) {
    if (!text.trim()) return;
    let a: string;
    try {
      a = ask(text, { place, today });
    } catch {
      a = `I could not work that out for ${place.name}.`;
    }
    log = [{ q: text, a }, ...log];
    question = '';
  }
</script>

<form class="flex gap-3" onsubmit={(e) => { e.preventDefault(); send(question); }}>
  <input bind:value={question} placeholder="Ask Vadyaar…" aria-label="Your question" />
  <button class="btn shrink-0">Ask</button>
</form>
<div class="flex flex-wrap gap-2">
  {#each EXAMPLES as example}<button class="chip" onclick={() => send(example)}>{example}</button>{/each}
</div>
{#each log as entry}
  <section class="card"><p class="font-medium text-maroon">{entry.q}</p><p>{entry.a}</p></section>
{/each}
<p class="hint">Answers are computed by this app, not spoken by a priest. Please confirm ritual decisions with your Vadyaar.</p>
