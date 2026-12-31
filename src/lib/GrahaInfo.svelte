<script lang="ts">
  import { asset } from './assets';
  import { NAVAGRAHA, RASHIS, type Position } from './engine';
  import Info from './Info.svelte';

  let { graha, size = 32, code = false }: {
    graha: Position;
    size?: number;
    /** Show the two-letter code under the medallion, as on the chart. */
    code?: boolean;
  } = $props();
  const hasta = $derived(NAVAGRAHA[graha.code]);
  const image = (file: string) => asset(`graha/${file}`);
</script>

{#if hasta}
  <Info title="{graha.name} · {hasta.name.replace(' Hasta', '')}" triggerClass="flex flex-col items-center">
    {#snippet trigger()}
      <img src={image(hasta.icon)} alt={graha.name} width={size} height={size} class="rounded-full" />
      {#if code}<span class="text-xs leading-tight font-bold text-maroon">{graha.code}{graha.retrograde && graha.code !== 'Ra' && graha.code !== 'Ke' ? ' ℞' : ''}</span>{/if}
    {/snippet}
    <span class="mb-2 flex items-center gap-3">
      <img src={image(hasta.icon)} alt="" width="72" height="72" class="rounded-full" />
      <span>
        <span class="block font-medium">{RASHIS[graha.rashi]} {graha.degree.toFixed(1)}°</span>
        <span class="hint block">{graha.nakshatra} pada {graha.pada}{graha.retrograde ? ', retrograde' : ''}</span>
        <span class="hint block">{hasta.alternative_names.filter((n) => n !== graha.name).join(', ')}</span>
      </span>
    </span>
    <span class="block font-medium text-maroon">{hasta.name}</span>
    <span class="block">Left hand: {hasta.gestures.left_hand}</span>
    <span class="block">Right hand: {hasta.gestures.right_hand}</span>
    <span class="hint mt-1 block">{hasta.instructions}</span>
    <span class="mt-2 block italic">{hasta.shlokam}</span>
  </Info>
{/if}
