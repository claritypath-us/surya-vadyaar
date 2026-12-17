<script lang="ts">
  import { untrack } from 'svelte';
  import type { Art } from '../art';

  /**
   * Viewer for a large picture or an HTML artboard, with zoom, pan and tilt
   * (left/right and up/down). Wheel or pinch zooms about the pointer, drag pans,
   * double-tap toggles fit and 2.5× zoom, +/−/arrow keys work from the keyboard.
   *
   * Give it a `file` (an image in `public/brand/`) or an `art` (an `Art`: markup
   * with its design size). Links inside an `art` stay clickable: a drag pans, a
   * tap follows the link. An image has no save control and its context menu and
   * drag are off; a browser can still reach anything it displays, so that
   * discourages copying but cannot prevent it.
   *
   * With `printable` (art only) a Print button prints the artboard scaled to fit
   * the page, in portrait or landscape, as two pages when the art names a
   * `splitAt` row. With `fitWidth` a tall picture opens as wide as the viewer,
   * so its text is readable; Fit still shows all of it.
   *
   * `title` is the heading and `name` what screen readers call it.
   */
  let { title, name, file, art, printable = false, fitWidth = false }: {
    title: string; name: string; file?: string; art?: Art; printable?: boolean; fitWidth?: boolean;
  } = $props();
  const base = import.meta.env.BASE_URL;
  const src = $derived(file ? `${base}brand/${file}` : '');
  const MAX_SCALE = 8;
  const DRAG = 4;
  const MM = 96 / 25.4;

  let box = $state<HTMLDivElement>();
  let natural = $state({ w: 0, h: 0 });
  let fit = $state(1);
  let scale = $state(1);
  let x = $state(0);
  let y = $state(0);
  let failed = $state(false);
  const pointers = new Map<number, { x: number; y: number }>();
  let pinch = 0;
  let moved = false;
  let origin = { x: 0, y: 0 };
  let lastTap = 0;

  const zoomPercent = $derived(Math.round((scale / (fit || 1)) * 100));

  /**
   * The printed pages as [from, to] rows of the artboard, and the one scale that
   * fits the widest and tallest of them on a page (190 × 255 mm portrait, 255 × 190 landscape).
   */
  const printing = $derived.by(() => {
    if (!art || !printable) return null;
    const pages: [number, number][] = art.splitAt ? [[0, art.splitAt], [art.splitAt, art.h]] : [[0, art.h]];
    const tallest = Math.max(...pages.map(([from, to]) => to - from));
    const [pw, ph] = art.landscape ? [255, 190] : [190, 255];
    return { pages, s: Math.min((pw * MM) / art.w, (ph * MM) / tallest) };
  });

  /** Keep the picture from being lost off-screen: it must always cover or be centred. */
  function clamp(nx: number, ny: number, s: number): [number, number] {
    if (!box) return [nx, ny];
    const vw = box.clientWidth, vh = box.clientHeight, w = natural.w * s, h = natural.h * s;
    const fix = (n: number, view: number, size: number) => (size <= view ? (view - size) / 2 : Math.min(0, Math.max(view - size, n)));
    return [fix(nx, vw, w), fix(ny, vh, h)];
  }

  /** Show the whole picture, centred. */
  function reset() {
    if (!box || !natural.w) return;
    fit = Math.min(box.clientWidth / natural.w, box.clientHeight / natural.h);
    scale = fit;
    [x, y] = clamp(0, 0, scale);
  }

  /** The opening view: the whole picture, or its full width from the top when `fitWidth`. */
  function start() {
    reset();
    if (!fitWidth || !box || !natural.w) return;
    scale = box.clientWidth / natural.w;
    [x, y] = clamp(0, 0, scale);
  }

  /** Zoom to `next` keeping the point under (cx, cy), in viewer pixels, fixed. */
  function zoomAt(next: number, cx: number, cy: number) {
    const s = Math.min(MAX_SCALE, Math.max(fit, next));
    const k = s / scale;
    [x, y] = clamp(cx - (cx - x) * k, cy - (cy - y) * k, s);
    scale = s;
  }

  const centre = () => [(box?.clientWidth ?? 0) / 2, (box?.clientHeight ?? 0) / 2] as const;
  const step = (factor: number) => zoomAt(scale * factor, ...centre());
  const local = (e: { clientX: number; clientY: number }) => {
    const r = box!.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top] as const;
  };

  /** Move the view by (dx, dy) viewer pixels; positive values reveal what is left or above. */
  const shift = (dx: number, dy: number) => ([x, y] = clamp(x + dx, y + dy, scale));

  function onload(e: Event) {
    const img = e.currentTarget as HTMLImageElement;
    natural = { w: img.naturalWidth, h: img.naturalHeight };
    start();
  }

  // Open the artboard once the viewer exists; only `art` and `box` should re-run this.
  $effect(() => {
    if (!art || !box) return;
    const { w, h } = art;
    untrack(() => {
      natural = { w, h };
      start();
    });
  });

  function wheel(e: WheelEvent) {
    e.preventDefault();
    zoomAt(scale * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)), ...local(e));
  }

  const spread = () => {
    const [a, b] = [...pointers.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };

  function down(e: PointerEvent) {
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) {
      moved = false;
      origin = { x: e.clientX, y: e.clientY };
    } else {
      // A second finger: this is a pinch, not a tap on a link.
      moved = true;
      for (const id of pointers.keys()) box?.setPointerCapture(id);
      pinch = spread();
    }
  }

  function move(e: PointerEvent) {
    const prev = pointers.get(e.pointerId);
    if (!prev) return;
    const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) {
      const d = spread();
      const [a, b] = [...pointers.values()];
      if (pinch && a && b) zoomAt(scale * (d / pinch), ...local({ clientX: (a.x + b.x) / 2, clientY: (a.y + b.y) / 2 }));
      pinch = d;
      return;
    }
    if (!moved) {
      // Wait for a real drag, so that a plain tap still reaches a link underneath.
      if (Math.hypot(e.clientX - origin.x, e.clientY - origin.y) < DRAG) return;
      moved = true;
      box?.setPointerCapture(e.pointerId);
      return;
    }
    [x, y] = clamp(x + dx, y + dy, scale);
  }

  function up(e: PointerEvent) {
    pointers.delete(e.pointerId);
    pinch = 0;
    const dragged = moved;
    // The click that follows a drag arrives straight after this; forget the drag then.
    if (!pointers.size) setTimeout(() => (moved = false));
    if (pointers.size || dragged || e.type === 'pointercancel') return;
    // A tap that did not drag: two in quick succession toggle zoom, except on a link.
    if ((e.target as Element).closest('a')) return;
    const t = e.timeStamp;
    if (t - lastTap < 350) {
      lastTap = 0;
      if (scale > fit * 1.05) reset();
      else zoomAt(fit * 2.5, ...local(e));
    } else lastTap = t;
  }

  /** A drag that ended over a link must not follow it. */
  function click(e: MouseEvent) {
    if (!moved) return;
    e.preventDefault();
    e.stopPropagation();
  }

  function key(e: KeyboardEvent) {
    const pan = 60;
    // Leave browser shortcuts such as Ctrl+P and Ctrl+plus alone.
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const moves: Record<string, () => void> = {
      '+': () => step(1.4), '=': () => step(1.4), '-': () => step(1 / 1.4), '0': reset,
      ArrowLeft: () => shift(pan, 0),
      ArrowRight: () => shift(-pan, 0),
      ArrowUp: () => shift(0, pan),
      ArrowDown: () => shift(0, -pan),
    };
    const act = moves[e.key];
    if (act) {
      e.preventDefault();
      act();
    }
  }
