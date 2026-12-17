<script lang="ts">
  import { onMount } from 'svelte';
  import { localDate, type Place } from './lib/engine';
  import { loadPlace, migrate, savePlace } from './lib/db';
  import { change, restore, session } from './lib/session.svelte';
  import PlacePicker from './lib/PlacePicker.svelte';
  import Menu from './lib/Menu.svelte';
  import Jatakam from './lib/views/Jatakam.svelte';
  import Calendar from './lib/views/Calendar.svelte';
  import Ask from './lib/views/Ask.svelte';
  import CosmosTab from './lib/views/CosmosTab.svelte';
  import Profile from './lib/views/Profile.svelte';
  import Poster from './lib/views/Poster.svelte';

  const DEFAULT_PLACE: Place = { name: 'Chennai, Tamil Nadu, India', lat: 13.0878, lon: 80.2785, elevation: 0, timeZone: 'Asia/Kolkata' };
  const TABS = [['calendar', 'Calendar'], ['jatakam', 'Jatakam'], ['cosmos', 'Cosmos'], ['ask', 'Ask']] as const;

  /** The page named by the address; the calendar when it names none. */
  const routed = () => {
    const name = location.hash.slice(2);
    return ['jatakam', 'cosmos', 'timeline', 'ask', 'profile', 'poster', 'tree', 'paths'].includes(name) ? name : 'calendar';
  };

  let tab = $state(routed());
  let devicePlace = $state<Place | null>(null);
  let ready = $state(false);
  let storageError = $state('');
  let changingPlace = $state(false);
  let now = $state(new Date());
  const place = $derived(session.profile?.place ?? devicePlace ?? DEFAULT_PLACE);
  const today = $derived(localDate(now, place.timeZone));
  const failed = (error: unknown) => (storageError = error instanceof Error ? error.message : 'Storage is not available.');

  async function load() {
    await migrate();
    devicePlace = await loadPlace();
    await restore();
  }

  onMount(() => {
    load().catch(failed).finally(() => (ready = true));
    const route = () => (tab = routed());
    // An installed app can stay open for days, so read the date again on return.
    const wake = () => !document.hidden && (now = new Date());
    window.addEventListener('hashchange', route);
    document.addEventListener('visibilitychange', wake);
    return () => {
      window.removeEventListener('hashchange', route);
      document.removeEventListener('visibilitychange', wake);
    };
  });

  /** Show the city search, which sits at the top of the page. */
  function changePlace() {
    changingPlace = true;
    window.scrollTo({ top: 0 });
  }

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
  <div class="mx-auto flex max-w-2xl items-center gap-2 px-3 py-2">
    <a href="#/calendar" class="flex min-w-0 items-center gap-2" aria-label="SURYA VADYAAR home">
      <img src="{import.meta.env.BASE_URL}brand/surya-vadyaar.png" alt="" class="size-10 shrink-0 rounded-full ring-2 ring-saffron" />
      <span class="leading-tight">
        <span class="block text-base font-bold tracking-wide sm:text-xl">SURYA VADYAAR</span>
        <span class="block text-[10px] tracking-widest text-sandal uppercase">by ClarityPath</span>
      </span>
    </a>
    <a href="https://claritypath.us" class="ml-auto shrink-0 rounded-full" aria-label="ClarityPath home, claritypath.us">
      <img src="{import.meta.env.BASE_URL}brand/claritypath-emblem.png" alt="ClarityPath" class="size-9 rounded-full bg-[#eefff6]" />
    </a>
    <Menu placeName={place.name} onplace={changePlace} />
  </div>
  <nav class="tabbar" aria-label="Sections">
    {#each TABS as [id, label]}
      {@const on = tab === id || (id === 'cosmos' && tab === 'timeline')}
      <a href="#/{id}" class="tab" class:tab-on={on} aria-current={on ? 'page' : undefined}>{label}</a>
    {/each}
  </nav>
</header>

<main class="mx-auto space-y-3 px-3 py-3 pb-20 sm:pb-6 {tab === 'calendar' || tab === 'tree' || tab === 'paths' ? 'max-w-6xl' : 'max-w-2xl'}">
  {#if storageError}<p class="card text-vermilion">Storage problem: {storageError} Nothing you enter may be kept.</p>{/if}
  {#if ready}
    {#if changingPlace}
      <div class="no-print mx-auto max-w-md space-y-2">
        <PlacePicker {place} label="Where are you?" onpick={picked} />
        <button type="button" class="btn-quiet" onclick={() => (changingPlace = false)}>Cancel</button>
      </div>
    {/if}
    {#key `${place.lat},${place.lon},${session.profile?.id ?? ''},${today}`}
      {#if tab === 'jatakam'}<Jatakam {place} {today} />
      {:else if tab === 'cosmos' || tab === 'timeline'}<CosmosTab view={tab} {place} {today} />
      {:else if tab === 'ask'}<Ask {place} {today} />
      {:else if tab === 'profile'}<Profile />
      {:else if tab === 'poster'}<Poster file="kala-chakra-poster.png" title="Kāla Chakra" name="Kāla Chakra poster" />
      {:else if tab === 'tree'}
        {#await import('./lib/art') then { TREE }}
          <Poster art={TREE} title="Sanātana Dharma literature" name="Tree of Sanātana Dharma literature" printable fitWidth />
        {/await}
      {:else if tab === 'paths'}
        {#await import('./lib/art') then { PATHS }}
          <Poster art={PATHS} title="Paths of Sanātana Dharma" name="Route map of the paths of Sanātana Dharma" printable />
        {/await}
      {:else}<Calendar {place} {today} onplace={changePlace} />{/if}
    {/key}
  {/if}
</main>
