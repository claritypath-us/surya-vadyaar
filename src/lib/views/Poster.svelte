<script lang="ts">
  /**
   * Poster viewer with zoom, pan and tilt (left/right and up/down).
   * Wheel or pinch zooms about the pointer, drag pans, double-tap toggles
   * fit and 2.5× zoom, +/−/arrow keys work from the keyboard. The image has no
   * save control and its context menu and drag are off; a browser can still
   * reach anything it displays, so this discourages copying but cannot prevent it.
   * With `printable`, a Print button prints the whole image across portrait
   * pages: `printSplit` (0 to 1) is the fraction of the height where the page
   * break falls, chosen at a gap in the artwork; 0 prints one page. With
   * `fitWidth` a tall image opens as wide as the viewer, so its text is
   * readable; Fit still shows all of it.
   *
   * `file` is the image's name in `public/brand/`, `title` the heading and
   * `name` what messages and screen readers call it.
   */
  let { file, title, name, printable = false, printSplit = 0, fitWidth = false }: {
    file: string; title: string; name: string; printable?: boolean; printSplit?: number; fitWidth?: boolean;
  } = $props();
  const src = $derived(`${import.meta.env.BASE_URL}brand/${file}`);
  const MAX_SCALE = 8;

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
  let lastTap = 0;

  /** Print pages as [from, to] fractions of the image height. */
  const pages = $derived<[number, number][]>(printSplit > 0 && printSplit < 1 ? [[0, printSplit], [printSplit, 1]] : [[0, 1]]);
  const zoomPercent = $derived(Math.round((scale / (fit || 1)) * 100));

  /** Keep the image from being lost off-screen: it must always cover or be centred. */
  function clamp(nx: number, ny: number, s: number): [number, number] {
    if (!box) return [nx, ny];
    const vw = box.clientWidth, vh = box.clientHeight, w = natural.w * s, h = natural.h * s;
    const fix = (n: number, view: number, size: number) => (size <= view ? (view - size) / 2 : Math.min(0, Math.max(view - size, n)));
    return [fix(nx, vw, w), fix(ny, vh, h)];
  }

  /** Show the whole poster, centred. */
  function reset() {
    if (!box || !natural.w) return;
    fit = Math.min(box.clientWidth / natural.w, box.clientHeight / natural.h);
    scale = fit;
    [x, y] = clamp(0, 0, scale);
  }

  /** The opening view: the whole poster, or its full width from the top when `fitWidth`. */
  function start() {
    reset();
    if (!fitWidth || !box) return;
    scale = box.clientWidth / natural.w;
    [x, y] = clamp(0, 0, scale);
  }

  /** Zoom to `next` keeping the image point under (cx, cy), in viewer pixels, fixed. */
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

  function wheel(e: WheelEvent) {
    e.preventDefault();
    zoomAt(scale * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)), ...local(e));
  }

  function down(e: PointerEvent) {
    box?.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    moved = false;
    if (pointers.size === 2) pinch = spread();
  }

  const spread = () => {
    const [a, b] = [...pointers.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };

  function move(e: PointerEvent) {
    const prev = pointers.get(e.pointerId);
    if (!prev) return;
    const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (Math.abs(dx) + Math.abs(dy) > 1) moved = true;
    if (pointers.size === 2) {
      const d = spread();
      const [a, b] = [...pointers.values()];
      if (pinch && a && b) zoomAt(scale * (d / pinch), ...local({ clientX: (a.x + b.x) / 2, clientY: (a.y + b.y) / 2 }));
      pinch = d;
    } else if (pointers.size === 1) {
      [x, y] = clamp(x + dx, y + dy, scale);
    }
  }

  function up(e: PointerEvent) {
    pointers.delete(e.pointerId);
    pinch = 0;
    if (pointers.size || moved || e.type === 'pointercancel') return;
    // A tap that did not drag: two in quick succession toggle zoom.
    const t = e.timeStamp;
    if (t - lastTap < 350) {
      lastTap = 0;
      if (scale > fit * 1.05) reset();
      else zoomAt(fit * 2.5, ...local(e));
    } else lastTap = t;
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

<section class="no-print space-y-2" aria-label={name}>
  <div class="flex flex-wrap items-center gap-2">
    <h1 class="mr-auto text-lg font-bold text-maroon">{title}</h1>
    <button type="button" class="btn-quiet" onclick={() => step(1 / 1.4)} aria-label="Zoom out">−</button>
    <output class="min-w-12 text-center text-sm" aria-live="polite">{zoomPercent}%</output>
    <button type="button" class="btn-quiet" onclick={() => step(1.4)} aria-label="Zoom in">+</button>
    <button type="button" class="btn-quiet" onclick={reset}>Fit</button>
    {#if printable}<button type="button" class="btn-quiet" onclick={() => window.print()} disabled={!natural.w}>Print</button>{/if}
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
    role="img"
    aria-label="{name}. Use plus and minus to zoom and the arrow keys to move."
    tabindex="0"
    onwheel={wheel}
    onpointerdown={down}
    onpointermove={move}
    onpointerup={up}
    onpointercancel={up}
    onkeydown={key}
    oncontextmenu={(e) => e.preventDefault()}
  >
    {#if failed}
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
  <p class="text-center text-xs text-ink/70">Pinch or scroll to zoom · drag to move · double-tap to zoom in or out</p>
</section>

{#if printable && natural.w}
  {#each pages as [from, to], i}
    <div
      class="print-only sheet"
      role="img"
      aria-label="{name}, page {i + 1}"
      style:aspect-ratio="{natural.w} / {(to - from) * natural.h}"
      style:background-image="url({src})"
      style:background-size="100% auto"
      style:background-position="0 {to === 1 && from === 0 ? 0 : (from / (1 - (to - from))) * 100}%"
    ></div>
  {/each}
{/if}

<style>
  @media print {
    @page poster { size: portrait; margin: 8mm; }
    .sheet {
      page: poster;
      width: 100%;
      max-height: 100%;
      background-repeat: no-repeat;
      break-after: page;
      break-inside: avoid;
    }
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
  .poster img {
    position: absolute;
    top: 0;
    left: 0;
    max-width: none;
    transform-origin: 0 0;
    pointer-events: none;
    image-rendering: auto;
  }
</style>
