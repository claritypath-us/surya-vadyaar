<script lang="ts">
  import { NAVAGRAHA, RASHIS, type Jatakam } from './engine';
  import GrahaInfo from './GrahaInfo.svelte';

  /**
   * The birth chart in the South Indian square, with each house named by what
   * it governs, the lagna marked, and a key to the nine grahas below.
   * `showLagna` is false when the birth time is unknown: the houses depend on
   * the lagna, so only the rashi names are shown then.
   */
  let { chart, showLagna, name = '' }: { chart: Jatakam; showLagna: boolean; name?: string } = $props();

  // Fixed rashi boxes, clockwise from Meena at top left; -1 is the centre.
  const cells = [11, 0, 1, 2, 10, -1, -1, 3, 9, -1, -1, 4, 8, 7, 6, 5];
  const HOUSES = ['Self', 'Possessions', 'Memory', 'Home', 'Joy', 'Health', 'Partner', 'Longevity', 'Karma', 'Occupation', 'Prosperity', 'Spiritual'];
  /** What each graha stands for, shown in the key. */
  const MEANING: Record<string, string> = { Su: 'Life', Mo: 'Emotions', Ma: 'Energy', Me: 'Intelligence', Ju: 'Fortune', Ve: 'Pleasure', Sa: 'Hardship', Ra: 'Travel', Ke: 'Ancestors' };

  /** House number, 1 to 12, of a rashi counted from the lagna. */
  const house = (rashi: number) => ((rashi - chart.lagna.rashi + 12) % 12) + 1;
  const isLagna = (rashi: number) => showLagna && chart.lagna.rashi === rashi;
  const image = (file: string) => `${import.meta.env.BASE_URL}graha/${file}`;
</script>

<figure class="space-y-3">
  <figcaption class="text-center">
    <span class="text-xs tracking-widest text-sandal uppercase">Vedic astrology chart</span>
    {#if name}<span class="block text-lg font-bold text-maroon">{name}</span>{/if}
  </figcaption>

  <div class="rashi-chart -mx-2 sm:mx-auto grid w-[calc(100%+1rem)] max-w-2xl auto-rows-fr sm:w-full grid-cols-4 gap-0.5 rounded-lg border-2 border-saffron bg-maroon p-0.5">
    {#each cells as rashi}
      {#if rashi >= 0}
        {@const lagna = isLagna(rashi)}
        <div class="rashi-cell relative min-h-[7.5rem] min-w-0 p-1 sm:min-h-[9rem] sm:p-2 {lagna ? 'bg-[#fdebc8]' : 'bg-[#fffdf7]'}">
          {#if lagna}<span class="lagna-mark" aria-hidden="true"></span>{/if}
          <div class="leading-tight uppercase">
            <span class="block text-[9px] font-bold tracking-normal break-words text-maroon sm:text-xs sm:tracking-wide">{#if showLagna}{String(house(rashi)).padStart(2, '0')} {HOUSES[house(rashi) - 1]}{:else}{RASHIS[rashi]}{/if}</span>
            {#if showLagna}<span class="block text-[9px] text-muted normal-case sm:text-[11px]">{RASHIS[rashi]}</span>{/if}
          </div>
          <div class="mt-1 flex flex-wrap items-center justify-center gap-0.5">
            {#if lagna}<span class="rounded-full bg-vermilion px-2 text-sm font-medium text-cream" title="Lagna, the ascendant">Asc</span>{/if}
            {#each chart.grahas.filter((p) => p.rashi === rashi) as graha}<GrahaInfo {graha} size={34} code />{/each}
          </div>
        </div>
      {/if}
    {/each}
    <div class="col-span-2 col-start-2 row-span-2 row-start-2 grid place-items-center bg-cream p-2 text-center">
      <p class="font-medium text-maroon">
        <img src="{import.meta.env.BASE_URL}brand/surya-vadyaar.png" alt="" class="mx-auto mb-1 size-10 sm:size-14 rounded-full ring-2 ring-saffron" />
        {#if name}<span class="block text-xs font-bold tracking-wide uppercase sm:text-base">{name}</span>{/if}
        <span class="block text-xs sm:text-base">{chart.nakshatra} <span class="text-sandal">|</span> {chart.rashi}{showLagna ? ` | ${RASHIS[chart.lagna.rashi]}` : ''}</span>
        <span class="block text-xs font-normal text-muted">Star | Moon sign{showLagna ? ' | Lagna' : ''}</span>
      </p>
    </div>
  </div>

  <ul class="graha-key mx-auto grid max-w-2xl grid-cols-3 gap-x-1 gap-y-2 text-center sm:grid-cols-9" aria-label="Key to the grahas">
    {#each chart.grahas as g}
      {@const hasta = NAVAGRAHA[g.code]}
      <li class="min-w-0">
        {#if hasta}<img src={image(hasta.icon)} alt="" width="40" height="40" class="mx-auto rounded-full" />{/if}
        <span class="block text-sm leading-tight font-bold text-maroon">{g.name}</span>
        <span class="block text-[10px] tracking-wide text-muted uppercase">{MEANING[g.code] ?? ''}</span>
      </li>
    {/each}
  </ul>
  <p class="text-center text-xs text-muted italic">Tap a graha for its position and hasta. Shown for information and tradition, not as advice.</p>
</figure>

<style>
  /* A short diagonal at the cell's top-right corner marks the lagna. */
  .lagna-mark {
    position: absolute;
    top: 0;
    right: 0;
    width: 22px;
    height: 22px;
    background: linear-gradient(to bottom left, transparent calc(50% - 1px), var(--color-vermilion) calc(50% - 1px), var(--color-vermilion) calc(50% + 1px), transparent calc(50% + 1px));
  }
</style>
