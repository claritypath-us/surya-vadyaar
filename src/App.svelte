<script lang="ts">
  import { onMount } from 'svelte';
  import { localDate, type Place } from './lib/engine';
  import { loadPlace, migrate, savePlace } from './lib/db';
  import { change, restore, session } from './lib/session.svelte';
  import PlacePicker from './lib/PlacePicker.svelte';
  import Today from './lib/views/Today.svelte';
  import Jatakam from './lib/views/Jatakam.svelte';
  import Calendar from './lib/views/Calendar.svelte';
  import Ask from './lib/views/Ask.svelte';
  import Cosmos from './lib/views/Cosmos.svelte';
  import Profile from './lib/views/Profile.svelte';
  import Timeline from './lib/views/Timeline.svelte';

  const DEFAULT_PLACE: Place = { name: 'Chennai, Tamil Nadu, India', lat: 13.0878, lon: 80.2785, elevation: 0, timeZone: 'Asia/Kolkata' };
  const TABS = [['today', 'Today'], ['jatakam', 'Jatakam'], ['calendar', 'Calendar'], ['timeline', 'Timeline'], ['cosmos', 'Cosmos'], ['ask', 'Ask'], ['profile', 'Profile']] as const;

  let tab = $state(location.hash.slice(2) || 'today');
  let devicePlace = $state<Place | null>(null);
  let ready = $state(false);
  let storageError = $state('');
  let changingPlace = $state(false);
  const place = $derived(session.profile?.place ?? devicePlace ?? DEFAULT_PLACE);
  const today = $derived(localDate(new Date(), place.timeZone));
  const failed = (error: unknown) => (storageError = error instanceof Error ? error.message : 'Storage is not available.');

  async function load() {
    await migrate();
    devicePlace = await loadPlace();
    await restore();
  }

  onMount(() => {
    load().catch(failed).finally(() => (ready = true));
    const route = () => (tab = location.hash.slice(2) || 'today');
    window.addEventListener('hashchange', route);
    return () => window.removeEventListener('hashchange', route);
  });

  async function picked(p: Place) {
    changingPlace = false;
    const chosen = { ...p };
    try {
      if (session.profile) await change(session.profile.id, (profile) => (profile.place = chosen));
      else {
        await savePlace(chosen);
        devicePlace = chosen;
      }
    } catch (error) {
      failed(error);
    }
  }
</script>

<header class="no-print bg-maroon text-cream">
  <div class="mx-auto flex max-w-2xl items-center gap-3 px-4 py-3">
    <a href="#/today" class="flex min-w-0 items-center gap-3" aria-label="SURYA VADYAAR home">
      <img src="{import.meta.env.BASE_URL}brand/surya-vadyaar.png" alt="" class="size-14 shrink-0 rounded-full ring-2 ring-saffron" />
      <span class="leading-tight">
        <span class="block text-xl font-bold tracking-wide sm:text-2xl">SURYA VADYAAR</span>
        <span class="block text-[11px] tracking-widest text-sandal uppercase">by ClarityPath</span>
      </span>
    </a>
    <a href="https://claritypath.us" class="ml-auto shrink-0 rounded-full" aria-label="ClarityPath home, claritypath.us">
      <img src="{import.meta.env.BASE_URL}brand/claritypath-emblem.png" alt="ClarityPath" class="size-11 rounded-full bg-[#eefff6]" />
    </a>
  </div>
  <nav class="border-t-4 border-saffron bg-cream">
    <div class="mx-auto grid max-w-2xl grid-cols-4 sm:grid-cols-7">
      {#each TABS as [id, label]}
        <a href="#/{id}" class="tab" class:tab-on={tab === id} aria-current={tab === id ? 'page' : undefined}>{label}</a>
      {/each}
    </div>
  </nav>
</header>

<main class="mx-auto space-y-5 px-4 py-6 {tab === 'calendar' ? 'max-w-6xl' : 'max-w-2xl'}">
  {#if storageError}<p class="card text-vermilion">Storage problem: {storageError} Nothing you enter may be kept.</p>{/if}
  {#if ready}
    {#if tab !== 'profile'}
      <div class="no-print flex flex-wrap justify-between gap-x-4">
        <button class="min-h-11 text-left text-maroon underline" onclick={() => (changingPlace = !changingPlace)}>Times for {place.name}. Change</button>
        <a class="flex min-h-11 items-center text-maroon underline" href="#/profile">{session.profile ? `Profile: ${session.profile.name}` : 'No profile open'}</a>
      </div>
      {#if changingPlace}<PlacePicker {place} label="Where are you?" onpick={picked} />{/if}
    {/if}
    {#key `${place.lat},${place.lon},${session.profile?.id ?? ''}`}
      {#if tab === 'jatakam'}<Jatakam {place} {today} />
      {:else if tab === 'calendar'}<Calendar {place} {today} />
      {:else if tab === 'timeline'}<Timeline {place} {today} />
      {:else if tab === 'cosmos'}<Cosmos {place} {today} />
      {:else if tab === 'ask'}<Ask {place} {today} />
      {:else if tab === 'profile'}<Profile />
      {:else}<Today {place} {today} />{/if}
    {/key}
  {/if}
</main>
