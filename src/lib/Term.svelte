<script lang="ts">
  import { GLOSSARY } from './engine';
  import Info from './Info.svelte';

  let { id }: { id: string } = $props();
  const term = $derived(GLOSSARY[id]);
</script>

{#if term}<Info title={term.title} text={term.text} />{/if}
