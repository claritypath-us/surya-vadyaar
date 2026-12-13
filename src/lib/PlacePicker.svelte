<script lang="ts">
  import type { Place } from './engine';
  import { searchPlaces } from './places';

  let { place = $bindable(), label, onpick }: { place: Place | null; label: string; onpick?: (p: Place) => void } = $props();
  let query = $state('');
  let results = $state<Place[]>([]);
  let message = $state('');

  async function search() {
    const asked = query;
    try {
      const found = await searchPlaces(asked);
      if (asked !== query) return;
      results = found;
      message = asked.length > 1 && !found.length ? 'No city found. Try the nearest large town.' : '';
    } catch {
      message = 'The city list could not be loaded.';
    }
  }

  function pick(p: Place) {
    place = p;
    query = '';
    results = [];
    onpick?.(p);
  }
</script>

<label class="field">
  <span>{label}</span>
  <input bind:value={query} oninput={search} placeholder={place ? place.name : 'Type a city'} autocomplete="off" />
</label>
{#if place}<p class="hint">{place.name} · {place.timeZone}</p>{/if}
{#if message}<p class="hint">{message}</p>{/if}
{#if results.length}
  <ul class="card divide-y divide-line !p-0">
    {#each results as result}
      <li><button type="button" class="block min-h-11 w-full px-4 py-2 text-left hover:bg-cream" onclick={() => pick(result)}>{result.name}</button></li>
    {/each}
  </ul>
{/if}
