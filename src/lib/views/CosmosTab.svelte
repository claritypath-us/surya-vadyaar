<script lang="ts">
  import type { Place } from '../engine';
  import Cosmos from './Cosmos.svelte';
  import Timeline from './Timeline.svelte';

  /** The Cosmos tab: the cosmic time scales and the timeline, one at a time. */
  let { view, place, today }: { view: 'cosmos' | 'timeline'; place: Place; today: string } = $props();
</script>

<nav class="seg no-print" aria-label="Cosmos views">
  {#each [['cosmos', 'Where we are'], ['timeline', 'Timeline']] as const as [id, label]}
    <a href="#/{id}" class:seg-on={view === id} aria-current={view === id ? 'page' : undefined}>{label}</a>
  {/each}
</nav>

{#if view === 'timeline'}<Timeline {place} {today} />{:else}<Cosmos {place} {today} />{/if}
