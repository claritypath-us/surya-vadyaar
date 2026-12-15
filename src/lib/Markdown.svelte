<script lang="ts">
  import { parseMarkdown, type Span } from './markdown';

  /**
   * Draws a model reply as headings, paragraphs, lists, tables, quotes and
   * emphasis. Text is always escaped by Svelte and links must be http(s), so a
   * reply cannot inject HTML.
   */
  let { text }: { text: string } = $props();
  const blocks = $derived(parseMarkdown(text));
</script>

{#snippet rich(spans: Span[])}
  {#each spans as s}
    {#if s.href}<a href={s.href} target="_blank" rel="noopener noreferrer" class="underline"><span class:font-bold={s.bold} class:italic={s.italic}>{s.text}</span></a>
    {:else if s.code}<code class="rounded bg-sandal/30 px-1 text-[0.9em]">{s.text}</code>
    {:else if s.bold || s.italic}<span class:font-bold={s.bold} class:italic={s.italic}>{s.text}</span>
    {:else}{s.text}{/if}
  {/each}
{/snippet}

{#each blocks as block}
  {#if block.kind === 'heading'}
    <svelte:element this={block.level <= 2 ? 'h3' : 'h4'} class={block.level <= 2 ? 'md-heading' : 'mt-3 font-bold text-maroon'}>{@render rich(block.spans)}</svelte:element>
  {:else if block.kind === 'paragraph'}<p class="pt-2">{@render rich(block.spans)}</p>
  {:else if block.kind === 'quote'}<blockquote class="mt-2 border-l-4 border-sandal pl-3 italic">{@render rich(block.spans)}</blockquote>
  {:else if block.kind === 'rule'}<hr class="my-3 border-line" />
  {:else if block.kind === 'list'}
    <ul class="pt-1">
      {#each block.items as item}
        <li class="flex gap-2 pt-1" style:padding-left="{item.depth * 1.25}rem"><span class="shrink-0 text-maroon">{item.marker}</span><span class="min-w-0">{@render rich(item.spans)}</span></li>
      {/each}
    </ul>
  {:else if block.kind === 'table'}
    <div class="mt-2 overflow-x-auto">
      <table class="w-full border-collapse text-left text-sm">
        <thead><tr>{#each block.head as cell, c}<th class="border-b-2 border-sandal px-2 py-1 text-maroon" style:text-align={block.align[c]}>{@render rich(cell)}</th>{/each}</tr></thead>
        <tbody>
          {#each block.rows as row}
            <tr class="border-b border-line">{#each row as cell, c}<td class="px-2 py-1 align-top" style:text-align={block.align[c]}>{@render rich(cell)}</td>{/each}</tr>
          {/each}
        </tbody>
      </table>
    </div>
  {/if}
{/each}
