<script lang="ts">
  import { onMount } from 'svelte';
  import { loadLlm, saveLlm } from './db';
  import { activeProvider, checkBaseUrl, listModels, PRESETS, type LlmSettings, type Provider } from './llm';

  let settings = $state<LlmSettings | null>(null);
  let form = $state<Provider | null>(null);
  let models = $state<string[]>([]);
  let message = $state('');

  function show(p: Provider) {
    form = { ...p };
    models = [];
    message = '';
  }

  onMount(async () => {
    settings = await loadLlm();
    show(activeProvider(settings));
  });

  /** Switch to a saved provider, a preset, or a blank custom one. */
  function choose(id: string) {
    const found = settings?.providers.find((p) => p.id === id) ?? PRESETS.find((p) => p.id === id);
    show(found ? $state.snapshot(found) as Provider : { id: crypto.randomUUID(), name: '', baseUrl: 'https://', model: '', apiKey: '' });
  }

  async function save(event: SubmitEvent) {
    event.preventDefault();
    if (!settings || !form) return;
    try {
      const saved = $state.snapshot(form) as Provider;
      saved.baseUrl = checkBaseUrl(saved.baseUrl);
      saved.apiKey = saved.apiKey.trim();
      const next: LlmSettings = { providers: [...($state.snapshot(settings).providers as Provider[]).filter((p) => p.id !== saved.id), saved], activeId: saved.id };
      await saveLlm(next);
      settings = next;
      form = { ...saved };
      message = `${saved.name} is now used for readings.`;
    } catch (error) {
      message = (error as Error).message;
    }
  }

  async function remove() {
    if (!settings || !form) return;
    const providers = ($state.snapshot(settings).providers as Provider[]).filter((p) => p.id !== form!.id);
    const next: LlmSettings = { providers: providers.length ? providers : [{ ...PRESETS[0]! }], activeId: providers[0]?.id ?? PRESETS[0]!.id };
    await saveLlm(next);
    settings = next;
    show(activeProvider(next));
    message = 'Removed, along with its key.';
  }

  async function fetchModels() {
    if (!form) return;
    message = 'Loading models…';
    try {
      models = await listModels($state.snapshot(form) as Provider);
      message = `${models.length} models. Pick one from the Model box.`;
    } catch (error) {
      message = (error as Error).message;
    }
  }

  const unsaved = $derived(PRESETS.filter((p) => !settings?.providers.some((s) => s.id === p.id)));
</script>

{#if settings && form}
  <form class="card space-y-4" onsubmit={save}>
    <h2>AI provider for readings</h2>
    <p class="hint">Any OpenAI-compatible service. LLM7 accepts requests without a key, but its free allowance is small and often used up. If so, wait, or add a key from LLM7 or another provider.</p>
    <label class="field"><span>Provider</span>
      <select value={form.id} onchange={(e) => choose(e.currentTarget.value)}>
        {#each settings.providers as p}<option value={p.id}>{p.name}{p.id === settings.activeId ? ' (in use)' : ''}</option>{/each}
        {#each unsaved as p}<option value={p.id}>Add {p.name}</option>{/each}
        {#if !settings.providers.some((p) => p.id === form!.id) && !unsaved.some((p) => p.id === form!.id)}<option value={form.id}>Custom (not saved)</option>{/if}
        <option value="custom">Add another service…</option>
      </select>
    </label>
    <label class="field"><span>Name</span><input bind:value={form.name} required /></label>
    <label class="field"><span>API address</span><input bind:value={form.baseUrl} required inputmode="url" /></label>
    <label class="field"><span>API key</span><input type="password" bind:value={form.apiKey} autocomplete="off" placeholder="Optional for LLM7 and Ollama" /></label>
    <label class="field"><span>Model</span><input bind:value={form.model} list="models" required autocomplete="off" /></label>
    <datalist id="models">{#each models as m}<option value={m}></option>{/each}</datalist>
    <p class="hint">The key is kept in this browser only, is sent only to the address above, and is left out of backups. Don’t save one on a shared computer.</p>
    <div class="flex flex-wrap gap-3">
      <button class="btn">Save and use</button>
      <button type="button" class="btn-quiet" onclick={fetchModels}>List models</button>
      <button type="button" class="btn-quiet" onclick={remove} disabled={!settings.providers.some((p) => p.id === form!.id)}>Remove</button>
    </div>
    {#if message}<p role="status">{message}</p>{/if}
  </form>
{/if}
