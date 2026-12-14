<script lang="ts">
  import { buildMessages, complete, listModels, templatesFor, parseTemplates, type Provider, type Template, type TemplateKind } from './engine';
  import Info from './Info.svelte';
  import { change, session } from './session.svelte';

  /** A finished answer. */
  export interface Answer { text: string; model: string; provider: string }

  let { kind, values, sendLabel, onsend }: {
    kind: TemplateKind;
    values: { chart?: string; question?: string; facts?: string };
    sendLabel: string;
    /** Called when sending starts; returns where to put the answer, so it lands with what was asked. */
    onsend: () => (answer: Answer) => Promise<void> | void;
  } = $props();

  const profile = $derived(session.profile);
  const custom = $derived.by((): { templates: Template[]; problem: string } => {
    try {
      return { templates: parseTemplates(profile?.templatesYaml ?? ''), problem: '' };
    } catch (error) {
      return { templates: [], problem: (error as Error).message };
    }
  });
  const templates = $derived(templatesFor(kind, custom.templates));
  // svelte-ignore state_referenced_locally
  let templateId = $state(templatesFor(kind)[0]!.id);
  const template = $derived(templates.find((t) => t.id === templateId) ?? templates[0]!);

  // Plain strings, so an edit survives anything that does not change the prompt itself.
  const builtSystem = $derived(buildMessages(template, values)[0].content);
  const builtUser = $derived(buildMessages(template, values)[1].content);
  let system = $derived(builtSystem);
  let user = $derived(builtUser);
  const edited = $derived(system !== builtSystem || user !== builtUser);

  let providerId = $derived(profile?.providerId ?? '');
  const provider = $derived(profile?.providers.find((p) => p.id === providerId) ?? profile?.providers[0]);
  let model = $derived(provider?.model ?? '');
  let models = $state<string[]>([]);
  let busy = $state(false);
  let status = $state('');
  let error = $state('');

  const host = $derived(provider && URL.canParse(provider.baseUrl) ? new URL(provider.baseUrl).host : '');

  async function fetchModels() {
    if (!provider) return;
    status = 'Loading models…';
    error = '';
    try {
      models = await listModels($state.snapshot(provider) as Provider);
      status = `${models.length} models. Clear the Model box to see them all.`;
    } catch (problem) {
      status = '';
      error = (problem as Error).message;
    }
  }

  async function send() {
    if (!provider || !profile) return;
    const using = { ...($state.snapshot(provider) as Provider), model: model.trim() };
    const owner = profile.id;
    const deliver = onsend();
    busy = true;
    error = '';
    status = '';
    try {
      const reply = await complete(using, [{ role: 'system', content: system }, { role: 'user', content: user }]);
      // Remember the choice for next time.
      await change(owner, (p) => {
        p.providerId = using.id;
        const saved = p.providers.find((x) => x.id === using.id);
        if (saved) saved.model = using.model;
      });
      await deliver({ text: reply.text, model: reply.model, provider: using.name });
    } catch (problem) {
      error = problem instanceof Error ? problem.message : 'No answer was received.';
    } finally {
      busy = false;
    }
  }

  async function copy() {
    error = '';
    try {
      await navigator.clipboard.writeText(`${system}\n\n${user}`);
      status = 'Copied. Paste it into any AI chat you use.';
    } catch {
      error = 'Could not copy. Select the text in the boxes instead.';
    }
  }
</script>

<div class="space-y-3">
  <label class="field"><span>Style</span>
    <select bind:value={() => template.id, (v) => (templateId = v)}>
      {#each templates as t}<option value={t.id}>{t.name}</option>{/each}
    </select>
  </label>
  {#if custom.problem}<p class="text-vermilion">Your templates were skipped: {custom.problem}</p>{/if}
  <p class="hint">The whole prompt <Info title="The whole prompt" text="These two boxes are exactly what is sent, with nothing added. Change anything you like first." /></p>
  <label class="field"><span>Instructions to the AI</span><textarea rows="6" bind:value={system}></textarea></label>
  <label class="field"><span>Your request</span><textarea rows="12" bind:value={user}></textarea></label>
  {#if edited}<button class="btn-quiet" onclick={() => { system = builtSystem; user = builtUser; }}>Undo my changes</button>{/if}

  {#if provider}
    <div class="grid gap-3 sm:grid-cols-2">
      <label class="field"><span>Provider</span>
        <select bind:value={() => provider.id, (v) => { providerId = v; models = []; }}>
          {#each profile?.providers ?? [] as p}<option value={p.id}>{p.name}</option>{/each}
        </select>
      </label>
      <label class="field"><span>Model</span><input bind:value={model} list="models-{kind}" autocomplete="off" /></label>
      <datalist id="models-{kind}">{#each models as m}<option value={m}></option>{/each}</datalist>
    </div>
    <p class="hint">Sends to {host || 'the provider'} with your key.</p>
  {:else}
    <p class="hint"><a class="text-maroon underline" href="#/profile">Add your AI provider</a>, or copy the prompt.</p>
  {/if}
  <div class="flex flex-wrap gap-3">
    {#if provider}
      <button class="btn" onclick={send} disabled={busy || !model.trim() || !user.trim()}>{busy ? 'Waiting… this can take a minute' : sendLabel}</button>
      <button class="btn-quiet" onclick={fetchModels}>List models</button>
    {/if}
    <button class="btn-quiet" onclick={copy}>Copy prompt</button>
  </div>
  {#if status}<p role="status">{status}</p>{/if}
  {#if error}<p class="text-vermilion" role="alert">{error}</p>{/if}
</div>
