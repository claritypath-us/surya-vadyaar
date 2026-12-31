<script lang="ts">
  import { ROOTS_DISCLAIMER, vedicRoots, type Recorded, type VedicRoots } from './engine';
  import Info from './Info.svelte';

  let { roots }: { roots: Partial<VedicRoots> & { recorded?: Recorded } } = $props();
  const rows = $derived(vedicRoots(roots));
</script>

{#if rows.length}
  <dl>
    {#each rows as row (row.key)}
      <div class="row"><dt>{row.label} {#if row.help}<Info title={row.help.title} text={row.help.text} />{/if}</dt><dd>{#if row.href}<a class="underline" href={row.href} target="_blank" rel="noopener noreferrer">{row.value}</a>{:else}{row.value}{/if}</dd></div>
    {/each}
  </dl>
  <p class="hint pt-2">{ROOTS_DISCLAIMER}</p>
{/if}
