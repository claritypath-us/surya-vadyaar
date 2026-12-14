<script lang="ts">
  import {
    builtInTimeline, calendarLabel, dayPanchang, EVENT_KINDS, longDate, parseTimeline, vedicMoment, yearOfDate, yugaFor,
    type Place, type TimelineEvent, type TimelineKind, type VedicMoment,
  } from '../engine';
  import Info from '../Info.svelte';
  import KindIcon from '../KindIcon.svelte';
  import { session } from '../session.svelte';
  import Term from '../Term.svelte';

  interface Chapter { id: string; name: string; text: string; events: TimelineEvent[] }

  let { place, today }: { place: Place; today: string } = $props();
  const present = $derived(yearOfDate(today));
  let hidden = $state<TimelineKind[]>([]);
  const chapterNodes: Record<string, HTMLElement> = {};
  let todayNode = $state<HTMLElement>();

  const data = $derived.by(() => {
    const built = builtInTimeline(present);
    const family: TimelineEvent[] = (session.profile?.people ?? []).filter((p) => p.birthDate).map((p) => ({ name: `${p.name} is born`, kind: 'family', year: yearOfDate(p.birthDate), date: p.birthDate }));
    let custom: TimelineEvent[] = [];
    let problem = '';
    try {
      custom = parseTimeline(session.profile?.eventsYaml ?? '', present).events;
    } catch (error) {
      problem = (error as Error).message;
    }
    return { stages: built.stages, events: [...built.events, ...family, ...custom].sort((a, b) => a.year - b.year), problem };
  });

  /** Geological ages, then recorded history, then what is still to come. */
  function chapterOf(year: number): Omit<Chapter, 'events'> {
    if (year > present) return { id: 'ahead', name: 'Ahead', text: 'What tradition and science expect.' };
    const ago = present - year;
    if (ago <= 12_000) return { id: 'history', name: 'History', text: 'Settlements, scriptures, teachers and nations.' };
    const stage = data.stages.filter((s) => ago <= s.fromAgo).at(-1);
    return stage ? { id: stage.name, name: stage.name, text: stage.text } : { id: 'before', name: 'Before the Earth', text: '' };
  }

  const chapters = $derived(data.events.filter((e) => !hidden.includes(e.kind)).reduce<Chapter[]>((list, event) => {
    const chapter = chapterOf(event.year);
    const last = list.at(-1);
    if (last?.id === chapter.id) last.events.push(event);
    else list.push({ ...chapter, events: [event] });
    return list;
  }, []));
  const number = (n: number) => n.toLocaleString('en-US');
  const when = (e: TimelineEvent) => (e.date ? longDate(e.date) : calendarLabel(e.year, present));

  /** One line of traditional reckoning for a card. */
  function vedicLine(m: VedicMoment): string {
    const before = m.kalpa < 0 ? ' · the kalpa before this' : '';
    if (m.inNight) return `Night of Brahma${before}`;
    if (!m.manvantara) return `Twilight between ages${before}`;
    const { yuga, mahayuga, number: nth, manu } = m.manvantara;
    if (m.era) return `${yuga} · year ${number(m.era.kali)} · ${m.era.samvatsara}`;
    return nth === 7 && mahayuga === 28 ? yuga : `${yuga} · Mahayuga ${mahayuga} of ${manu}${before}`;
  }

  /** How long passed between two events, when it is worth saying. */
  function gap(from: number, to: number): string {
    const years = to - from;
    if (years < 20) return '';
    const size = years >= 1e9 ? `${+(years / 1e9).toFixed(1)} billion` : years >= 1e6 ? `${Math.round(years / 1e6)} million` : number(Number(years.toPrecision(2)));
    return `${size} years`;
  }
  const flat = $derived(chapters.flatMap((c) => c.events));
  const before = (event: TimelineEvent) => flat[flat.indexOf(event) - 1];

  const go = (node: HTMLElement | undefined) => node?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
</script>

{#snippet now()}
  <div class="tl-now" bind:this={todayNode}>
    <span>Today · {longDate(today)}<br /><small>{vedicLine(vedicMoment(present))}</small></span>
  </div>
{/snippet}

<div class="flex items-center justify-between gap-2">
  <h2 class="!mb-0">Through the ages <Term id="reckonings" /></h2>
  <button class="btn shrink-0" onclick={() => go(todayNode)}>Today</button>
</div>
<div class="flex flex-wrap gap-2" role="group" aria-label="Kinds of event">
  {#each EVENT_KINDS as kind}
    <label class="chip gap-1.5 capitalize tl-{kind}">
      <input type="checkbox" class="sr-only" checked={!hidden.includes(kind)} onchange={(e) => (hidden = e.currentTarget.checked ? hidden.filter((k) => k !== kind) : [...hidden, kind])} />
      <KindIcon {kind} />{kind}
    </label>
  {/each}
</div>
<nav class="flex gap-2 overflow-x-auto pb-1" aria-label="Jump to an age">
  {#each chapters as chapter}<button class="btn-quiet shrink-0" onclick={() => go(chapterNodes[chapter.id])}>{chapter.name}</button>{/each}
</nav>
{#if data.problem}<p class="text-vermilion">Your events were skipped: {data.problem}</p>{/if}

<div class="timeline">
  {#each chapters as chapter (chapter.id)}
    {#if chapter.id === 'ahead'}{@render now()}{/if}
    <section bind:this={chapterNodes[chapter.id]} class="tl-chapter">
      <h3 class="tl-age"><span>{chapter.name}{#if chapter.text}<Info title={chapter.name} text={chapter.text} />{/if}</span></h3>
      <ol>
        {#each chapter.events as event}
          {@const earlier = before(event)}
          {@const passed = earlier ? gap(earlier.year, event.year) : ''}
          {@const moment = vedicMoment(event.year)}
          {#if passed}<li class="tl-full tl-gap" aria-label="{passed} later">{passed}</li>{/if}
          <li class="tl-item tl-{event.kind}">
            <span class="tl-dot"><KindIcon kind={event.kind} /></span>
            <article class="tl-card">
              <p class="tl-when">{when(event)}</p>
              <p class="tl-name">{event.name}
                <Info title={event.name}>
                  {#if event.text}<span class="mb-2 block">{event.text}</span>{/if}
                  <span class="block">{moment.summary}</span>
                  {#if moment.manvantara}<span class="hint block">Year {number(moment.manvantara.yearInYuga)} of {number(moment.manvantara.yugaYears)} in the yuga</span>{/if}
                  <span class="hint block">{moment.inNight ? 'Night' : 'Day'} of Brahma: {number(moment.kalpaElapsed)} of 4,320,000,000 years</span>
                  {#if moment.era}<span class="hint block">Kali year {number(moment.era.kali)}{moment.era.saka === null ? '' : `, Saka ${number(moment.era.saka)}`}, {event.date ? yugaFor(event.date, place).samvatsara : moment.era.samvatsara}</span>{/if}
                  {#if event.date && event.date >= '1000'}
                    {@const day = dayPanchang(event.date, place)}
                    <span class="mt-2 block">{day.tamil.monthName} {day.tamil.day}, {day.weekday}</span>
                    <span class="hint block">{day.tithi.name}, {day.nakshatra.name}, {day.lunar.name} month (at sunrise, {place.name})</span>
                  {/if}
                </Info>
              </p>
              <p class="tl-vedic">{vedicLine(moment)}</p>
            </article>
          </li>
        {/each}
      </ol>
    </section>
  {/each}
  {#if !chapters.some((c) => c.id === 'ahead')}{@render now()}{/if}
</div>
