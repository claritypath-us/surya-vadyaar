<script lang="ts">
  import { checkBaseUrl, listModels, PRESETS, type Provider } from './engine';
  import Info from './Info.svelte';
  import { change, session } from './session.svelte';

  const blank = (): Provider => ({ id: crypto.randomUUID(), name: '', baseUrl: 'https://', model: '', apiKey: '' });
  const initial = (): Provider => ({ ...(session.profile?.providers.find((p) => p.id === session.profile?.providerId) ?? session.profile?.providers[0] ?? PRESETS[0]!) });

  let form = $state<Provider>(initial());
  let models = $state<string[]>([]);
  let message = $state('');

  const saved = $derived(session.profile?.providers ?? []);
  const unsaved = $derived(PRESETS.filter((p) => !saved.some((s) => s.id === p.id)));
  const isSaved = $derived(saved.some((p) => p.id === form.id));

  function show(p: Provider) {
    form = { ...p };
    models = [];
    message = '';
  }

  /** Switch to a saved provider, a preset, or a blank custom one. */
  function choose(id: string) {
    const found = saved.find((p) => p.id === id) ?? PRESETS.find((p) => p.id === id);
    show(found ? ($state.snapshot(found) as Provider) : blank());
  }

  async function save(event: SubmitEvent) {
    event.preventDefault();
    try {
      const next = $state.snapshot(form) as Provider;
      next.baseUrl = checkBaseUrl(next.baseUrl);
      next.apiKey = next.apiKey.trim();
      await change(session.profile!.id, (p) => {
        p.providers = [...p.providers.filter((x) => x.id !== next.id), next];
        p.providerId = next.id;
      });
      form = next;
      message = `${next.name} saved in this profile and set as default.`;
    } catch (error) {
      message = (error as Error).message;
    }
  }

  async function remove() {
    const id = form.id;
    await change(session.profile!.id, (p) => {
      p.providers = p.providers.filter((x) => x.id !== id);
      if (p.providerId === id) p.providerId = p.providers[0]?.id ?? '';
    });
    show(initial());
    message = 'Removed, along with its key.';
  }

  async function fetchModels() {
    message = 'Loading models…';
    try {
      models = await listModels($state.snapshot(form) as Provider);
      message = `${models.length} models. Pick one from the Model box.`;
    } catch (error) {
      message = (error as Error).message;
    }
  }
</script>

<form class="card space-y-4" onsubmit={save}>
  <h2>Your AI providers (optional) <Info title="Bring your own key" text="Add any OpenAI-compatible service and pay it directly, or not at all. LLM7 and a local Ollama need no key, though LLM7’s free allowance is small." /></h2>
  <label class="field"><span>Provider</span>
    <select value={form.id} onchange={(e) => choose(e.currentTarget.value)}>
      {#each saved as p}<option value={p.id}>{p.name}{p.id === session.profile?.providerId ? ' (default)' : ''}</option>{/each}
      {#each unsaved as p}<option value={p.id}>Add {p.name}</option>{/each}
      {#if !isSaved && !unsaved.some((p) => p.id === form.id)}<option value={form.id}>Custom (not saved)</option>{/if}
      <option value="custom">Add another service…</option>
    </select>
  </label>
  <label class="field"><span>Name</span><input bind:value={form.name} required /></label>
  <label class="field"><span>API address</span><input bind:value={form.baseUrl} required inputmode="url" /></label>
  <label class="field"><span>API key</span><input type="password" bind:value={form.apiKey} autocomplete="off" placeholder="Not needed for LLM7 or Ollama" /></label>
  <label class="field"><span>Model</span><input bind:value={form.model} list="models" required autocomplete="off" /></label>
  <datalist id="models">{#each models as m}<option value={m}></option>{/each}</datalist>
  <p class="hint">Keys are stored unencrypted in this browser. <Info title="Your key" text="It is sent only to the API address above. Don’t save one on a shared computer." /></p>
  <div class="flex flex-wrap gap-3">
    <button class="btn">Save</button>
    <button type="button" class="btn-quiet" onclick={fetchModels}>List models</button>
    <button type="button" class="btn-quiet" onclick={remove} disabled={!isSaved}>Remove</button>
  </div>
  {#if message}<p role="status">{message}</p>{/if}
</form>
