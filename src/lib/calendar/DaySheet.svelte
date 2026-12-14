<script lang="ts">
  import { dayPanchang, RASHIS, TAMIL_MONTHS, yugaFor, type CalendarEvent, type Place } from '../engine';
  import { clock, spanText } from '../format';
  import { groupOf, MONTH_NAMES, shortLabel } from './entries';

  let { date, place, events }: { date: string; place: Place; events: CalendarEvent[] } = $props();
  const day = $derived(dayPanchang(date, place));
  const yuga = $derived(yugaFor(date, place));
  const parts = $derived(date.split('-').map(Number) as [number, number, number]);
  // Chandrashtama falls on the rashi from which the Moon is now in the eighth.
  const moonRashi = $derived(Math.floor(((day.nakshatra.index - 1) * 4) / 9));
  const periods = $derived([['Rahu kalam', day.periods.rahu], ['Yamagandam', day.periods.yamagandam], ['Gulika kalam', day.periods.gulika], ['Abhijit', day.periods.abhijit]] as const);
  const banner = $derived(events.filter((e) => groupOf(e) !== 'pradosham' && groupOf(e) !== 'ekadasi'));
</script>

<article class="sheet">
  <div class="rings" aria-hidden="true">{#each { length: 9 } as _}<span></span>{/each}</div>
  <p class="big">{parts[2]}·{parts[1]}·{parts[0]}</p>
  <p class="year-name">{yuga.samvatsara} year</p>
  <div class="trio">
    <div><span>{day.tamil.monthName}</span><strong>{day.tamil.day}</strong><span>Tamil date</span></div>
    <div class="weekday"><span>{MONTH_NAMES[parts[1] - 1]}</span><strong>{day.weekday.slice(0, 3)}</strong><span>{day.weekday}</span></div>
    <div><span>{day.lunar.adhika ? 'Adhika ' : ''}{day.lunar.name}</span><strong>{day.tithi.index > 15 ? day.tithi.index - 15 : day.tithi.index}</strong><span>{day.tithi.index > 15 ? 'Krishna' : 'Sukla'} paksha</span></div>
  </div>
  <div class="body">
    <ol class="months" aria-label="Tamil months">
      {#each TAMIL_MONTHS as name, i}<li class:now={i === day.tamil.month}>{name}</li>{/each}
    </ol>
    <dl>
      <div><dt>Tithi</dt><dd>{day.tithi.name} <small>until {clock(day.tithi.endsAt, place)}</small></dd></div>
      <div><dt>Nakshatra</dt><dd>{day.nakshatra.tamil} <small>until {clock(day.nakshatra.endsAt, place)}</small></dd></div>
      <div><dt>Yoga</dt><dd>{day.yoga.name}</dd></div>
      <div><dt>Karana</dt><dd>{day.karana.name}</dd></div>
      <div><dt>Sunrise · Sunset</dt><dd>{clock(day.sunrise, place)} · {clock(day.sunset, place)}</dd></div>
      {#each periods as [name, span]}<div><dt>{name}</dt><dd>{spanText(span, place)}</dd></div>{/each}
      <div><dt>Chandrashtamam</dt><dd>{RASHIS[(moonRashi + 5) % 12]} <small>{day.nakshatra.tamil} moon</small></dd></div>
    </dl>
  </div>
  {#if banner.length}
    <ul class="banner">{#each banner as event}<li class={groupOf(event)}>{shortLabel(event)}</li>{/each}</ul>
  {/if}
  <p class="foot">SURYA VADYAAR · reckoned for {place.name}</p>
</article>

<style>
  .sheet { max-width: 26rem; margin-inline: auto; border: 2px solid var(--color-maroon); border-radius: 0.5rem; background: #fffefb; overflow: hidden; box-shadow: 0 2px 0 #fff, 0 4px 0 var(--color-line), 0 10px 24px rgb(42 21 18 / 0.18); break-inside: avoid; }
  .rings { display: flex; justify-content: space-around; background: var(--color-maroon); padding: 0.4rem 1rem; }
  .rings span { width: 0.7rem; height: 0.7rem; border-radius: 999px; background: var(--color-cream); }
  .big { text-align: center; font-size: clamp(2.6rem, 13vw, 4rem); font-weight: 900; line-height: 1.1; color: var(--color-vermilion); }
  .year-name { text-align: center; font-weight: 700; color: var(--color-maroon); }
  .trio { display: grid; grid-template-columns: repeat(3, 1fr); border-block: 2px solid var(--color-maroon); margin-top: 0.4rem; text-align: center; }
  .trio div { display: flex; flex-direction: column; padding: 0.35rem; }
  .trio div + div { border-left: 1px solid var(--color-maroon); }
  .trio strong { font-size: 2.2rem; line-height: 1.1; color: var(--color-maroon); }
  .trio span { font-size: 0.8rem; }
  .weekday { background: var(--color-maroon); color: var(--color-cream); }
  .weekday strong { color: var(--color-cream); }
  .body { display: grid; grid-template-columns: auto 1fr; }
  .months { border-right: 2px solid var(--color-maroon); padding: 0.4rem 0.5rem; font-size: 0.75rem; color: var(--color-maroon); line-height: 1.65; }
  .months .now { background: var(--color-vermilion); color: #fff; font-weight: 700; border-radius: 0.2rem; padding-inline: 0.25rem; margin-inline: -0.25rem; }
  dl { padding: 0.3rem 0.6rem; font-size: 0.9rem; }
  dl div { display: flex; justify-content: space-between; gap: 0.5rem; border-bottom: 1px dotted var(--color-line); padding: 0.15rem 0; }
  dt { color: var(--color-muted); }
  dd { text-align: right; font-weight: 700; }
  dd small { font-weight: 400; color: var(--color-muted); }
  .banner { border-top: 2px solid var(--color-maroon); text-align: center; font-weight: 700; }
  .banner li { padding: 0.2rem 0.5rem; }
  .banner .festival { background: var(--color-vermilion); color: #fff; font-size: 1.15rem; }
  .banner .family { background: var(--color-sandal); }
  .banner .holiday { background: #1f6f43; color: #fff; }
  .foot { border-top: 1px solid var(--color-line); text-align: center; font-size: 0.7rem; color: var(--color-muted); padding: 0.2rem; }
  @media print { .sheet { box-shadow: none; max-width: 110mm; } }
</style>
