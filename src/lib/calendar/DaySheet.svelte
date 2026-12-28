<script lang="ts">
  import { dayPanchang, localDate, RASHIS, TAMIL_MONTHS, yugaFor, type CalendarEvent, type Place } from '../engine';
  import { clock, spanText } from '../format';
  import Term from '../Term.svelte';
  import { groupOf, MONTH_NAMES, shortLabel } from './entries';

  let { date, place, events, onplace }: { date: string; place: Place; events: CalendarEvent[]; onplace: () => void } = $props();
  const day = $derived(dayPanchang(date, place));
  const yuga = $derived(yugaFor(date, place));
  const parts = $derived(date.split('-').map(Number) as [number, number, number]);
  // Chandrashtama falls on the rashi from which the Moon is now in the eighth.
  const moonRashi = $derived(Math.floor(((day.nakshatra.index - 1) * 4) / 9));
  const periods = $derived([
    ['Rahu kalam', day.periods.rahu, 'rahuKalam'], ['Yamagandam', day.periods.yamagandam, 'yamagandam'],
    ['Gulika kalam', day.periods.gulika, 'gulika'], ['Abhijit', day.periods.abhijit, 'abhijit'],
  ] as const);
  const limbs = $derived([
    ['Tithi', day.tithi.name, day.tithi.endsAt, 'tithi'],
    ['Nakshatra', `${day.nakshatra.name} (${day.nakshatra.tamil})`, day.nakshatra.endsAt, 'nakshatra'],
    ['Yoga', day.yoga.name, day.yoga.endsAt, 'yoga'],
    ['Karana', day.karana.name, day.karana.endsAt, 'karana'],
  ] as const);
  /** A time of this Hindu day, marked when it falls after the next midnight. */
  const when = (t: Date) => (localDate(t, place.timeZone) > date ? `${clock(t, place)} (next day)` : clock(t, place));
</script>