</script>

<svelte:window onresize={start} />
<svelte:head>
  {#if art}<link rel="stylesheet" href="{base}fonts/fonts.css" />{/if}
</svelte:head>

<section class="no-print space-y-2" aria-label={name}>
  <div class="flex flex-wrap items-center gap-2">
    <h1 class="mr-auto text-lg font-bold text-maroon">{title}</h1>
    <button type="button" class="btn-quiet" onclick={() => step(1 / 1.4)} aria-label="Zoom out">−</button>
    <output class="min-w-12 text-center text-sm" aria-live="polite">{zoomPercent}%</output>
    <button type="button" class="btn-quiet" onclick={() => step(1.4)} aria-label="Zoom in">+</button>
    <button type="button" class="btn-quiet" onclick={reset}>Fit</button>
    {#if printing}<button type="button" class="btn-quiet" onclick={() => window.print()}>Print</button>{/if}
  </div>
  <div class="flex justify-center gap-2" role="group" aria-label="Pan and tilt">
    <button type="button" class="btn-quiet" onclick={() => shift(120, 0)} aria-label="Pan left">←</button>
    <button type="button" class="btn-quiet" onclick={() => shift(0, 120)} aria-label="Tilt up">↑</button>
    <button type="button" class="btn-quiet" onclick={() => shift(0, -120)} aria-label="Tilt down">↓</button>
    <button type="button" class="btn-quiet" onclick={() => shift(-120, 0)} aria-label="Pan right">→</button>
  </div>

  <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
  <div
    bind:this={box}
    class="poster"
    role={art ? 'group' : 'img'}
    aria-label="{name}. Use plus and minus to zoom and the arrow keys to move."
    tabindex="0"
    onwheel={wheel}
    onpointerdown={down}
    onpointermove={move}
    onpointerup={up}
    onpointercancel={up}
    onclickcapture={click}
    onkeydown={key}
    ondragstart={(e) => e.preventDefault()}
    oncontextmenu={(e) => !art && e.preventDefault()}
  >
    {#if art}
      <div
        class="art moving"
        style:width="{art.w}px"
        style:height="{art.h}px"
        style:transform="translate({x}px, {y}px) scale({scale})"
      >{@html art.html}</div>
    {:else if failed}
      <p class="m-4 text-vermilion">{name} could not be loaded. Check your connection and try again.</p>
    {:else}
      <img
        {src}
        alt=""
        draggable="false"
        {onload}
        onerror={() => (failed = true)}
        style:width="{natural.w}px"
        style:height="{natural.h}px"
        style:transform="translate({x}px, {y}px) scale({scale})"
      />
    {/if}
  </div>
  <p class="text-center text-xs text-ink/70">
    Pinch or scroll to zoom · drag to move · double-tap to zoom in or out{art ? ' · tap a dotted name to open its source' : ''}
  </p>
</section>

{#if art && printing}
  {#each printing.pages as [from, to], i}
    <div
      class="print-only sheet"
      class:wide={art.landscape}
      role="img"
      aria-label="{name}, page {i + 1}"
      style:width="{art.w * printing.s}px"
      style:height="{(to - from) * printing.s}px"
    >
      <div class="art" style:width="{art.w}px" style:height="{art.h}px" style:transform="translate(0, {-from * printing.s}px) scale({printing.s})">{@html art.html}</div>
    </div>
  {/each}
{/if}

<style>
  @media print {
    @page poster { size: portrait; margin: 8mm; }
    @page poster-wide { size: landscape; margin: 8mm; }
    .sheet {
      page: poster;
      overflow: hidden;
      break-after: page;
      break-inside: avoid;
    }
    .sheet.wide { page: poster-wide; }
    .sheet:last-child { break-after: auto; }
  }
  .poster {
    position: relative;
    height: calc(100dvh - 18rem);
    min-height: 22rem;
    overflow: hidden;
    border: 1px solid var(--color-line);
    border-radius: 1rem;
    background: #f4efe4;
    touch-action: none;
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
    cursor: grab;
  }
  .poster:active { cursor: grabbing; }
  .poster img,
  .moving {
    position: absolute;
    top: 0;
    left: 0;
    max-width: none;
    transform-origin: 0 0;
  }
  .poster img { pointer-events: none; image-rendering: auto; }
  .art { transform-origin: 0 0; }
  .moving { will-change: transform; }

  /* The design's own rules for its links and lists, kept to the artboard. */
  .art :global(a) { color: #8a3e12; }
  .art :global(a:hover) { color: #5e2a0c; }
  .art :global(ul) { margin: 0; padding: 0; list-style: none; }
  .art :global(li) { margin: 0 0 8px; }
  .art :global(h1), .art :global(h2), .art :global(h3), .art :global(p) { margin: 0; }
  .art :global(.lk) { color: inherit; text-decoration: none; border-bottom: 1px dotted #b9a37c; }
  .art :global(.lk:hover) { color: #a3401a; border-bottom: 1px solid #a3401a; }
  .art :global(.src) { font-size: 11.5px; font-weight: 600; letter-spacing: 0.4px; color: #6b5a45; text-decoration: none; white-space: nowrap; }
  .art :global(.src:hover) { color: #a3401a; }
</style>
