<script lang="ts">
  // Headings, bullets and bold only. Text is always escaped by Svelte, so model output cannot inject HTML.
  let { text }: { text: string } = $props();
  const blocks = $derived(text.split('\n').map((line) => line.trim()).filter((line) => line && !/^([-*_])\1{2,}$/.test(line)).map((line) => {
    const heading = /^#{1,6}\s+(.*)/.exec(line);
    const bullet = /^(?:[-*•]|\d+\.)\s+(.*)/.exec(line);
    const content = heading?.[1] ?? bullet?.[1] ?? line;
    return { kind: heading ? 'heading' : bullet ? 'bullet' : 'text', parts: content.split('**') };
  }));
</script>

{#snippet rich(parts: string[])}
  {#each parts as part, i}{#if i % 2}<strong>{part}</strong>{:else}{part}{/if}{/each}
{/snippet}

{#each blocks as block}
  {#if block.kind === 'heading'}<h3 class="pt-4 font-medium text-maroon">{@render rich(block.parts)}</h3>
  {:else if block.kind === 'bullet'}<p class="pt-1 pl-5 -indent-3">• {@render rich(block.parts)}</p>
  {:else}<p class="pt-2">{@render rich(block.parts)}</p>{/if}
{/each}
