<script lang="ts">
  import {
    addDays, builtInTimeline, calendarLabel, dateOfYear, dayPanchang, EVENT_KINDS, longDate, parseTimeline, vedicMoment, yearOfDate, yugaFor,
    type Place, type TimelineEvent, type TimelineKind,
  } from '../engine';
  import { session } from '../session.svelte';

  let { place, today }: { place: Place; today: string } = $props();

  // How far the slider reaches, in years before and after the present.
  const PAST = 6_400_000_000;
  const FUTURE = 2_500_000_000;

  const present = $derived(yearOfDate(today));
  // svelte-ignore state_referenced_locally
  let year = $state(yearOfDate(today));
  let hidden = $state<TimelineKind[]>([]);

  /** Slider position (-1000 to 1000) on a logarithmic scale of distance from today. */
  const position = (y: number): number => {
    const ago = present - y;
    return ago >= 0 ? (-1000 * Math.log10(ago + 1)) / Math.log10(PAST + 1) : (1000 * Math.log10(1 - ago)) / Math.log10(FUTURE + 1);
  };
  const yearAt = (u: number): number => (u <= 0 ? present - (10 ** ((-u / 1000) * Math.log10(PAST + 1)) - 1) : present + (10 ** ((u / 1000) * Math.log10(FUTURE + 1)) - 1));
  const percent = (y: number): number => (position(y) + 1000) / 20;

  const data = $derived.by(() => {
    const built = builtInTimeline(present);
    const family: TimelineEvent[] = (session.profile?.people ?? []).map((p) => ({ name: `${p.name} is born`, kind: 'family', year: yearOfDate(p.birthDate), date: p.birthDate }));
    let custom: TimelineEvent[] = [];
    let problem = '';
    try {
      custom = parseTimeline(session.profile?.eventsYaml ?? '', present).events;
    } catch (error) {
      problem = (error as Error).message;
    }
    return { stages: built.stages, events: [...built.events, ...family, ...custom].sort((a, b) => a.year - b.year), problem };
  });
  const listed = $derived(data.events.filter((e) => !hidden.includes(e.kind)));
  // Events at or before this point, and the next one after it. The margin absorbs rounding.
  const margin = $derived(Math.max(0.001, Math.abs(present - year) * 1e-9));
  const latest = $derived(listed.filter((e) => e.year <= year + margin).at(-1));
  const next = $derived(listed.find((e) => e.year > year + margin));
  const previous = $derived(listed.filter((e) => e.year < year - margin).at(-1));

  const date = $derived(dateOfYear(year));
  const moment = $derived(vedicMoment(year));
  const day = $derived.by(() => {
    if (!date) return null;
    try {
      return { panchang: dayPanchang(date, place), samvatsara: yugaFor(date, place).samvatsara };
    } catch {
      return null;
    }
  });
  const stage = $derived(data.stages.find((s) => present - year <= s.fromAgo && present - year >= s.toAgo));
  const number = (n: number) => n.toLocaleString('en-US');

  const jump = (e: TimelineEvent) => (year = e.year);
  const step = (years: number) => (year += years);
</script>

