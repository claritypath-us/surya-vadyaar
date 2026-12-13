<script lang="ts">
  import { castJatakam, janmaNakshatraDay, longDate, RASHIS, shraddhaDay, type Place } from '../engine';
  import { deleteProfile, saveProfile, type Profile } from '../db';
  import Chart from '../Chart.svelte';
  import PlacePicker from '../PlacePicker.svelte';
  import ReadingCard from '../ReadingCard.svelte';
  import vedic from '../../data/vedic.json';

  let { profiles, place, today, onchange }: { profiles: Profile[]; place: Place; today: string; onchange: () => Promise<void> } = $props();

  const blank = () => ({ id: '', name: '', gender: '', birthDate: '', birthTime: '', timeKnown: true, gotra: '', veda: '', sutra: '', kulaDevata: '', deathDate: '' });
  let selected = $state('');
  let form = $state(blank());
  let birthPlace = $state<Place | null>(null);
  let editing = $state(false);
  let error = $state('');

  const profile = $derived(profiles.find((p) => p.id === selected));
  const chart = $derived(profile ? castJatakam(profile.birthDate, profile.birthTime, profile.place) : null);
  const plain = (s: string) => s.toLowerCase().replace(/[^a-z]/g, '').replace(/gotra$/, '');
  const gotra = $derived(profile?.gotra ? Object.entries(vedic.gotras).find(([key, g]) => [key, g.display, ...g.aliases].map(plain).includes(plain(profile.gotra)))?.[1] : undefined);
  const yearly = $derived.by(() => {
    if (!profile) return [];
    const year = Number(today.slice(0, 4));
    const next = (find: (y: number) => ReturnType<typeof shraddhaDay>) => {
      const first = find(year);
      return first && first.date >= today ? first : find(year + 1);
    };
    return [
      profile.deathDate
        ? next((y) => shraddhaDay(profile.name, { date: profile.deathDate }, place, y, place))
        : next((y) => janmaNakshatraDay(profile.name, { date: profile.birthDate, time: profile.birthTime }, profile.place, y, place)),
    ].filter((e) => e !== null);
  });

  function edit(p?: Profile) {
    form = p ? { ...blank(), ...p } : blank();
    birthPlace = p?.place ?? null;
    error = '';
    editing = true;
  }

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    if (!birthPlace) { error = 'Choose the place of birth from the list.'; return; }
    const saved: Profile = { ...$state.snapshot(form), id: form.id || crypto.randomUUID(), birthTime: form.timeKnown ? form.birthTime : '12:00', place: $state.snapshot(birthPlace) };
    try {
      await saveProfile(saved);
      await onchange();
      selected = saved.id;
      editing = false;
    } catch {
      error = 'This browser would not save the profile.';
    }
  }

  async function remove(p: Profile) {
    if (!confirm(`Delete ${p.name} from this device?`)) return;
    await deleteProfile(p.id);
    selected = '';
    await onchange();
  }
</script>

