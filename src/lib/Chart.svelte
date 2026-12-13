<script lang="ts">
  import { RASHIS, type Jatakam } from './engine';

  let { chart, showLagna }: { chart: Jatakam; showLagna: boolean } = $props();
  // South Indian square: fixed rashi boxes, clockwise from Meena at top left.
  const cells = [11, 0, 1, 2, 10, -1, -1, 3, 9, -1, -1, 4, 8, 7, 6, 5];
  const occupants = (rashi: number) => [...(showLagna ? [chart.lagna] : []), ...chart.grahas].filter((p) => p.rashi === rashi);
</script>

<div class="rashi-chart mx-auto grid aspect-square w-full max-w-md grid-cols-4 grid-rows-4 gap-0.5 rounded-lg border-2 border-saffron bg-maroon p-0.5">
  {#each cells as rashi}
    {#if rashi >= 0}
      <div class="min-w-0 p-1 {showLagna && chart.lagna.rashi === rashi ? 'bg-[#fdebc8]' : 'bg-[#fffdf7]'}">
        <div class="text-[11px] text-muted">{RASHIS[rashi]}</div>
        <div class="flex flex-wrap gap-1">
          {#each occupants(rashi) as p}
            <span class="rounded-full px-1.5 text-sm font-medium {p.code === 'La' ? 'bg-vermilion text-cream' : 'bg-sandal/30 text-maroon'}" title={p.name}>{p.code}</span>
          {/each}
        </div>
      </div>
    {/if}
  {/each}
  <div class="col-span-2 col-start-2 row-span-2 row-start-2 grid place-items-center bg-cream text-center">
    <p class="font-medium text-maroon">Rashi chart<br /><span class="text-lg">{chart.rashi}</span><br /><span class="text-sm text-muted">{chart.nakshatra}</span></p>
  </div>
</div>
