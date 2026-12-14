<script lang="ts">
  import { ROOTS_DISCLAIMER, vedicRoots, type VedicRoots } from './engine';
  import Info from './Info.svelte';

  let { roots }: { roots: Partial<VedicRoots> } = $props();
  const rows = $derived(vedicRoots(roots));
</script>

{#if rows.length}
  <dl>
    {#each rows as row (row.key)}
      <div class="row"><dt>{row.label} {#if row.help}<Info title={row.help.title} text={row.help.text} />{/if}</dt><dd>{row.value}</dd></div>
    {/each}
  </dl>
  <p class="hint pt-2">{ROOTS_DISCLAIMER}</p>
{/if}
