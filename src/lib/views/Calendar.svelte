<script lang="ts">
  import { tick } from 'svelte';
  import { familyEvents, longDate, toIcs, yearDays, yearEvents, yugaFor, type CalendarEvent, type Place, type YearDay } from '../engine';
  import DaySheet from '../calendar/DaySheet.svelte';
  import { byDate, groupOf, MONTH_NAMES } from '../calendar/entries';
  import MonthSheet from '../calendar/MonthSheet.svelte';
  import YearCover from '../calendar/YearCover.svelte';
  import { download } from '../format';
  import { session } from '../session.svelte';

  let { place, today, onplace }: { place: Place; today: string; onplace: () => void } = $props();
  // svelte-ignore state_referenced_locally
  let year = $state(Number(today.slice(0, 4)));
  // svelte-ignore state_referenced_locally
  let month = $state(Number(today.slice(5, 7)) - 1);
  // svelte-ignore state_referenced_locally
  let selected = $state(today);
  let view = $state<'day' | 'month' | 'list'>('day');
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

  // Another year's events are dropped while the chosen year is being computed.
  const shown = $derived(computed?.year === year ? computed.events : []);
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

<div class="no-print mx-auto max-w-md space-y-2">
  <div class="flex items-center gap-2">
    <div class="seg flex-1" role="group" aria-label="View">
      {#each [['day', 'Day'], ['month', 'Month'], ['list', 'List']] as const as [id, label]}
        <button type="button" class:seg-on={view === id} aria-pressed={view === id} onclick={() => (view = id)}>{label}</button>
      {/each}
    </div>
    <button class="btn-quiet shrink-0 !px-3" onclick={() => goTo(today)}>Today</button>
  </div>
  <div class="stepper flex items-center gap-2">
    <button class="btn-quiet" onclick={() => (view === 'day' ? stepDay(-1) : step(-1))} aria-label={view === 'day' ? 'Previous day' : 'Previous month'}>‹</button>
    {#if view === 'day'}
      <input type="date" aria-label="Date" bind:value={() => selected, goTo} />
    {:else}
      <select aria-label="Month" bind:value={month}>{#each MONTH_NAMES as name, i}<option value={i}>{name}</option>{/each}</select>
      <select aria-label="Year" bind:value={year}>{#each { length: 7 } as _, i}<option value={year - 3 + i}>{year - 3 + i}</option>{/each}</select>
    {/if}
    <button class="btn-quiet" onclick={() => (view === 'day' ? stepDay(1) : step(1))} aria-label={view === 'day' ? 'Next day' : 'Next month'}>›</button>
  </div>
</div>

{#if error}<p class="text-vermilion">{error}</p>{/if}

<div class:screen-only={printingYear}>
  {#if view === 'day'}
    <DaySheet date={selected} {place} events={onDate.get(selected) ?? []} {onplace} />
  {:else if !computed || computed.year !== year}
    {#if !error}<p class="hint">Calculating {year}…</p>{/if}
  {:else if view === 'list'}
    <ul class="card divide-y divide-line">
      {#each listed as event}
        <li class="py-2"><strong>{event.name}</strong><span class="block">{longDate(event.date)}</span><span class="hint">{event.detail}</span></li>
      {:else}<li class="py-2 hint">Nothing this month.</li>{/each}
    </ul>
  {:else}
    <div class="month-page">
      <MonthSheet {year} {month} days={monthDays(month)} events={onDate} samvatsara={nameAt(month)} {today} {selected} onpick={(date) => (selected = date)} />
    </div>
    {#if selected.startsWith(`${year}-${String(month + 1).padStart(2, '0')}`)}
      <section class="no-print mt-3 space-y-2">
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

{#if computed?.year === year}
  <div class="no-print flex flex-wrap justify-center gap-2">
    <button class="btn-quiet" onclick={() => print(view === 'day' ? selected : `${MONTH_NAMES[month]} ${year}`)}>Print this {view === 'day' ? 'day' : 'month'}</button>
    <button class="btn-quiet" onclick={printYear}>Print {year}</button>
    <button class="btn-quiet" onclick={() => download(`surya-vadyaar-${year}.ics`, toIcs(shown, `SURYA VADYAAR ${year}`), 'text/calendar')}>Save {year} as .ics</button>
  </div>
{/if}

{#if printingYear && computed}
  <div class="year-print print-only">
    <YearCover {year} {place} samvatsara="{nameAt(0)} – {nameAt(11)}" family={shown.filter((e) => groupOf(e) === 'family')} />
    {#each MONTH_NAMES as _, m}
      <div class="month-page"><MonthSheet {year} month={m} days={monthDays(m)} events={onDate} samvatsara={nameAt(m)} /></div>
    {/each}
  </div>
{/if}

<style>
  .stepper button { flex: none; padding-inline: 0.75rem; }
  .stepper select, .stepper input { min-width: 0; flex: 1 1 0; }
  @media print {
    .screen-only { display: none; }
    .month-page { page: calendar; break-after: page; break-inside: avoid; }
    .month-page:last-child { break-after: auto; }
    .year-print { page: calendar; }
  }
  @page calendar { size: A4 landscape; margin: 8mm; }
</style>
