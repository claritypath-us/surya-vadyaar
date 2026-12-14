<script lang="ts">
  import { NAKSHATRAS_TAMIL, TAMIL_MONTHS, tithiName, type CalendarEvent, type YearDay } from '../engine';
  import { groupOf, MONTH_NAMES, shortLabel, WEEKDAY_SHORT } from './entries';

  let { year, month, days, events, samvatsara, today = '', selected = '', onpick }: {
    year: number;
    /** 0 is January. */
    month: number;
    /** The days of this month. */
    days: YearDay[];
    events: Map<string, CalendarEvent[]>;
    samvatsara: string;
    today?: string;
    selected?: string;
    onpick?: (date: string) => void;
  } = $props();

  const tamilSpan = $derived([...new Set(days.map((d) => TAMIL_MONTHS[d.tamilMonth]))].join(' – '));
  const blanks = $derived(days[0]?.weekday ?? 0);
  /** Labels a printed box holds before "+n more". */
  const ROOM = 3;
</script>

<div class="month">
  <header class="month-head">
    <img src="{import.meta.env.BASE_URL}brand/surya-vadyaar.png" alt="" />
    <div>
      <h2>{MONTH_NAMES[month]} {year}</h2>
      <p>{tamilSpan}</p>
    </div>
    <p class="month-year">{samvatsara} year</p>
  </header>
  <div class="grid-7 weekdays" aria-hidden="true">
    {#each WEEKDAY_SHORT as name, i}<span class:sunday={i === 0}>{name}</span>{/each}
  </div>
  <div class="grid-7 boxes">
    {#each { length: blanks } as _}<span class="box blank"></span>{/each}
    {#each days as day (day.date)}
      {@const list = events.get(day.date) ?? []}
      <button type="button" class="box" class:sunday={day.weekday === 0} class:today={day.date === today} class:selected={day.date === selected}
        onclick={() => onpick?.(day.date)} aria-label="{Number(day.date.slice(8))} {MONTH_NAMES[month]}{list.length ? `: ${list.map((e) => e.name).join(', ')}` : ''}">
        <span class="top">
          <strong>{Number(day.date.slice(8))}</strong>
          <span class="tamil" class:first={day.tamilDay === 1}><span class="tamil-month">{TAMIL_MONTHS[day.tamilMonth]?.slice(0, 4)} </span><b>{day.tamilDay}</b></span>
        </span>
        <span class="limbs">{tithiName(day.tithi)}<br />{NAKSHATRAS_TAMIL[day.nakshatra - 1]}</span>
        <span class="labels">
          {#each list.slice(0, ROOM) as event}<span class="label {groupOf(event)}">{shortLabel(event)}</span>{/each}
          {#if list.length > ROOM}<span class="more">+{list.length - ROOM} more</span>{/if}
        </span>
        <span class="dots">{#each list as event}<i class={groupOf(event)}></i>{/each}</span>
      </button>
    {/each}
  </div>
</div>

<style>
  .month { border: 2px solid var(--color-maroon); border-radius: 0.6rem; overflow: hidden; background: #fffdf7; }
  .month-head { display: flex; align-items: center; gap: 0.75rem; background: var(--color-maroon); color: var(--color-cream); padding: 0.5rem 0.75rem; border-bottom: 4px solid var(--color-saffron); }
  .month-head img { width: 3rem; height: 3rem; border-radius: 999px; }
  .month-head h2 { color: var(--color-cream); margin: 0; font-size: 1.6rem; font-weight: 700; }
  .month-head p { font-size: 0.85rem; color: var(--color-sandal); }
  .month-year { margin-left: auto; text-align: right; }
  .grid-7 { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); }
  .weekdays span { text-align: center; font-weight: 700; font-size: 0.8rem; padding: 0.25rem 0; border-bottom: 2px solid var(--color-maroon); color: var(--color-maroon); }
  .weekdays .sunday { color: var(--color-vermilion); }
  .box { display: flex; flex-direction: column; min-width: 0; min-height: 4rem; padding: 0.2rem 0.25rem; border-right: 1px solid var(--color-line); border-bottom: 1px solid var(--color-line); text-align: left; background: #fffdf7; }
  button.box { cursor: pointer; }
  button.box:hover { background: #fdf2da; }
  .box:nth-child(7n) { border-right: 0; }
  .top { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; column-gap: 0.2rem; }
  .top strong { font-size: 1.35rem; line-height: 1.1; color: var(--color-ink); }
  .sunday .top strong { color: var(--color-vermilion); }
  .tamil { font-size: 0.7rem; color: var(--color-muted); white-space: nowrap; }
  .tamil b { font-size: 0.85rem; }
  .tamil.first { color: var(--color-vermilion); font-weight: 700; }
  .limbs, .labels, .tamil-month { display: none; }
  .today { box-shadow: inset 0 0 0 3px var(--color-saffron); }
  .selected { background: #fdebc8; }
  .dots { display: flex; flex-wrap: wrap; gap: 2px; margin-top: auto; }
  .dots i { width: 0.5rem; height: 0.5rem; border-radius: 999px; }
  .dots .festival { background: var(--color-vermilion); }
  .dots .holiday { background: #1f6f43; }
  .dots .family { background: var(--color-saffron); }
  .dots .moon { background: var(--color-ink); }
  .dots .ekadasi, .dots .pradosham { background: #9a8a80; }
  .label { display: block; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; border-radius: 0.2rem; padding: 0 0.2rem; font-size: 0.74rem; line-height: 1.35; margin-top: 1px; }
  .label.festival { background: var(--color-vermilion); color: #fff; font-weight: 700; }
  .label.holiday { background: #1f6f43; color: #fff; }
  .label.family { background: var(--color-sandal); color: var(--color-ink); font-weight: 700; }
  .label.moon { color: var(--color-ink); font-weight: 700; }
  .label.ekadasi, .label.pradosham { color: var(--color-muted); }
  .more { font-size: 0.7rem; color: var(--color-muted); }

  @media (min-width: 640px), print {
    .box { min-height: 7.2rem; }
    .tamil-month { display: inline; }
    .limbs { display: block; font-size: 0.68rem; line-height: 1.2; color: var(--color-muted); }
    .labels { display: block; }
    .dots { display: none; }
  }

  /* One month to a landscape page. */
  @media print {
    .month { border-radius: 0; }
    .month-head { padding: 1.5mm 3mm; }
    .month-head img { width: 11mm; height: 11mm; }
    .month-head h2 { font-size: 18pt; }
    .box { height: 26.5mm; min-height: 0; overflow: hidden; padding: 0.6mm 1mm; }
    .top strong { font-size: 15pt; }
    .tamil { font-size: 8.5pt; }
    .tamil b { font-size: 10.5pt; }
    .limbs { font-size: 8pt; line-height: 1.15; color: #4a3a34; }
    .label { font-size: 8pt; line-height: 1.2; }
    .weekdays span { font-size: 10pt; }
    .today, .selected { box-shadow: none; background: #fffdf7; }
  }
</style>
