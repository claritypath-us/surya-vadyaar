<script lang="ts">
  import { janmaNakshatraDay, longDate, shraddhaDay, toIcs, yearEvents, type CalendarEvent, type EventKind, type Place } from '../engine';
  import { download } from '../format';
  import Info from '../Info.svelte';
  import { session } from '../session.svelte';

  let { place, today }: { place: Place; today: string } = $props();
  // svelte-ignore state_referenced_locally
  let year = $state(Number(today.slice(0, 4)));
  const KINDS: [EventKind, string][] = [['festival', 'Festivals'], ['amavasya', 'Amavasai'], ['purnima', 'Pournami'], ['ekadasi', 'Ekadasi'], ['pradosham', 'Pradosham'], ['janma', 'Birth stars'], ['shraddha', 'Annual thithi']];
  let chosen = $state<EventKind[]>(['festival', 'amavasya', 'janma', 'shraddha']);
  let events = $state<CalendarEvent[] | null>(null);
  let error = $state('');

  $effect(() => {
    const [y, at, people] = [year, place, $state.snapshot(session.profile?.people ?? [])];
    events = null;
    error = '';
    // Let "Calculating" paint before the year is computed.
    const timer = setTimeout(() => {
      try {
        const personal = people.map((p) => p.deathDate
          ? shraddhaDay(p.name, { date: p.deathDate }, at, y, at)
          : janmaNakshatraDay(p.name, { date: p.birthDate, time: p.birthTime }, p.place, y, at));
        events = [...yearEvents(y, at), ...personal.filter((e) => e !== null)].sort((a, b) => a.date.localeCompare(b.date));
      } catch (problem) {
        error = problem instanceof Error ? problem.message : 'Could not compute this year.';
      }
    }, 30);
    return () => clearTimeout(timer);
  });

  const shown = $derived((events ?? []).filter((e) => chosen.includes(e.kind)));
</script>

<div class="flex items-center justify-between">
  <button class="btn-quiet" onclick={() => year--} aria-label="Previous year">‹</button>
  <h2>{year}</h2>
  <button class="btn-quiet" onclick={() => year++} aria-label="Next year">›</button>
</div>
<div class="flex flex-wrap gap-2">
  {#each KINDS as [kind, label]}
    <label class="chip"><input type="checkbox" value={kind} bind:group={chosen} class="sr-only" />{label}</label>
  {/each}
</div>

{#if error}<p class="text-vermilion">{error}</p>
{:else if !events}<p class="hint">Calculating {year}…</p>
{:else}
  <div class="flex items-center gap-2">
    <button class="btn" disabled={!shown.length} onclick={() => download(`surya-vadyaar-${year}.ics`, toIcs(shown, `SURYA VADYAAR ${year}`), 'text/calendar')}>Download calendar ({shown.length} days)</button>
    <Info title="Add to Google Calendar" text="Import the downloaded file under Settings → Import & export. Dates are reckoned for {place.name}." />
  </div>
  {#if !session.profile}<p class="hint"><a class="text-maroon underline" href="#/profile">Open a profile</a> to include family dates.</p>{/if}
  <ul class="card divide-y divide-line">
    {#each shown as event}
      <li class="py-3"><strong>{event.name}</strong><span class="block">{longDate(event.date)}</span><span class="hint">{event.detail}</span></li>
    {/each}
  </ul>
{/if}
