<script lang="ts">
  import { tick } from 'svelte';
  import { familyEvents, longDate, toIcs, yearDays, yearEvents, yugaFor, type CalendarEvent, type Place, type YearDay } from '../engine';
  import DaySheet from '../calendar/DaySheet.svelte';
  import { byDate, groupOf, GROUPS, MONTH_NAMES, type Group } from '../calendar/entries';
  import MonthSheet from '../calendar/MonthSheet.svelte';
  import YearCover from '../calendar/YearCover.svelte';
  import { download } from '../format';
  import { session } from '../session.svelte';

  let { place, today }: { place: Place; today: string } = $props();
  // svelte-ignore state_referenced_locally
  let year = $state(Number(today.slice(0, 4)));
  // svelte-ignore state_referenced_locally
  let month = $state(Number(today.slice(5, 7)) - 1);
  // svelte-ignore state_referenced_locally
  let selected = $state(today);
  let view = $state<'month' | 'day' | 'list'>('month');
  let chosen = $state<Group[]>(['festival', 'holiday', 'family', 'moon']);
  let computed = $state<{ year: number; days: YearDay[]; events: CalendarEvent[] } | null>(null);
  let error = $state('');
  let printingYear = $state(false);

  $effect(() => {
    const [y, at, people, anniversaries] = [year, place, $state.snapshot(session.profile?.people ?? []), $state.snapshot(session.profile?.anniversaries ?? [])];
    computed = null;
    error = '';
    // Let "Calculating" paint before the year is computed.
    const timer = setTimeout(() => {
      try {
        const events = [...yearEvents(y, at), ...familyEvents(y, people, at, anniversaries)].sort((a, b) => a.date.localeCompare(b.date));
        computed = { year: y, days: yearDays(y, at), events };
      } catch (problem) {
        error = problem instanceof Error ? problem.message : 'Could not compute this year.';
      }
    }, 30);
    return () => clearTimeout(timer);
  });

  const shown = $derived((computed?.events ?? []).filter((e) => chosen.includes(groupOf(e))));
  const onDate = $derived(byDate(shown));
  const monthDays = (m: number) => computed!.days.filter((d) => Number(d.date.slice(5, 7)) === m + 1);
  /** The Tamil year turns in April, so a calendar month carries the name current at its end. */
  const nameAt = (m: number) => yugaFor(`${year}-${String(m + 1).padStart(2, '0')}-28`, place).samvatsara;
  const listed = $derived(shown.filter((e) => Number(e.date.slice(5, 7)) === month + 1));

  function step(by: number) {
    const next = month + by;
    month = (next + 12) % 12;
    if (next < 0) year--;
    else if (next > 11) year++;
  }

  function goTo(date: string) {
    if (!date) return;
    selected = date;
    year = Number(date.slice(0, 4));
    month = Number(date.slice(5, 7)) - 1;
  }

  function stepDay(by: number) {
    goTo(new Date(Date.parse(`${selected}T00:00:00Z`) + by * 86_400_000).toISOString().slice(0, 10));
  }

  function print(name: string) {
    const title = document.title;
    document.title = `Surya Vadyaar calendar ${name}`;
    window.addEventListener('afterprint', () => { document.title = title; printingYear = false; }, { once: true });
    window.print();
  }

  async function printYear() {
    printingYear = true;
    await tick();
    // The artwork must be ready before the print preview is drawn.
    await Promise.all([...document.querySelectorAll<HTMLImageElement>('.year-print img')].map((img) => img.decode().catch(() => undefined)));
    print(String(year));
  }
</script>

