<script lang="ts">
  import { eraseAll, isProfile, loadPlace, savePlace, saveProfile, type Backup, type Profile } from '../db';
  import { download } from '../format';
  import LlmSettings from '../LlmSettings.svelte';

  let { profiles, onchange }: { profiles: Profile[]; onchange: () => Promise<void> } = $props();
  let message = $state('');

  async function exportData() {
    const backup: Backup = { app: 'surya-vadyaar', version: 1, profiles: $state.snapshot(profiles), place: await loadPlace() };
    download('surya-vadyaar-backup.json', JSON.stringify(backup, null, 2), 'application/json');
  }

  async function importData(event: Event) {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    try {
      const backup = JSON.parse(await file.text()) as Backup;
      if (backup.app !== 'surya-vadyaar' || !Array.isArray(backup.profiles) || !backup.profiles.every(isProfile)) throw new Error('bad file');
      for (const p of backup.profiles) await saveProfile(p);
      if (backup.place) await savePlace(backup.place);
      await onchange();
      message = `Imported ${backup.profiles.length} people.`;
    } catch {
      message = 'That file is not a SURYA VADYAAR backup.';
    }
    input.value = '';
  }

  async function erase() {
    if (!confirm('Delete every person and setting from this device?')) return;
    await eraseAll();
    await onchange();
    message = 'Everything was deleted from this device.';
  }
</script>

<section class="card space-y-4">
  <h2>Your data</h2>
  <p>Everything you enter is kept in this browser's database. The one exception is an AI reading you ask for, which sends chart positions to the provider you choose.</p>
  <p class="hint">Clearing the browser's site data removes it, so keep a backup.</p>
  <button class="btn" onclick={exportData} disabled={!profiles.length}>Export backup</button>
  <label class="field"><span>Import a backup</span><input type="file" accept="application/json,.json" onchange={importData} /></label>
  <button class="btn-quiet" onclick={erase}>Delete everything</button>
  {#if message}<p>{message}</p>{/if}
</section>

<LlmSettings />

<section class="card">
  <h2>How this is calculated</h2>
  <p>Drik ganita with the Lahiri ayanamsha. Tamil solar months turn when the Sun changes sign before sunset. Lunar months run new moon to new moon.</p>
  <p class="hint">City data from <a class="underline" href="https://www.geonames.org/">GeoNames</a> (CC BY 4.0). Astronomy by astronomy-engine (MIT).</p>
</section>
