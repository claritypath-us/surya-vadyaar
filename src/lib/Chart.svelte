<script lang="ts">
  import { RASHIS, type Jatakam } from './engine';
  import GrahaInfo from './GrahaInfo.svelte';

  let { chart, showLagna }: { chart: Jatakam; showLagna: boolean } = $props();
  // South Indian square: fixed rashi boxes, clockwise from Meena at top left.
  const cells = [11, 0, 1, 2, 10, -1, -1, 3, 9, -1, -1, 4, 8, 7, 6, 5];
</script>

<div class="rashi-chart mx-auto grid w-full max-w-md auto-rows-fr grid-cols-4 gap-0.5 rounded-lg border-2 border-saffron bg-maroon p-0.5">
  {#each cells as rashi}
    {#if rashi >= 0}
      <div class="rashi-cell min-h-[5.5rem] min-w-0 p-1 {showLagna && chart.lagna.rashi === rashi ? 'bg-[#fdebc8]' : 'bg-[#fffdf7]'}">
        <div class="text-[11px] text-muted">{RASHIS[rashi]}</div>
        <div class="flex flex-wrap items-center justify-center gap-0.5">
          {#if showLagna && chart.lagna.rashi === rashi}<span class="rounded-full bg-vermilion px-2 text-sm font-medium text-cream" title="Lagna">La</span>{/if}
          {#each chart.grahas.filter((p) => p.rashi === rashi) as graha}<GrahaInfo {graha} size={30} code />{/each}
        </div>
      </div>
    {/if}
  {/each}
  <div class="col-span-2 col-start-2 row-span-2 row-start-2 grid place-items-center bg-cream text-center">
    <p class="font-medium text-maroon">Rashi chart<br /><span class="text-lg">{chart.rashi}</span><br /><span class="text-sm text-muted">{chart.nakshatra}</span></p>
  </div>
</div>
