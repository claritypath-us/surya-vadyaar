<script lang="ts">
  import { castJatakam, emptyRoots, longDate, memberEvents, RASHIS, ROOT_FIELDS, type Place } from '../engine';
  import type { Person } from '../db';
  import Info from '../Info.svelte';
  import ProfilePicker from '../ProfilePicker.svelte';
  import { change, session } from '../session.svelte';
  import Chart from '../Chart.svelte';
  import GrahaInfo from '../GrahaInfo.svelte';
  import Term from '../Term.svelte';
  import PlacePicker from '../PlacePicker.svelte';
  import ReadingCard from '../ReadingCard.svelte';
  import RootsList from '../RootsList.svelte';
  import { takeFocus } from '../kula-import';

  let { place, today }: { place: Place; today: string } = $props();
  const people = $derived([...(session.profile?.people ?? [])].sort((a, b) => a.name.localeCompare(b.name)));

  const blank = () => ({ ...emptyRoots(), id: '', name: '', gender: '', birthDate: '', birthTime: '', timeKnown: true, deathDate: '', deathTime: '', deceased: false });
  let selected = $state(takeFocus());
  let form = $state(blank());
  let birthPlace = $state<Place | null>(null);
  let editing = $state(false);
  let error = $state('');

  const person = $derived(people.find((p) => p.id === selected));
  const chart = $derived(person?.birthDate ? castJatakam(person.birthDate, person.birthTime, person.place) : null);
  /** This year's days that are still to come, else next year's. */
  const yearly = $derived.by(() => {
    if (!person) return [];
    const who = $state.snapshot(person);
    const year = Number(today.slice(0, 4));
    const found = [year, year + 1].flatMap((y) => memberEvents(who, y, place)).filter((e) => e.date >= today);
    return found.filter((e, i) => found.findIndex((o) => o.kind === e.kind) === i).sort((a, b) => a.date.localeCompare(b.date));
  });

  /** Copy the lineage of another family member into the form. */
  function copyRoots(event: Event) {
    const from = people.find((p) => p.id === (event.currentTarget as HTMLSelectElement).value);
    if (from) for (const field of ROOT_FIELDS) form[field.key] = from[field.key];
  }

  function edit(p?: Person) {
    form = p ? { ...blank(), ...p, birthTime: p.timeKnown ? p.birthTime : '', deceased: p.deceased || Boolean(p.deathDate) } : blank();
    birthPlace = p && p.placeKnown !== false ? p.place : null;
    error = '';
    editing = true;
  }

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    if (form.birthDate && !birthPlace) { error = 'Choose the place of birth from the list.'; return; }
    if (!form.birthDate && !(form.deceased && form.deathDate)) { error = 'Give a date of birth, or the date of passing.'; return; }
    const timeKnown = form.timeKnown && Boolean(form.birthTime);
    const saved: Person = {
      ...$state.snapshot(form), id: form.id || crypto.randomUUID(), timeKnown, birthTime: timeKnown ? form.birthTime : '12:00',
      deathDate: form.deceased ? form.deathDate : '', deathTime: form.deceased ? form.deathTime : '',
      place: $state.snapshot(birthPlace) ?? place, placeKnown: Boolean(birthPlace),
    };
    try {
      await change(session.profile!.id, (p) => {
        // Keep what the form does not edit, such as recorded ritual dates.
        const old = p.people.find((x) => x.id === saved.id);
        p.people = [...p.people.filter((x) => x.id !== saved.id), { ...old, ...saved }];
      });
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
    <label class="field"><span>Date of birth</span><input type="date" bind:value={form.birthDate} required={!form.deceased} /></label>
    <label class="flex min-h-11 items-center gap-3"><input type="checkbox" class="!w-auto" bind:checked={form.timeKnown} /> I know the time of birth</label>
    {#if form.timeKnown}<label class="field"><span>Time of birth (local)</span><input type="time" bind:value={form.birthTime} required={Boolean(form.birthDate)} /></label>{/if}
    <PlacePicker bind:place={birthPlace} label="Place of birth" />
    <label class="flex min-h-11 items-center gap-3"><input type="checkbox" class="!w-auto" bind:checked={form.deceased} /> Has passed away</label>
    {#if form.deceased}
      <label class="field"><span>Date of passing (for the annual thithi)</span><input type="date" bind:value={form.deathDate} /></label>
      <label class="field"><span>Time of passing, if known</span><input type="time" bind:value={form.deathTime} /></label>
    {/if}
    <details open={ROOT_FIELDS.some((f) => form[f.key])}>
      <summary class="min-h-11 py-2 font-medium text-maroon">Vedic roots (optional)</summary>
      <div class="space-y-4 pt-2">
        {#if people.some((p) => p.id !== form.id && p.gotra)}
          <label class="field"><span>Same lineage as</span>
            <select onchange={copyRoots}><option value="">Choose to copy</option>{#each people.filter((p) => p.id !== form.id && p.gotra) as p}<option value={p.id}>{p.name}</option>{/each}</select>
          </label>
        {/if}
        {#each ROOT_FIELDS as field (field.key)}
          <label class="field"><span>{field.label}</span>
            <input bind:value={form[field.key]} list={field.suggestions.length ? `roots-${field.key}` : undefined} />
          </label>
          {#if field.suggestions.length}<datalist id="roots-{field.key}">{#each field.suggestions as value}<option {value}></option>{/each}</datalist>{/if}
        {/each}
        <p class="hint">The pravara follows from the gotra, so there is nothing to type for it.</p>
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

  {#if person}
    <div class="print-only letterhead">
      <img src="{import.meta.env.BASE_URL}brand/surya-vadyaar.png" alt="" />
      <div><p class="letterhead-name">SURYA VADYAAR</p><p>BY CLARITYPATH</p></div>
      <img src="{import.meta.env.BASE_URL}brand/claritypath-emblem.png" alt="ClarityPath" />
    </div>

    <section class="hero">
      <p class="text-sm tracking-widest text-sandal uppercase">Jatakam</p>
      <h2>{person.name}</h2>
      {#if person.birthDate}<p>{longDate(person.birthDate)}{person.timeKnown ? `, ${person.birthTime}` : ''}<br />{person.placeKnown === false ? 'Birthplace not known' : person.place.name}</p>{/if}
      {#if person.deathDate}<p>Passed away {longDate(person.deathDate)}</p>{/if}
      {#if chart}<div class="grid grid-cols-2 gap-2 pt-3 sm:grid-cols-3 print:grid-cols-5">
        {#each [['Nakshatra', chart.nakshatra, 'nakshatra'], ['Pada', String(chart.pada), 'pada'], ['Rashi', chart.rashi, 'rashi'], ['Lagna', person.timeKnown ? RASHIS[chart.lagna.rashi] : 'Unknown', 'lagna'], ['Tithi', chart.tithi, 'tithi']] as [label, value, term]}
          <div class="tile"><span>{label} <Term id={term!} /></span><strong>{value}</strong></div>
        {/each}
      </div>{/if}
    </section>
    {#if chart && person.placeKnown === false}<p class="hint">Birthplace not recognised, so {person.place.name} is assumed. Edit to choose it.</p>{/if}
    {#if chart && !person.timeKnown}<p class="hint">Birth time unknown: noon assumed <Info title="Unknown birth time" text="Noon is assumed and the lagna is hidden. The star or rashi may be off by one." /></p>{/if}

    <div class="no-print flex flex-wrap gap-3">
      <button class="btn" onclick={() => print(person)}>Print or save as PDF</button>
      <button class="btn-quiet" onclick={() => edit(person)}>Edit</button>
      <button class="btn-quiet" onclick={() => remove(person)}>Delete</button>
    </div>

    {#if chart}
    <section class="card report space-y-4">
      <h2 class="report-title">The chart <Term id="chart" /></h2>
      <Chart {chart} showLagna={person.timeKnown} name={person.name} />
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
    {/if}

    <section class="card report">
      <h2 class="report-title">Vedic roots {#if !person.gotra && !person.veda}<Info title="Vedic roots" text="Edit this person and add the family gotra and Veda to see the pravara." />{/if}</h2>
      <RootsList roots={person} />
      {#each yearly as event}<p class="pt-3"><strong>{event.name}</strong>: {longDate(event.date)}<span class="hint block">{event.detail}, reckoned for {person.ritual?.place?.name ?? place.name}</span></p>{/each}
    </section>

    {#if chart}<ReadingCard {person} {chart} />{/if}
    <p class="print-only hint">Drik ganita, Lahiri ayanamsha. claritypath.us/surya-vadyaar</p>
  {/if}
{/if}
