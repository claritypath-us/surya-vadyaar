<script module lang="ts">
  // The app remounts its pages when the open profile changes; the outcome must survive that.
  const outcome = $state({ message: '' });
</script>

<script lang="ts">
  import { onMount } from 'svelte';
  import type { KulaTree } from './engine';
  import Info from './Info.svelte';
  import { clearHandoff, focusPerson, mergeTree, readTree, takeHandoff, type Handoff } from './kula-import';
  import { addProfile, change, session } from './session.svelte';

  let handoff = $state<Handoff | null>(null);

  onMount(() => {
    takeHandoff().then((found) => (handoff = found));
  });

  const added = (tree: KulaTree) => `${tree.members.length} people from “${tree.title}” are in your profile.`;

  async function bring(tree: KulaTree, intoOpen: boolean) {
    try {
      if (intoOpen && session.profile) await change(session.profile.id, (p) => Object.assign(p, mergeTree($state.snapshot(p), tree)));
      else await addProfile(mergeTree(null, tree));
      outcome.message = added(tree);
      return true;
    } catch {
      outcome.message = 'This browser would not save the tree.';
      return false;
    }
  }

  async function accept(intoOpen: boolean) {
    if (!handoff) return;
    const { tree, focus } = handoff;
    if (!(await bring(tree, intoOpen))) return;
    clearHandoff();
    handoff = null;
    if (focus) {
      focusPerson(focus);
      location.hash = '#/jatakam';
    }
  }

  function discard() {
    clearHandoff();
    handoff = null;
  }

  async function load(event: Event) {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    try {
      await bring(await readTree(JSON.parse(await file.text())), true);
    } catch (problem) {
      outcome.message = problem instanceof Error && problem.message.includes('KULA') ? problem.message : 'That file could not be read as a KULA tree.';
    } finally {
      input.value = '';
    }
  }
</script>

{#if handoff}
  <section class="card space-y-3 !border-saffron">
    <h2>From KULA</h2>
    <p>“{handoff.tree.title}” has {handoff.tree.members.length} people. Keep them in this browser?</p>
    <div class="flex flex-wrap gap-3">
      {#if session.profile}<button class="btn" onclick={() => accept(true)}>Add to {session.profile.name}</button>{/if}
      <button class={session.profile ? 'btn-quiet' : 'btn'} onclick={() => accept(false)}>New profile</button>
      <button class="btn-quiet" onclick={discard}>No thanks</button>
    </div>
  </section>
{/if}
<section class="card space-y-3">
  <h2>Import a family tree <Info title="KULA trees" text="Choose a .kula file to bring in names, dates, Vedic roots and anniversaries. It is read in this browser and nothing is uploaded. Importing again updates the same people." /></h2>
  <label class="field"><span>KULA file</span><input type="file" accept=".kula,application/json" onchange={load} /></label>
  {#if outcome.message}<p role="status">{outcome.message}</p>{/if}
</section>
