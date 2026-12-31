<script lang="ts">
  import type { Snippet } from 'svelte';
  import { asset } from './assets';
  import type { Person } from './db';
  import { longDate, RASHIS, type Jatakam } from './engine';
  import Chart from './Chart.svelte';
  import GrahaInfo from './GrahaInfo.svelte';
  import Info from './Info.svelte';
  import RootsList from './RootsList.svelte';
  import Term from './Term.svelte';

  /**
   * One person's jatakam: the same report in this app and in KULA, which mounts
   * it through `view/index.ts`. `actions` sits above the chart and `days`
   * under the Vedic roots.
   */
  let { person, chart, actions, days }: { person: Person; chart: Jatakam | null; actions?: Snippet; days?: Snippet } = $props();
</script>

<div class="print-only letterhead">
  <img src={asset('brand/surya-vadyaar.png')} alt="" />
  <div><p class="letterhead-name">SURYA VADYAAR</p><p>BY CLARITYPATH</p></div>
  <img src={asset('brand/claritypath-emblem.png')} alt="ClarityPath" />
</div>

<section class="hero">
  <p class="text-sm tracking-widest text-sandal uppercase">Jatakam</p>
  <h2>{person.name}</h2>
  {#if person.birthDate}<p>{longDate(person.birthDate)}{person.timeKnown ? `, ${person.birthTime}` : ''}<br />{person.placeKnown === false ? 'Birthplace not known' : person.place.name}</p>{/if}
  {#if person.deathDate}<p>Passed away {longDate(person.deathDate)}</p>{/if}
  {#if chart}<div class="grid grid-cols-2 gap-2 pt-3 sm:grid-cols-3 print:grid-cols-5">
    {#each [['Nakshatra', chart.nakshatra, 'nakshatra'], ['Pada', String(chart.pada), 'pada'], ['Rashi', chart.rashi, 'rashi'], ['Lagna', person.timeKnown ? RASHIS[chart.lagna.rashi] : 'Unknown', 'lagna'], ['Tithi', chart.tithi, 'tithi']] as [label, value, term]}
      <div class="tile"><span>{label} <Term id={term!} /></span><strong>{value}</strong></div>
    {/each}
  </div>{/if}
</section>
{#if chart && person.placeKnown === false}<p class="hint">Birthplace not recognised, so {person.place.name} is assumed. Edit to choose it.</p>{/if}
{#if chart && !person.timeKnown}<p class="hint">Birth time unknown: noon assumed <Info title="Unknown birth time" text="Noon is assumed and the lagna is hidden. The star or rashi may be off by one." /></p>{/if}

{@render actions?.()}

{#if chart}
<section class="card report space-y-4">
  <h2 class="report-title">The chart <Term id="chart" /></h2>
  <Chart {chart} showLagna={person.timeKnown} name={person.name} />
  <dl>
    <div class="row"><dt>Star in Tamil</dt><dd>{chart.nakshatraTamil}</dd></div>
    <div class="row"><dt>Vara <Term id="vara" /></dt><dd>{chart.vara}</dd></div>
    <div class="row"><dt>Tamil date <Term id="tamilDate" /></dt><dd>{chart.tamilMonth} {chart.tamilDay}</dd></div>
  </dl>
  <table class="grahas w-full text-left text-sm">
    <thead><tr><th>Graha <Term id="graha" /></th><th>Rashi</th><th>Degree</th><th>Nakshatra</th></tr></thead>
    <tbody>
      {#each chart.grahas as g}
        <tr><td><span class="flex items-center gap-2"><GrahaInfo graha={g} size={30} />{g.name}{g.retrograde ? ' (R)' : ''}</span></td><td>{RASHIS[g.rashi]}</td><td>{g.degree.toFixed(1)}°</td><td>{g.nakshatra} {g.pada}</td></tr>
      {/each}
    </tbody>
  </table>
</section>
{/if}

<section class="card report">
  <h2 class="report-title">Vedic roots {#if !person.gotra && !person.veda}<Info title="Vedic roots" text="Edit this person and add the family gotra and Veda to see the pravara." />{/if}</h2>
  <RootsList roots={person} />
  {@render days?.()}
</section>