<section class="card space-y-3" aria-live="polite">
  <p class="text-sm tracking-widest text-muted uppercase">{date ? 'Calendar date' : 'When'}</p>
  <h2 class="!text-3xl">{date ? longDate(date) : calendarLabel(year, present)}</h2>

  <div>
    <input type="range" class="timeline-slider" min="-1000" max="1000" step="0.1" aria-label="Move through time" aria-valuetext={date ? longDate(date) : calendarLabel(year, present)}
      bind:value={() => position(year), (u) => (year = u === 0 ? present : yearAt(u))} />
    <div class="relative h-2" aria-hidden="true">
      {#each listed as e}<span class="absolute top-0 size-1.5 -translate-x-1/2 rounded-full {e.kind === 'family' ? 'bg-vermilion' : 'bg-maroon/50'}" style:left="{percent(e.year)}%"></span>{/each}
    </div>
    <div class="flex justify-between text-xs text-muted"><span>6.4 billion years ago</span><span>2.5 billion ahead</span></div>
  </div>

  <div class="flex flex-wrap items-center gap-2">
    <button class="btn-quiet" onclick={() => previous && jump(previous)} disabled={!previous}>‹ Event</button>
    {#if date}
      <button class="btn-quiet" onclick={() => (year = yearOfDate(addDays(date, -1)))}>−1 day</button>
      <button class="btn-quiet" onclick={() => (year = yearOfDate(addDays(date, 1)))}>+1 day</button>
    {/if}
    <button class="btn-quiet" onclick={() => step(-1)}>−1 yr</button>
    <button class="btn-quiet" onclick={() => step(1)}>+1 yr</button>
    <button class="btn-quiet" onclick={() => next && jump(next)} disabled={!next}>Event ›</button>
    <button class="btn" onclick={() => (year = present)}>Today</button>
  </div>
  <label class="field"><span>Go to a date (1000 to 2999)</span>
    <input type="date" min="1000-01-01" max="2999-12-31" bind:value={() => date ?? '', (v) => /^[12]\d{3}-/.test(v) && (year = yearOfDate(v))} />
  </label>
</section>

<section class="card">
  <h2>Vedic reckoning</h2>
  <p class="font-medium">{moment.summary}</p>
  {#if moment.manvantara}
    <dl class="mt-2">
      <div class="row"><dt>Yuga</dt><dd>{moment.manvantara.yuga}<span class="hint block">year {number(moment.manvantara.yearInYuga)} of {number(moment.manvantara.yugaYears)}</span></dd></div>
      <div class="row"><dt>Mahayuga</dt><dd>{moment.manvantara.mahayuga} of 71</dd></div>
      <div class="row"><dt>Manvantara</dt><dd>{moment.manvantara.manu}, {moment.manvantara.number} of 14</dd></div>
      {#if moment.era}
        <div class="row"><dt>Kali year</dt><dd>{number(moment.era.kali)}</dd></div>
        {#if moment.era.saka !== null}<div class="row"><dt>Saka year</dt><dd>{number(moment.era.saka)}</dd></div>{/if}
        <div class="row"><dt>Samvatsara</dt><dd>{day?.samvatsara ?? moment.era.samvatsara}</dd></div>
      {/if}
    </dl>
    <progress class="meter mt-2" value={moment.manvantara.yearInYuga} max={moment.manvantara.yugaYears} aria-label="Progress through the yuga"></progress>
  {/if}
  <p class="hint pt-2">{moment.inNight ? 'Night' : 'Day'} of Brahma: {number(moment.kalpaElapsed)} of 4,320,000,000 years.</p>
  <progress class="meter" value={moment.kalpaElapsed} max={4320000000} aria-label="Progress through the day or night of Brahma"></progress>
  {#if day}
    <dl class="mt-3">
      <div class="row"><dt>Tamil date</dt><dd>{day.panchang.tamil.monthName} {day.panchang.tamil.day}</dd></div>
      <div class="row"><dt>Lunar month</dt><dd>{day.panchang.lunar.adhika ? 'Adhika ' : ''}{day.panchang.lunar.name}</dd></div>
      <div class="row"><dt>Tithi</dt><dd>{day.panchang.tithi.name}</dd></div>
      <div class="row"><dt>Nakshatra</dt><dd>{day.panchang.nakshatra.name}</dd></div>
      <div class="row"><dt>Vara</dt><dd>{day.panchang.weekday}</dd></div>
    </dl>
    <p class="hint">At sunrise, {place.name}. Computed by Drik ganita; less certain the further from today.</p>
  {:else if !date}
    <p class="hint">Tithi and nakshatra are computed only for 1000 to 2999 CE.</p>
  {/if}
</section>

{#if stage || latest}
  <section class="card">
    {#if stage}<h2>{stage.name} <span class="hint">geological age</span></h2><p>{stage.text}</p>{/if}
    {#if latest}
      <p class="pt-3 hint">Latest event by this point</p>
      <p><strong>{latest.name}</strong> · {latest.date ? longDate(latest.date) : calendarLabel(latest.year, present)}</p>
      {#if latest.text}<p>{latest.text}</p>{/if}
    {/if}
  </section>
{/if}

<section class="card">
  <h2>Events</h2>
  {#if data.problem}<p class="text-vermilion">Your events were skipped: {data.problem}</p>{/if}
  <div class="flex flex-wrap gap-2 pb-2">
    {#each EVENT_KINDS as kind}
      <label class="chip capitalize"><input type="checkbox" class="sr-only" checked={!hidden.includes(kind)} onchange={(e) => (hidden = e.currentTarget.checked ? hidden.filter((k) => k !== kind) : [...hidden, kind])} />{kind}</label>
    {/each}
  </div>
  <ul class="max-h-96 overflow-y-auto">
    {#each listed as e}
      <li class="border-t border-line">
        <button class="flex min-h-11 w-full justify-between gap-3 py-2 text-left hover:bg-cream" onclick={() => jump(e)}>
          <span class={e === latest ? 'font-bold text-maroon' : ''}>{e.name}</span>
          <span class="hint shrink-0">{calendarLabel(e.year, present)}</span>
        </button>
      </li>
    {/each}
  </ul>
  <p class="hint pt-2">Geological dates are rounded scientific estimates. Yuga and kalpa dates are the traditional Puranic reckoning. The two are separate ways of counting and are shown side by side, not reconciled.</p>
</section>