<article class="sheet">
  <header class="top">
    <p class="big">{parts[2]} {MONTH_NAMES[parts[1] - 1]?.slice(0, 3)} {parts[0]}</p>
    <p class="year-name">{yuga.samvatsara} year <button type="button" class="city no-print" onclick={onplace} aria-label="City: {place.name}. Change">{place.name.split(',')[0]} ▾</button></p>
  </header>
  <div class="trio">
    <div><span>{day.tamil.monthName}</span><strong>{day.tamil.day}</strong><span>Tamil date</span></div>
    <div class="weekday"><span>{MONTH_NAMES[parts[1] - 1]}</span><strong>{day.weekday.slice(0, 3)}</strong><span>{day.weekday}</span></div>
    <div><span>{day.lunar.adhika ? 'Adhika ' : ''}{day.lunar.name}</span><strong>{day.tithi.index > 15 ? day.tithi.index - 15 : day.tithi.index}</strong><span>{day.tithi.index > 15 ? 'Krishna' : 'Sukla'} paksha</span></div>
  </div>
  {#if events.length}
    <ul class="banner">{#each events as event}<li class={groupOf(event)}>{shortLabel(event)}</li>{/each}</ul>
  {/if}
  <dl class="periods">
    {#each periods as [name, span, term]}<div><dt>{name} <Term id={term} /></dt><dd>{spanText(span, place)}</dd></div>{/each}
  </dl>
  <div class="body">
    <ol class="months" aria-label="Tamil months">
      {#each TAMIL_MONTHS as name, i}<li class:now={i === day.tamil.month}>{name}</li>{/each}
    </ol>
    <dl class="limbs">
      {#each limbs as [name, value, ends, term]}<div><dt>{name} <Term id={term} /></dt><dd>{value} <small>until {when(ends)}</small></dd></div>{/each}
      <div><dt>Sunrise · Sunset</dt><dd>{clock(day.sunrise, place)} · {clock(day.sunset, place)}</dd></div>
      <div><dt>Moonrise · Moonset <Term id="moonTimes" /></dt><dd>{day.moonrise ? when(day.moonrise) : 'None'} · {day.moonset ? when(day.moonset) : 'None'}</dd></div>
      <div><dt>Aparahna <Term id="aparahna" /></dt><dd>{spanText(day.periods.aparahna, place)}</dd></div>
      <div><dt>Chandrashtamam</dt><dd>{RASHIS[(moonRashi + 5) % 12]} <small>{day.nakshatra.tamil} moon</small></dd></div>
    </dl>
  </div>
  <p class="foot">SURYA VADYAAR · reckoned for {place.name} <Term id="drik" /></p>
</article>

<style>
  .sheet { max-width: 26rem; margin-inline: auto; border: 2px solid var(--color-maroon); border-radius: 0.5rem; background: #fffefb; overflow: hidden; box-shadow: 0 2px 0 #fff, 0 4px 0 var(--color-line), 0 10px 24px rgb(42 21 18 / 0.18); break-inside: avoid; }
  .top { text-align: center; padding-top: 0.3rem; }
  .big { font-size: 2rem; font-weight: 900; line-height: 1.15; color: var(--color-vermilion); }
  .year-name { font-weight: 700; color: var(--color-maroon); font-size: 0.95rem; }
  .city { margin-left: 0.4rem; min-height: 2rem; border: 1px solid var(--color-sandal); border-radius: 999px; padding: 0 0.7rem; font-weight: 500; cursor: pointer; }
  .trio { display: grid; grid-template-columns: repeat(3, 1fr); border-block: 2px solid var(--color-maroon); margin-top: 0.4rem; text-align: center; }
  .trio div { display: flex; flex-direction: column; padding: 0.25rem; }
  .trio div + div { border-left: 1px solid var(--color-maroon); }
  .trio strong { font-size: 1.8rem; line-height: 1.1; color: var(--color-maroon); }
  .trio span { font-size: 0.8rem; }
  .weekday { background: var(--color-maroon); color: var(--color-cream); }
  .weekday strong { color: var(--color-cream); }
  .periods { display: grid; grid-template-columns: 1fr 1fr; gap: 1px; background: var(--color-line); border-bottom: 2px solid var(--color-maroon); text-align: center; }
  .periods div { background: #fffefb; padding: 0.3rem 0.2rem; }
  .periods dt { font-size: 0.8rem; }
  .periods dd { font-size: 0.9rem; }
  .months { display: none; border-right: 2px solid var(--color-maroon); padding: 0.4rem 0.5rem; font-size: 0.75rem; color: var(--color-maroon); line-height: 1.65; }
  .months .now { background: var(--color-vermilion); color: #fff; font-weight: 700; border-radius: 0.2rem; padding-inline: 0.25rem; margin-inline: -0.25rem; }
  .limbs { padding: 0.2rem 0.6rem; font-size: 0.9rem; }
  .limbs div { display: flex; justify-content: space-between; gap: 0.5rem; border-bottom: 1px dotted var(--color-line); padding: 0.2rem 0; }
  dt { color: var(--color-muted); white-space: nowrap; }
  dd { text-align: right; font-weight: 700; }
  dd small { font-weight: 400; color: var(--color-muted); }
  .periods dd { text-align: center; }
  .banner { border-top: 2px solid var(--color-maroon); text-align: center; font-weight: 700; }
  .banner li { padding: 0.2rem 0.5rem; }
  .banner .festival { background: var(--color-vermilion); color: #fff; font-size: 1.15rem; }
  .banner .family { background: var(--color-sandal); }
  .banner .holiday { background: #1f6f43; color: #fff; }
  .banner .moon, .banner .ekadasi, .banner .pradosham { background: var(--color-cream); color: var(--color-maroon); }
  .foot { border-top: 1px solid var(--color-line); text-align: center; font-size: 0.7rem; color: var(--color-muted); padding: 0.2rem; }
  /* Wider screens and paper keep the daily-calendar column of Tamil months. */
  @media (min-width: 640px), print {
    .body { display: grid; grid-template-columns: auto 1fr; }
    .months { display: block; }
  }
  @media print { .sheet { box-shadow: none; max-width: 110mm; } }
</style>
