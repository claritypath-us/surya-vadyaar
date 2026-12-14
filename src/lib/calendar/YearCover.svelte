<script lang="ts">
  import { TAMIL_MONTHS, type CalendarEvent, type Place } from '../engine';
  import { MONTH_NAMES, shortLabel } from './entries';

  let { year, samvatsara, place, family }: {
    year: number;
    /** Names of the Tamil years that the calendar year spans. */
    samvatsara: string;
    place: Place;
    family: CalendarEvent[];
  } = $props();
  const months = $derived(MONTH_NAMES.map((name, i) => ({ name, list: family.filter((e) => Number(e.date.slice(5, 7)) === i + 1) })).filter((m) => m.list.length));
</script>

<div class="cover">
  <img src="{import.meta.env.BASE_URL}brand/surya-vadyaar.png" alt="" />
  <p class="title">SURYA VADYAAR</p>
  <p class="band">Daily Calendar {year}</p>
  <p class="names">{samvatsara}</p>
  <ul class="tamil">{#each TAMIL_MONTHS as name}<li>{name}</li>{/each}</ul>
  <p class="foot">Drik ganita, Lahiri ayanamsha · reckoned for {place.name} · claritypath.us/surya-vadyaar</p>
</div>

{#if months.length}
  <div class="family">
    <h2>Family days {year}</h2>
    <div class="columns">
      {#each months as month}
        <section>
          <h3>{month.name}</h3>
          <ul>{#each month.list as event}<li><b>{Number(event.date.slice(8))}</b> {shortLabel(event)}</li>{/each}</ul>
        </section>
      {/each}
    </div>
  </div>
{/if}

<style>
  .cover { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 5mm; height: 188mm; border: 3mm double var(--color-maroon); text-align: center; break-after: page; }
  .cover img { width: 78mm; height: 78mm; border-radius: 999px; border: 2mm solid var(--color-saffron); }
  .title { font-size: 34pt; font-weight: 900; letter-spacing: 0.08em; color: var(--color-maroon); }
  .band { background: var(--color-maroon); color: var(--color-cream); padding: 2mm 12mm; font-size: 20pt; font-weight: 700; }
  .names { font-size: 13pt; color: var(--color-maroon); }
  .tamil { display: flex; flex-wrap: wrap; justify-content: center; gap: 1mm 5mm; max-width: 180mm; font-size: 11pt; color: var(--color-vermilion); font-weight: 700; }
  .foot { font-size: 8pt; color: var(--color-muted); }
  .family { break-after: page; }
  .family h2 { font-size: 18pt; border-bottom: 1mm solid var(--color-saffron); }
  .columns { columns: 3; column-gap: 8mm; font-size: 9.5pt; }
  .columns section { break-inside: avoid; margin-bottom: 3mm; }
  .columns h3 { color: var(--color-maroon); font-weight: 700; border-bottom: 1px solid var(--color-line); }
  .columns b { display: inline-block; min-width: 6mm; }
</style>