<div class="controls no-print">
  <div class="stepper flex items-center gap-1">
    <button class="btn-quiet" onclick={() => year--} aria-label="Previous year">«</button>
    <button class="btn-quiet" onclick={() => (view === 'day' ? stepDay(-1) : step(-1))} aria-label={view === 'day' ? 'Previous day' : 'Previous month'}>‹</button>
    {#if view === 'day'}
      <input type="date" class="!w-auto" aria-label="Date" bind:value={() => selected, goTo} />
    {:else}
      <select class="!w-auto" aria-label="Month" bind:value={month}>{#each MONTH_NAMES as name, i}<option value={i}>{name} {year}</option>{/each}</select>
    {/if}
    <button class="btn-quiet" onclick={() => (view === 'day' ? stepDay(1) : step(1))} aria-label={view === 'day' ? 'Next day' : 'Next month'}>›</button>
    <button class="btn-quiet" onclick={() => year++} aria-label="Next year">»</button>
  </div>
  <div class="flex gap-2" role="group" aria-label="View">
    {#each [['month', 'Month'], ['day', 'Day sheet'], ['list', 'List']] as const as [id, label]}
      <button class={view === id ? 'btn' : 'btn-quiet'} aria-pressed={view === id} onclick={() => (view = id)}>{label}</button>
    {/each}
  </div>
</div>

<div class="no-print flex flex-wrap gap-2">
  {#each GROUPS as [group, label]}
    <label class="chip"><input type="checkbox" value={group} bind:group={chosen} class="sr-only" />{label}</label>
  {/each}
</div>

{#if error}<p class="text-vermilion">{error}</p>
{:else if !computed || computed.year !== year}<p class="hint">Calculating {year}…</p>
{:else}
  <div class="no-print flex flex-wrap items-center gap-3">
    <button class="btn" onclick={printYear}>Print the whole year</button>
    <button class="btn-quiet" onclick={() => print(view === 'day' ? selected : `${MONTH_NAMES[month]} ${year}`)}>Print this {view === 'day' ? 'day' : 'month'}</button>
    <button class="btn-quiet" disabled={!shown.length} onclick={() => download(`surya-vadyaar-${year}.ics`, toIcs(shown, `SURYA VADYAAR ${year}`), 'text/calendar')}>Save as .ics</button>
  </div>
  {#if !session.profile}<p class="hint no-print"><a class="text-maroon underline" href="#/profile">Open a profile or import your family tree</a> to see family days.</p>{/if}

  <div class:screen-only={printingYear}>
    {#if view === 'day'}
      <DaySheet date={selected} {place} events={onDate.get(selected) ?? []} />
    {:else if view === 'list'}
      <h2>{MONTH_NAMES[month]} {year}</h2>
      <ul class="card divide-y divide-line">
        {#each listed as event}
          <li class="py-2"><strong>{event.name}</strong><span class="block">{longDate(event.date)}</span><span class="hint">{event.detail}</span></li>
        {:else}<li class="py-2 hint">Nothing this month for the chosen kinds.</li>{/each}
      </ul>
    {:else}
      <div class="month-page">
        <MonthSheet {year} {month} days={monthDays(month)} events={onDate} samvatsara={nameAt(month)} {today} {selected} onpick={(date) => (selected = date)} />
      </div>
      {#if selected.startsWith(`${year}-${String(month + 1).padStart(2, '0')}`)}
        <section class="no-print space-y-2">
          <button class="btn-quiet" onclick={() => (view = 'day')}>Open the day sheet for {longDate(selected)}</button>
          {#if onDate.get(selected)}
            <ul class="card divide-y divide-line">
              {#each onDate.get(selected) ?? [] as event}<li class="py-2"><strong>{event.name}</strong><span class="block hint">{event.detail}</span></li>{/each}
            </ul>
          {/if}
        </section>
      {/if}
    {/if}
  </div>

  {#if printingYear}
    <div class="year-print print-only">
      <YearCover {year} {place} samvatsara="{nameAt(0)} – {nameAt(11)}" family={shown.filter((e) => groupOf(e) === 'family')} />
      {#each MONTH_NAMES as _, m}
        <div class="month-page"><MonthSheet {year} month={m} days={monthDays(m)} events={onDate} samvatsara={nameAt(m)} /></div>
      {/each}
    </div>
  {/if}
{/if}

<style>
  .controls { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0.75rem; }
  .stepper { max-width: 100%; }
  .stepper button { flex: none; padding-inline: 0.75rem; }
  .stepper select, .stepper input { min-width: 0; flex: 0 1 auto; }
  @media print {
    .screen-only { display: none; }
    .month-page { page: calendar; break-after: page; break-inside: avoid; }
    .month-page:last-child { break-after: auto; }
    .year-print { page: calendar; }
  }
  @page calendar { size: A4 landscape; margin: 8mm; }
</style>
