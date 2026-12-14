<script lang="ts">
  import Info from './Info.svelte';

  let { title, hint, value, example, check, onsave }: {
    title: string;
    hint: string;
    value: string;
    example: string;
    /** Throws with a readable message when the text is not acceptable. */
    check: (text: string) => void;
    onsave: (text: string) => Promise<void>;
  } = $props();
  let text = $derived(value);
  let message = $state('');

  async function save() {
    try {
      check(text);
      await onsave(text);
      message = 'Saved in this profile.';
    } catch (error) {
      message = (error as Error).message;
    }
  }
</script>

<details class="card">
  <summary class="min-h-11 py-2 text-lg font-medium text-maroon">{title}</summary>
  <div class="space-y-3 pt-2">
    <p class="hint">YAML <Info {title} text={hint} /></p>
    <textarea rows="10" class="font-mono text-sm" spellcheck="false" bind:value={text} placeholder={example} aria-label={title}></textarea>
    <div class="flex flex-wrap gap-3">
      <button class="btn" onclick={save}>Save</button>
      {#if !text.trim()}<button class="btn-quiet" onclick={() => (text = example)}>Start from an example</button>{/if}
    </div>
    {#if message}<p role="status">{message}</p>{/if}
  </div>
</details>
