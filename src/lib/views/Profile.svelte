<script lang="ts">
  import { exportProfile } from '../backup';
  import { eraseAll } from '../db';
  import { parseTemplates, parseTimeline } from '../engine';
  import { download } from '../format';
  import Info from '../Info.svelte';
  import KulaImport from '../KulaImport.svelte';
  import ProfilePicker from '../ProfilePicker.svelte';
  import ProviderSettings from '../ProviderSettings.svelte';
  import { change, deleteOpenProfile, openProfile, session } from '../session.svelte';
  import YamlEditor from '../YamlEditor.svelte';

  const TEMPLATE_EXAMPLE = `- id: nakshatra
  name: My nakshatra story
  for: jatakam        # jatakam or ask
  system: You are a storyteller who knows jyotisha.
  prompt: |
    Tell me the story of my birth star.

    {chart}
`;
  const EVENT_EXAMPLE = `events:
  - { name: Our family moved to Thanjavur, kind: family, ce: 1890 }
  - { name: Grandparents' wedding, kind: family, date: '1955-06-12' }
`;

  let includeKeys = $state(true);
  let passphrase = $state('');
  let message = $state('');
  const hasKeys = $derived(session.profile?.providers.some((p) => p.apiKey) ?? false);

  async function save() {
    if (!session.profile) return;
    try {
      const file = await exportProfile($state.snapshot(session.profile), { includeKeys, passphrase });
      const slug = session.profile.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'profile';
      download(`surya-vadyaar-${slug}.json`, file, 'application/json');
      message = 'Exported.';
    } catch {
      message = 'The file could not be written.';
    }
  }

  async function remove() {
    if (session.profile && confirm(`Delete the profile “${session.profile.name}”, its people and keys from this device?`)) await deleteOpenProfile();
  }

  async function erase() {
    if (!confirm('Delete every profile and setting from this device?')) return;
    await eraseAll();
    await openProfile('');
    message = 'Everything was deleted from this device.';
  }
</script>

{#if !session.profile}
  <ProfilePicker />
{:else}
  <section class="card space-y-4">
    <h2>Profile <Info title="Privacy and method">
      <span class="block">Everything stays in this browser, except an AI prompt you send, which goes to your provider exactly as shown.</span>
      <span class="mt-2 block">Drik ganita with the Lahiri ayanamsha. City data from GeoNames (CC BY 4.0). Astronomy by astronomy-engine (MIT).</span>
    </Info></h2>
    <label class="field"><span>Profile name</span>
      <input value={session.profile.name} onchange={(e) => { const name = e.currentTarget.value.trim(); if (name) change(session.profile!.id, (p) => (p.name = name)); }} />
    </label>
    <p class="hint">{session.profile.people.length} people · {session.profile.providers.length} AI providers</p>
    <button class="btn-quiet" onclick={() => openProfile('')}>Close or switch profile</button>
  </section>

  <section class="card space-y-4">
    <h2>Export <Info title="Export" text="One file with your people, readings, templates, events and providers. Keep it safe: it holds birth details. Clearing the browser removes the profile, so keep a copy." /></h2>
    {#if hasKeys}<label class="flex min-h-11 items-center gap-3"><input type="checkbox" class="!w-auto" bind:checked={includeKeys} /> Include my API keys</label>{/if}
    <label class="field"><span>Passphrase to lock the file (recommended)</span><input type="password" bind:value={passphrase} autocomplete="new-password" /></label>
    {#if hasKeys && includeKeys && !passphrase}<p class="text-vermilion">Without a passphrase, anyone with the file can read and use your keys.</p>{/if}
    <button class="btn" onclick={save}>Export profile</button>
  </section>

  <ProviderSettings />

  <YamlEditor title="My prompt templates" hint="Your own styles, added to the built-in ones. {'{chart}'} stands for the chart; Ask templates can use {'{question}'} and {'{facts}'}. A template with a built-in id replaces it."
    value={session.profile.templatesYaml} example={TEMPLATE_EXAMPLE} check={parseTemplates}
    onsave={(text) => change(session.profile!.id, (p) => (p.templatesYaml = text))} />
  <YamlEditor title="My timeline events" hint="Events added to the Timeline. Give each one ago, ahead, bce, ce, date or kalpaYear."
    value={session.profile.eventsYaml} example={EVENT_EXAMPLE} check={(text) => void parseTimeline(text, 2000)}
    onsave={(text) => change(session.profile!.id, (p) => (p.eventsYaml = text))} />

  <section class="card space-y-3">
    <h2>Remove</h2>
    <button class="btn-quiet" onclick={remove}>Delete this profile</button>
    <button class="btn-quiet" onclick={erase}>Delete everything</button>
  </section>
{/if}
<KulaImport />
{#if message}<p role="status">{message}</p>{/if}
<p class="hint">City data from <a class="underline" href="https://www.geonames.org/">GeoNames</a> (CC BY 4.0).</p>
