<script lang="ts">
  import { onMount } from 'svelte';
  import { localDate, type Place } from './lib/engine';
  import { listProfiles, loadPlace, savePlace, type Profile } from './lib/db';
  import PlacePicker from './lib/PlacePicker.svelte';
  import Today from './lib/views/Today.svelte';
  import Jatakam from './lib/views/Jatakam.svelte';
  import Calendar from './lib/views/Calendar.svelte';
  import Ask from './lib/views/Ask.svelte';
  import Cosmos from './lib/views/Cosmos.svelte';
  import Data from './lib/views/Data.svelte';

  const DEFAULT_PLACE: Place = { name: 'Chennai, Tamil Nadu, India', lat: 13.0878, lon: 80.2785, elevation: 0, timeZone: 'Asia/Kolkata' };
  const TABS = [['today', 'Today'], ['jatakam', 'Jatakam'], ['calendar', 'Calendar'], ['cosmos', 'Cosmos'], ['ask', 'Ask'], ['data', 'My data']] as const;

  let tab = $state(location.hash.slice(2) || 'today');
  let place = $state<Place | null>(DEFAULT_PLACE);
  let profiles = $state<Profile[]>([]);
  let ready = $state(false);
  let storageError = $state(false);
  let changingPlace = $state(false);
  const today = $derived(localDate(new Date(), (place ?? DEFAULT_PLACE).timeZone));

  async function refresh() {
    profiles = (await listProfiles()).sort((a, b) => a.name.localeCompare(b.name));
    place = (await loadPlace()) ?? DEFAULT_PLACE;
  }

  onMount(() => {
    refresh().catch(() => (storageError = true)).finally(() => (ready = true));
    const route = () => (tab = location.hash.slice(2) || 'today');
    window.addEventListener('hashchange', route);
    return () => window.removeEventListener('hashchange', route);
  });

  async function picked(p: Place) {
    changingPlace = false;
    await savePlace({ ...p }).catch(() => (storageError = true));
  }
</script>

<header class="bg-maroon text-cream">
  <div class="mx-auto flex max-w-2xl items-center gap-3 px-4 py-3">
    <img src="{import.meta.env.BASE_URL}brand/surya-vadyaar.png" alt="Surya Vadyaar" class="size-16 rounded-full ring-2 ring-saffron" />
    <div>
      <h1 class="text-2xl font-medium tracking-wide">SURYA VADYAAR</h1>
      <p class="text-sm text-sandal">Panchangam, jatakam and Vedic roots</p>
    </div>
  </div>
  <nav class="border-t-4 border-saffron bg-cream">
    <div class="mx-auto grid max-w-2xl grid-cols-3 sm:grid-cols-6">
      {#each TABS as [id, label]}
        <a href="#/{id}" class="tab" class:tab-on={tab === id} aria-current={tab === id ? 'page' : undefined}>{label}</a>
      {/each}
    </div>
  </nav>
</header>

<main class="mx-auto max-w-2xl space-y-5 px-4 py-6">
  {#if storageError}<p class="card text-vermilion">This browser is not allowing storage, so nothing you enter will be kept.</p>{/if}
  {#if ready && place}
    {#if tab !== 'data'}
      <button class="min-h-11 text-left text-maroon underline" onclick={() => (changingPlace = !changingPlace)}>Times for {place.name}. Change</button>
      {#if changingPlace}<PlacePicker bind:place label="Where are you?" onpick={picked} />{/if}
    {/if}
    {#key `${place.lat},${place.lon}`}
      {#if tab === 'jatakam'}<Jatakam {profiles} {place} {today} onchange={refresh} />
      {:else if tab === 'calendar'}<Calendar {profiles} {place} {today} />
      {:else if tab === 'cosmos'}<Cosmos {place} {today} />
      {:else if tab === 'ask'}<Ask {place} {today} />
      {:else if tab === 'data'}<Data {profiles} onchange={refresh} />
      {:else}<Today {place} {today} />{/if}
    {/key}
  {/if}
</main>
