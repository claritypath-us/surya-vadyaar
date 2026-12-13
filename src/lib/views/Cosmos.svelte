<script lang="ts">
  import { COSMOS, cosmicPosition, type Place } from '../engine';

  let { place, today }: { place: Place; today: string } = $props();
  const now = $derived(cosmicPosition(today, place));
  const number = (n: number) => n.toLocaleString('en-US');
  const here = $derived([
    ['Kali Yuga', now.kaliElapsed, COSMOS.yugas[3]!.years],
    ['28th Mahayuga', now.mahayugaElapsed, COSMOS.scales[0]!.years],
    [`7th Manvantara (${now.manu})`, now.manvantaraElapsed, COSMOS.scales[1]!.years],
    ['This Kalpa', now.kalpaElapsed, COSMOS.scales[2]!.years],
  ] as [string, number, number][]);
</script>

<section class="card">
  <h2>Where we are</h2>
  <p>The 51st year of the present Brahma, in the Shvetavaraha Kalpa, the Manvantara of {now.manu}, its 28th Mahayuga, in the first quarter of Kali Yuga.</p>
  {#each here as [name, done, total]}
    <div class="pt-3">
      <div class="flex justify-between gap-3"><span class="font-medium">{name}</span><span class="hint">{((100 * done) / total).toFixed(1)}%</span></div>
      <progress class="meter" value={done} max={total} aria-label={name}></progress>
      <p class="hint">Year {number(done)} of {number(total)}</p>
    </div>
  {/each}
  <p class="pt-4 text-maroon italic">{now.sankalpa}</p>
</section>

<section class="card">
  <h2>The four yugas</h2>
  {#each COSMOS.yugas as yuga}
    <div class="border-t border-line py-3"><p class="font-medium">{yuga.name}</p><p class="hint">{number(yuga.years)} years</p><p>{yuga.text}</p></div>
  {/each}
</section>

<section class="card">
  <h2>Larger scales</h2>
  {#each COSMOS.scales as scale}
    <div class="border-t border-line py-3"><p class="font-medium">{scale.name}</p><p class="hint">{number(scale.years)} years</p><p>{scale.text}</p><p class="hint">{scale.source}</p></div>
  {/each}
</section>

<section class="card">
  <h2>The fourteen Manus</h2>
  <ol class="list-decimal pl-6">
    {#each COSMOS.manus as manu, index}<li class={index + 1 === COSMOS.current.manvantara ? 'font-bold text-vermilion' : ''}>{manu}{index + 1 === COSMOS.current.manvantara ? ' (now)' : ''}</li>{/each}
  </ol>
  <p class="hint pt-2">Names of the later Manus vary between Puranas.</p>
</section>

<section class="card">
  <h2>The Vedantic view</h2>
  {#each COSMOS.vedanta as point}
    <div class="border-t border-line py-3"><p class="font-medium">{point.title}</p><p>{point.text}</p><p class="hint">{point.source}</p></div>
  {/each}
  <p class="hint">{COSMOS.differences}</p>
</section>

<section class="card">
  <h2>Units within a day</h2>
  <dl>{#each COSMOS.daily as u}<div class="row"><dt>{u.unit}</dt><dd>{u.length}</dd></div>{/each}</dl>
</section>
