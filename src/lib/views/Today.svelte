<script lang="ts">
  import { addDays, dayPanchang, longDate, yugaFor, type Place } from '../engine';
  import { clock, spanText } from '../format';
  import Term from '../Term.svelte';

  let { place, today }: { place: Place; today: string } = $props();
  // svelte-ignore state_referenced_locally
  let date = $state(today);
  const day = $derived(dayPanchang(date, place));
  const yuga = $derived(yugaFor(date, place));
  const limbs = $derived([
    ['Tithi', day.tithi.name, day.tithi.endsAt, 'tithi'],
    ['Nakshatra', `${day.nakshatra.name} (${day.nakshatra.tamil})`, day.nakshatra.endsAt, 'nakshatra'],
    ['Yoga', day.yoga.name, day.yoga.endsAt, 'yoga'],
    ['Karana', day.karana.name, day.karana.endsAt, 'karana'],
  ] as [string, string, Date, string][]);
  const periods = $derived([
    ['Rahu kalam', day.periods.rahu, 'rahuKalam'], ['Yamagandam', day.periods.yamagandam, 'yamagandam'], ['Gulika kalam', day.periods.gulika, 'gulika'],
    ['Abhijit muhurta', day.periods.abhijit, 'abhijit'], ['Aparahna', day.periods.aparahna, 'aparahna'],
  ] as const);
  const when = (t: Date) => (t.getTime() - day.sunrise.getTime() > 16 * 3_600_000 ? `${clock(t, place)} (next day)` : clock(t, place));
</script>

<div class="flex items-center justify-between gap-2">
  <button class="btn-quiet" onclick={() => (date = addDays(date, -1))} aria-label="Previous day">‹</button>
  <input type="date" class="!w-auto" bind:value={() => date, (v) => v && (date = v)} />
  <button class="btn-quiet" onclick={() => (date = addDays(date, 1))} aria-label="Next day">›</button>
</div>

<section class="card">
  <h2>{longDate(date)}</h2>
  <p>{day.tamil.monthName} {day.tamil.day} · {yuga.samvatsara} · {day.lunar.adhika ? 'Adhika ' : ''}{day.lunar.name} month</p>
  <p class="hint">Sunrise {clock(day.sunrise, place)} · Sunset {clock(day.sunset, place)}</p>
  <dl>
    {#each limbs as [name, value, ends, term]}
      <div class="row"><dt>{name} <Term id={term} /></dt><dd>{value}<span class="hint block">until {when(ends)}</span></dd></div>
    {/each}
  </dl>
</section>

<section class="card">
  <h2>Times of the day <Term id="drik" /></h2>
  <dl>
    {#each periods as [name, period, term]}
      <div class="row"><dt>{name} <Term id={term} /></dt><dd>{spanText(period, place)}</dd></div>
    {/each}
  </dl>
</section>
