<script lang="ts">
  import { openProfile, session } from './session.svelte';

  /**
   * The header menu: switch or manage profiles and change the city.
   * `onplace` is called when the city entry is chosen.
   */
  let { placeName, onplace }: { placeName: string; onplace: () => void } = $props();
  let menu = $state<HTMLElement>();

  /** Close the menu, then act on the choice. */
  function choose(action?: () => void) {
    menu?.hidePopover();
    action?.();
  }
</script>

<button type="button" class="grid size-11 shrink-0 place-items-center rounded-full border border-sandal text-xl font-bold" popovertarget="app-menu" aria-label={session.profile ? `Menu, profile ${session.profile.name}` : 'Menu'}>
  {session.profile ? session.profile.name.trim().charAt(0).toUpperCase() : '☰'}
</button>

<div bind:this={menu} id="app-menu" popover class="menu">
  {#if session.list.length}
    <p class="menu-title">Profiles</p>
    {#each session.list as p (p.id)}
      {@const open = session.profile?.id === p.id}
      <button type="button" class="menu-item" aria-current={open || undefined} onclick={() => choose(() => openProfile(open ? '' : p.id))}>
        <span>{p.name}</span>{#if open}<span class="hint">Open · tap to close</span>{/if}
      </button>
    {/each}
  {/if}
  <a class="menu-item" href="#/profile" onclick={() => choose()}>{session.profile ? 'Manage, import or export' : 'New or imported profile'}</a>
  <button type="button" class="menu-item border-t border-line" onclick={() => choose(onplace)}><span>City</span><span class="hint">{placeName}</span></button>
  <a class="menu-item" href="#/poster" onclick={() => choose()}>Kāla Chakra poster</a>
  <a class="menu-item" href="#/tree" onclick={() => choose()}>Sanātana Dharma literature tree</a>
  <a class="menu-item" href="#/paths" onclick={() => choose()}>Paths of Sanātana Dharma</a>
  <a class="menu-item" href="https://claritypath.us">claritypath.us</a>
</div>
