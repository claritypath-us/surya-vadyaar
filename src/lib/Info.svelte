<script module lang="ts">
  /** Closes whichever hint is open, so only one shows at a time. */
  let closeOpen: (() => void) | null = null;
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';

  let { title, text = '', children, trigger, triggerClass = '' }: {
    title: string;
    text?: string;
    /** Richer content than `text`. */
    children?: Snippet;
    /** Replaces the round "i" with something else to hover or tap. */
    trigger?: Snippet;
    triggerClass?: string;
  } = $props();

  const id = $props.id();
  let button = $state<HTMLButtonElement>();
  let card = $state<HTMLElement>();
  let open = $state(false);
  /** Opened by a click or tap, so moving the mouse away does not close it. */
  let pinned = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  function close() {
    clearTimeout(timer);
    open = pinned = false;
    if (closeOpen === close) closeOpen = null;
  }

  function show() {
    clearTimeout(timer);
    if (closeOpen !== close) closeOpen?.();
    closeOpen = close;
    open = true;
  }

  /** Put the card under the icon, or above it when there is no room, inside the screen. */
  function place(node: HTMLElement) {
    node.showPopover();
    const at = button!.getBoundingClientRect();
    const width = node.offsetWidth;
    const height = node.offsetHeight;
    node.style.left = `${Math.max(12, Math.min(at.left + at.width / 2 - width / 2, window.innerWidth - width - 12))}px`;
    const below = at.bottom + 8;
    node.style.top = `${below + height > window.innerHeight - 8 ? Math.max(8, at.top - height - 8) : below}px`;
  }

  function toggle() {
    if (open && pinned) return close();
    show();
    pinned = true;
  }

  const hover = (event: PointerEvent) => event.pointerType === 'mouse' && show();
  const leave = (event: PointerEvent) => {
    if (event.pointerType === 'mouse' && !pinned) timer = setTimeout(close, 180);
  };

  $effect(() => {
    if (!open) return;
    const outside = (event: Event) => {
      // Inside a shadow root the event is retargeted, so take the start of its path.
      const target = event.composedPath()[0] as Node;
      if (!button?.contains(target) && !card?.contains(target)) close();
    };
    const escape = (event: KeyboardEvent) => event.key === 'Escape' && close();
    document.addEventListener('pointerdown', outside, true);
    document.addEventListener('scroll', outside, true);
    document.addEventListener('keydown', escape);
    window.addEventListener('resize', close);
    window.addEventListener('hashchange', close);
    return () => {
      document.removeEventListener('pointerdown', outside, true);
      document.removeEventListener('scroll', outside, true);
      document.removeEventListener('keydown', escape);
      window.removeEventListener('resize', close);
      window.removeEventListener('hashchange', close);
    };
  });
</script>

<button bind:this={button} type="button" class={trigger ? `info-target ${triggerClass}` : 'info-btn no-print'} aria-label="About {title}" aria-expanded={open} aria-controls={open ? id : undefined}
  onclick={toggle} onpointerenter={hover} onpointerleave={leave}>
  {#if trigger}{@render trigger()}{:else}i{/if}
</button>
{#if open}
  <span bind:this={card} {@attach place} {id} popover="manual" role="tooltip" class="info-pop" onpointerenter={() => clearTimeout(timer)} onpointerleave={leave}>
    <span class="info-title">{title}</span>
    {#if children}{@render children()}{:else}<span class="block">{text}</span>{/if}
  </span>
{/if}
