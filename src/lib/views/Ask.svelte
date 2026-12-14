<script lang="ts">
  import { ask, askFacts, castJatakam, chartFacts, EXAMPLES, type Place } from '../engine';
  import Info from '../Info.svelte';
  import Markdown from '../Markdown.svelte';
  import PromptRunner from '../PromptRunner.svelte';
  import { session } from '../session.svelte';

  interface Entry { q: string; a: string; by: string }

  let { place, today }: { place: Place; today: string } = $props();
  let question = $state('');
  let asked = $state('');
  let about = $state('');
  let log = $state<Entry[]>([]);

  const person = $derived(session.profile?.people.find((p) => p.id === about));
  const chart = $derived(person?.birthDate ? `Chart of the person asked about:\n${chartFacts(castJatakam(person.birthDate, person.birthTime, person.place), { gender: person.gender, timeKnown: person.timeKnown })}` : '');
  const facts = $derived.by(() => {
    if (!asked) return '';
    try {
      return askFacts(asked, { place, today });
    } catch {
      return `Today: ${today}. The panchangam could not be computed for ${place.name}.`;
    }
  });

  function send(text: string) {
    if (!text.trim()) return;
    let a: string;
    try {
      a = ask(text, { place, today });
    } catch {
      a = `I could not work that out for ${place.name}.`;
    }
    log = [{ q: text, a, by: 'Computed by this app' }, ...log];
    asked = text;
    question = '';
  }
</script>

<form class="flex gap-3" onsubmit={(e) => { e.preventDefault(); send(question); }}>
  <input bind:value={question} placeholder="Ask Vadyaar…" aria-label="Your question" />
  <button class="btn shrink-0">Ask</button>
  <span class="self-center"><Info title="Who answers" text="This app computes the answer; an AI you choose can add to it. Neither is a priest, so please confirm ritual decisions with your Vadyaar." /></span>
</form>
<div class="flex flex-wrap gap-2">
  {#each EXAMPLES as example}<button class="chip" onclick={() => send(example)}>{example}</button>{/each}
</div>

{#each log as entry}
  <section class="card">
    <p class="font-medium text-maroon">{entry.q}</p>
    <Markdown text={entry.a} />
    <p class="hint pt-2">{entry.by}</p>
  </section>
{/each}

{#if asked}
  <section class="card space-y-3">
    <h2>Ask your AI too</h2>
    <p class="hint">About: “{asked}”</p>
    {#if session.profile?.people.length}
      <label class="field"><span>Include someone’s chart</span>
        <select bind:value={about}>
          <option value="">No one</option>
          {#each session.profile.people.filter((x) => x.birthDate) as p}<option value={p.id}>{p.name}</option>{/each}
        </select>
      </label>
    {/if}
    <PromptRunner kind="ask" values={{ question: asked, facts, chart }} sendLabel="Send"
      onsend={() => {
        const q = asked;
        return (answer) => void (log = [{ q, a: answer.text, by: `AI answer (${answer.model}, ${answer.provider}). It can be wrong.` }, ...log]);
      }} />
  </section>
{/if}