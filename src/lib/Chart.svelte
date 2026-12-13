<script lang="ts">
  import { RASHIS, type Jatakam } from './engine';

  let { chart, showLagna }: { chart: Jatakam; showLagna: boolean } = $props();
  // South Indian square: fixed rashi boxes, clockwise from Meena at top left.
  const cells = [11, 0, 1, 2, 10, -1, -1, 3, 9, -1, -1, 4, 8, 7, 6, 5];
  const occupants = (rashi: number) => [...(showLagna ? [chart.lagna] : []), ...chart.grahas].filter((p) => p.rashi === rashi).map((p) => p.code);
</script>

<div class="grid aspect-square grid-cols-4 grid-rows-4 border-2 border-maroon">
  {#each cells as rashi}
    {#if rashi >= 0}
      <div class="min-w-0 border border-maroon/40 p-1">
        <div class="text-[11px] text-muted">{RASHIS[rashi]}</div>
        <div class="flex flex-wrap gap-x-1.5 font-medium">{#each occupants(rashi) as code}<span class:text-vermilion={code === 'La'}>{code}</span>{/each}</div>
      </div>
    {/if}
  {/each}
  <div class="col-span-2 col-start-2 row-span-2 row-start-2 grid place-items-center border border-maroon/40 text-center">
    <p class="font-medium text-maroon">Rashi<br /><span class="text-sm text-muted">{chart.rashi}</span></p>
  </div>
</div>
