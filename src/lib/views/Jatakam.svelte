<script lang="ts">
  import { castJatakam, janmaNakshatraDay, longDate, RASHIS, shraddhaDay, type Place } from '../engine';
  import type { Person } from '../db';
  import Info from '../Info.svelte';
  import ProfilePicker from '../ProfilePicker.svelte';
  import { change, session } from '../session.svelte';
  import Chart from '../Chart.svelte';
  import GrahaInfo from '../GrahaInfo.svelte';
  import Term from '../Term.svelte';
  import PlacePicker from '../PlacePicker.svelte';
  import ReadingCard from '../ReadingCard.svelte';
  import vedic from '../../data/vedic.json';

  let { place, today }: { place: Place; today: string } = $props();
  const people = $derived([...(session.profile?.people ?? [])].sort((a, b) => a.name.localeCompare(b.name)));

  const blank = () => ({ id: '', name: '', gender: '', birthDate: '', birthTime: '', timeKnown: true, gotra: '', veda: '', sutra: '', kulaDevata: '', deathDate: '' });
  let selected = $state('');
  let form = $state(blank());
  let birthPlace = $state<Place | null>(null);
  let editing = $state(false);
  let error = $state('');

  const person = $derived(people.find((p) => p.id === selected));
  const chart = $derived(person ? castJatakam(person.birthDate, person.birthTime, person.place) : null);
  const plain = (s: string) => s.toLowerCase().replace(/[^a-z]/g, '').replace(/gotra$/, '');
  const gotra = $derived(person?.gotra ? Object.entries(vedic.gotras).find(([key, g]) => [key, g.display, ...g.aliases].map(plain).includes(plain(person.gotra)))?.[1] : undefined);
  const yearly = $derived.by(() => {
    if (!person) return [];
    const year = Number(today.slice(0, 4));
    const next = (find: (y: number) => ReturnType<typeof shraddhaDay>) => {
      const first = find(year);
      return first && first.date >= today ? first : find(year + 1);
    };
    return [
      person.deathDate
        ? next((y) => shraddhaDay(person.name, { date: person.deathDate }, place, y, place))
        : next((y) => janmaNakshatraDay(person.name, { date: person.birthDate, time: person.birthTime }, person.place, y, place)),
    ].filter((e) => e !== null);
  });

  function edit(p?: Person) {
    form = p ? { ...blank(), ...p } : blank();
    birthPlace = p?.place ?? null;
    error = '';
    editing = true;
  }

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    if (!birthPlace) { error = 'Choose the place of birth from the list.'; return; }
    const saved: Person = { ...$state.snapshot(form), id: form.id || crypto.randomUUID(), birthTime: form.timeKnown ? form.birthTime : '12:00', place: $state.snapshot(birthPlace) };
    try {
      await change(session.profile!.id, (p) => (p.people = [...p.people.filter((x) => x.id !== saved.id), saved]));
      selected = saved.id;
      editing = false;
    } catch {
      error = 'This browser would not save the person.';
    }
  }

  async function remove(who: Person) {
    if (!confirm(`Delete ${who.name} from this profile?`)) return;
    selected = '';
    await change(session.profile!.id, (p) => {
      p.people = p.people.filter((x) => x.id !== who.id);
      delete p.readings[who.id];
    });
  }

  /** Print the report; the page title becomes the suggested PDF file name. */
  function print(who: Person) {
    const title = document.title;
    document.title = `Jatakam - ${who.name}`;
    window.addEventListener('afterprint', () => (document.title = title), { once: true });
    window.print();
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
{:else if !session.profile}
  <ProfilePicker />
{:else}
  <div class="no-print flex gap-3">
    <select bind:value={selected} aria-label="Person">
      <option value="">{people.length ? 'Choose a person' : 'No one added yet'}</option>
      {#each people as p}<option value={p.id}>{p.name}</option>{/each}
    </select>
    <button class="btn shrink-0" onclick={() => edit()}>Add</button>
  </div>

  {#if person && chart}
    <div class="print-only letterhead">
      <img src="{import.meta.env.BASE_URL}brand/surya-vadyaar.png" alt="" />
      <div><p class="letterhead-name">SURYA VADYAAR</p><p>BY CLARITYPATH</p></div>
      <img src="{import.meta.env.BASE_URL}brand/claritypath-emblem.png" alt="ClarityPath" />
    </div>

    <section class="hero">
      <p class="text-sm tracking-widest text-sandal uppercase">Jatakam</p>
      <h2>{person.name}</h2>
      <p>{longDate(person.birthDate)}{person.timeKnown ? `, ${person.birthTime}` : ''}<br />{person.place.name}</p>
      <div class="grid grid-cols-2 gap-2 pt-3 sm:grid-cols-3 print:grid-cols-5">
        {#each [['Nakshatra', chart.nakshatra, 'nakshatra'], ['Pada', String(chart.pada), 'pada'], ['Rashi', chart.rashi, 'rashi'], ['Lagna', person.timeKnown ? RASHIS[chart.lagna.rashi] : 'Unknown', 'lagna'], ['Tithi', chart.tithi, 'tithi']] as [label, value, term]}
          <div class="tile"><span>{label} <Term id={term!} /></span><strong>{value}</strong></div>
        {/each}
      </div>
    </section>
    {#if !person.timeKnown}<p class="hint">Birth time unknown: noon assumed <Info title="Unknown birth time" text="Noon is assumed and the lagna is hidden. The star or rashi may be off by one." /></p>{/if}

    <div class="no-print flex flex-wrap gap-3">
      <button class="btn" onclick={() => print(person)}>Print or save as PDF</button>
      <button class="btn-quiet" onclick={() => edit(person)}>Edit</button>
      <button class="btn-quiet" onclick={() => remove(person)}>Delete</button>
    </div>

    <section class="card report space-y-4">
      <h2 class="report-title">The chart <Term id="chart" /></h2>
      <Chart {chart} showLagna={person.timeKnown} />
      <dl>
        <div class="row"><dt>Star in Tamil</dt><dd>{chart.nakshatraTamil}</dd></div>
        <div class="row"><dt>Vara <Term id="vara" /></dt><dd>{chart.vara}</dd></div>
        <div class="row"><dt>Tamil date <Term id="tamilDate" /></dt><dd>{chart.tamilMonth} {chart.tamilDay}</dd></div>
      </dl>
      <table class="grahas w-full text-left text-sm">
        <thead><tr><th>Graha <Term id="graha" /></th><th>Rashi</th><th>Degree</th><th>Nakshatra</th></tr></thead>
        <tbody>
          {#each chart.grahas as g}
            <tr><td><span class="flex items-center gap-2"><GrahaInfo graha={g} size={30} />{g.name}{g.retrograde ? ' (R)' : ''}</span></td><td>{RASHIS[g.rashi]}</td><td>{g.degree.toFixed(1)}°</td><td>{g.nakshatra} {g.pada}</td></tr>
          {/each}
        </tbody>
      </table>
    </section>

    <section class="card report">
      <h2 class="report-title">Vedic roots {#if !person.gotra && !person.veda}<Info title="Vedic roots" text="Edit this person and add the family gotra and Veda to see the pravara." />{/if}</h2>
      {#if person.gotra || person.veda || person.sutra || person.kulaDevata}
        <dl>
          {#if person.gotra}<div class="row"><dt>Gotra <Term id="gotra" /></dt><dd>{gotra?.display ?? person.gotra}</dd></div>{/if}
          {#if gotra}<div class="row"><dt>Pravara <Term id="pravara" /></dt><dd>{gotra.pravara.join(', ')} ({gotra.type})</dd></div>{/if}
          {#if person.veda}<div class="row"><dt>Veda <Term id="veda" /></dt><dd>{person.veda}</dd></div>{/if}
          {#if person.sutra}<div class="row"><dt>Sutra <Term id="sutra" /></dt><dd>{person.sutra}</dd></div>{/if}
          {#if person.kulaDevata}<div class="row"><dt>Kula devata <Term id="kulaDevata" /></dt><dd>{person.kulaDevata}</dd></div>{/if}
        </dl>
      {/if}
      {#each yearly as event}<p class="pt-3"><strong>{event.name}</strong>: {longDate(event.date)}<span class="hint block">{event.detail}, reckoned for {place.name}</span></p>{/each}
    </section>

    <ReadingCard {person} {chart} />
    <p class="print-only hint">Drik ganita, Lahiri ayanamsha. claritypath.us/surya-vadyaar</p>
  {/if}
{/if}
