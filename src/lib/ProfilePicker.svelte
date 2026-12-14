<script lang="ts">
  import { importProfile, keepKeys, PassphraseNeeded } from './backup';
  import { getProfile, newProfile } from './db';
  import Info from './Info.svelte';
  import { addProfile, openProfile, session } from './session.svelte';

  let name = $state('');
  let passphrase = $state('');
  let message = $state('');

  async function create(event: SubmitEvent) {
    event.preventDefault();
    await addProfile(newProfile(name.trim()));
    name = '';
  }

  async function load(event: Event) {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    try {
      let incoming = await importProfile(await file.text(), passphrase);
      const existing = await getProfile(incoming.id);
      if (existing) {
        if (!confirm(`Replace the profile “${existing.name}” on this device with the file?`)) return;
        incoming = keepKeys(incoming, existing);
      }
      await addProfile(incoming);
      passphrase = '';
      message = '';
    } catch (problem) {
      message = problem instanceof PassphraseNeeded ? problem.message : problem instanceof Error ? problem.message : 'That file could not be read.';
    } finally {
      input.value = '';
    }
  }
</script>

<section class="card space-y-4">
  <h2>{session.list.length ? 'Open a profile' : 'Create your profile'} <Info title="Profiles" text="A profile holds your family members and, if you want AI answers, your own provider and key. It stays in this browser and can be exported." /></h2>
  {#if session.list.length}
    <div class="flex flex-wrap gap-2">
      {#each session.list as p}<button class="btn" onclick={() => openProfile(p.id)}>{p.name}</button>{/each}
    </div>
  {/if}
  <form class="flex gap-3" onsubmit={create}>
    <input bind:value={name} required aria-label="New profile name" placeholder="New profile name" />
    <button class="btn-quiet shrink-0">Create</button>
  </form>
  <details>
    <summary class="min-h-11 py-2 text-maroon">Import a profile file</summary>
    <div class="space-y-3 pt-2">
      <label class="field"><span>Passphrase, if the file is locked</span><input type="password" bind:value={passphrase} autocomplete="off" /></label>
      <label class="field"><span>File</span><input type="file" accept="application/json,.json" onchange={load} /></label>
    </div>
  </details>
  {#if message}<p class="text-vermilion" role="alert">{message}</p>{/if}
</section>