{#if editing}
  <form class="card space-y-4" onsubmit={submit}>
    <h2>{form.id ? 'Edit person' : 'New person'}</h2>
    <label class="field"><span>Name</span><input bind:value={form.name} required /></label>
    <label class="field"><span>Gender</span>
      <select bind:value={form.gender}><option value="">Not stated</option><option>Female</option><option>Male</option><option>Other</option></select>
    </label>
    <label class="field"><span>Date of birth</span><input type="date" bind:value={form.birthDate} required /></label>
    <label class="flex min-h-11 items-center gap-3"><input type="checkbox" class="!w-auto" bind:checked={form.timeKnown} /> I know the time of birth</label>
    {#if form.timeKnown}<label class="field"><span>Time of birth (local)</span><input type="time" bind:value={form.birthTime} required /></label>{/if}
    <PlacePicker bind:place={birthPlace} label="Place of birth" />
    <details>
      <summary class="min-h-11 py-2 font-medium text-maroon">Family lineage (optional)</summary>
      <p class="hint">These are inherited. They cannot be worked out from a birth time.</p>
      <div class="space-y-4 pt-2">
        <label class="field"><span>Gotra</span><input bind:value={form.gotra} /></label>
        <label class="field"><span>Veda</span><input bind:value={form.veda} /></label>
        <label class="field"><span>Sutra</span><input bind:value={form.sutra} /></label>
        <label class="field"><span>Kula devata</span><input bind:value={form.kulaDevata} /></label>
        <label class="field"><span>Date of passing (for the annual thithi)</span><input type="date" bind:value={form.deathDate} /></label>
      </div>
    </details>
    {#if error}<p class="text-vermilion">{error}</p>{/if}
    <div class="flex gap-3"><button class="btn">Save</button><button type="button" class="btn-quiet" onclick={() => (editing = false)}>Cancel</button></div>
  </form>
{:else}
  <div class="flex gap-3">
    <select bind:value={selected} aria-label="Person">
      <option value="">{profiles.length ? 'Choose a person' : 'No one added yet'}</option>
      {#each profiles as p}<option value={p.id}>{p.name}</option>{/each}
    </select>
    <button class="btn shrink-0" onclick={() => edit()}>Add</button>
  </div>

  {#if profile && chart}
    <section class="card space-y-4">
      <h2>{profile.name}</h2>
      {#if !profile.timeKnown}<p class="hint">Birth time unknown: noon is assumed, the lagna is hidden, and the star or rashi may be off by one.</p>{/if}
      <dl>
        <div class="row"><dt>Nakshatra</dt><dd>{chart.nakshatra} ({chart.nakshatraTamil}), pada {chart.pada}</dd></div>
        <div class="row"><dt>Rashi</dt><dd>{chart.rashi}</dd></div>
        {#if profile.timeKnown}<div class="row"><dt>Lagna</dt><dd>{RASHIS[chart.lagna.rashi]}</dd></div>{/if}
        <div class="row"><dt>Tithi</dt><dd>{chart.tithi}</dd></div>
        <div class="row"><dt>Vara</dt><dd>{chart.vara}</dd></div>
        <div class="row"><dt>Tamil date</dt><dd>{chart.tamilMonth} {chart.tamilDay}</dd></div>
      </dl>
      <Chart {chart} showLagna={profile.timeKnown} />
      <table class="w-full text-left text-sm [&_td]:py-1 [&_td]:pr-2 [&_th]:pr-2">
        <thead><tr class="text-muted"><th>Graha</th><th>Rashi</th><th>Degree</th><th>Nakshatra</th></tr></thead>
        <tbody>
          {#each chart.grahas as g}
            <tr class="border-t border-line"><td>{g.name}{g.retrograde ? ' (R)' : ''}</td><td>{RASHIS[g.rashi]}</td><td>{g.degree.toFixed(1)}°</td><td>{g.nakshatra} {g.pada}</td></tr>
          {/each}
        </tbody>
      </table>
    </section>

    <ReadingCard {profile} {chart} />

    <section class="card">
      <h2>Vedic roots</h2>
      {#if profile.gotra || profile.veda || profile.sutra || profile.kulaDevata}
        <dl>
          {#if profile.gotra}<div class="row"><dt>Gotra</dt><dd>{gotra?.display ?? profile.gotra}</dd></div>{/if}
          {#if gotra}<div class="row"><dt>Pravara</dt><dd>{gotra.pravara.join(', ')} ({gotra.type})</dd></div>{/if}
          {#if profile.veda}<div class="row"><dt>Veda</dt><dd>{profile.veda}</dd></div>{/if}
          {#if profile.sutra}<div class="row"><dt>Sutra</dt><dd>{profile.sutra}</dd></div>{/if}
          {#if profile.kulaDevata}<div class="row"><dt>Kula devata</dt><dd>{profile.kulaDevata}</dd></div>{/if}
        </dl>
      {:else}
        <p class="hint">Add the family gotra and Veda to see the pravara.</p>
      {/if}
      {#each yearly as event}<p class="pt-3"><strong>{event.name}</strong>: {longDate(event.date)}<span class="hint block">{event.detail}, reckoned for {place.name}</span></p>{/each}
    </section>

    <div class="flex gap-3"><button class="btn-quiet" onclick={() => edit(profile)}>Edit</button><button class="btn-quiet" onclick={() => remove(profile)}>Delete</button></div>
  {/if}
{/if}
