<script lang="ts">
  import { COSMOS, cosmicPosition, type Place } from '../engine';
  import Info from '../Info.svelte';

  let { place, today }: { place: Place; today: string } = $props();
  const now = $derived(cosmicPosition(today, place));
  const number = (n: number) => n.toLocaleString('en-US');
  const short = (n: number) => new Intl.NumberFormat('en-US', { notation: 'compact', compactDisplay: 'long', maximumFractionDigits: 2 }).format(n);
  const here = $derived([
    ['Kali Yuga', now.kaliElapsed, COSMOS.yugas[3]!.years],
    ['28th Mahayuga', now.mahayugaElapsed, COSMOS.scales[0]!.years],
    [`7th Manvantara (${now.manu})`, now.manvantaraElapsed, COSMOS.scales[1]!.years],
    ['This Kalpa', now.kalpaElapsed, COSMOS.scales[2]!.years],
  ] as [string, number, number][]);
</script>

<section class="card">
  <h2>Where we are
    <Info title="Where we are">
      <span class="block">The {COSMOS.current.brahmaYear}st year of the present Brahma, in the Shvetavaraha Kalpa, the Manvantara of {now.manu}, its 28th Mahayuga, in the first quarter of Kali Yuga.</span>
      <span class="mt-2 block italic">{now.sankalpa}</span>
    </Info>
  </h2>
  {#each here as [name, done, total]}
    <div class="pt-3">
      <div class="flex justify-between gap-3"><span class="font-medium">{name}</span><span class="hint">{((100 * done) / total).toFixed(1)}%</span></div>
      <progress class="meter" value={done} max={total} aria-label={name}></progress>
      <p class="hint">Year {number(done)} of {number(total)}</p>
    </div>
  {/each}
</section>

<section class="card">
  <h2>The four yugas</h2>
  <div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
    {#each COSMOS.yugas as yuga, index}
      <div class="rounded-xl border border-line p-3 {index === 3 ? 'bg-sandal/30' : ''}">
        <p class="font-medium text-maroon">{yuga.name.replace(' Yuga', '')} <Info title={yuga.name} text={yuga.text} /></p>
        <p class="hint">{short(yuga.years)} years</p>
      </div>
    {/each}
  </div>
</section>

<section class="card">
  <h2>Larger scales</h2>
  <dl>
    {#each COSMOS.scales as scale}
      <div class="row">
        <dt>{scale.name}
          <Info title={scale.name}>
            <span class="block">{scale.text}</span>
            <span class="hint mt-1 block">{number(scale.years)} years · {scale.source}</span>
          </Info>
        </dt>
        <dd>{short(scale.years)}</dd>
      </div>
    {/each}
  </dl>
</section>

<section class="card">
  <h2>The fourteen Manus <Info title="The Manus" text="Each rules one manvantara. Names of the later Manus vary between Puranas." /></h2>
  <ol class="flex flex-wrap gap-1.5">
    {#each COSMOS.manus as manu, index}
      <li class="rounded-full border px-3 py-1 text-sm {index + 1 === COSMOS.current.manvantara ? 'border-maroon bg-maroon text-cream' : 'border-line'}" aria-current={index + 1 === COSMOS.current.manvantara}>{index + 1}. {manu}</li>
    {/each}
  </ol>
</section>

<section class="card">
  <h2>The Vedantic view <Info title="Traditions differ" text={COSMOS.differences} /></h2>
  {#each COSMOS.vedanta as point}
    <p class="border-t border-line py-2">{point.title}
      <Info title={point.title}>
        <span class="block">{point.text}</span>
        <span class="hint mt-1 block">{point.source}</span>
      </Info>
    </p>
  {/each}
</section>

<section class="card">
  <h2>Units within a day</h2>
  <dl>{#each COSMOS.daily as u}<div class="row"><dt>{u.unit}</dt><dd>{u.length}</dd></div>{/each}</dl>
</section>
