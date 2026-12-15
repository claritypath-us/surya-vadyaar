<script lang="ts">
  /**
   * Kāla Chakra poster viewer: view only, with zoom and pan.
   * Wheel or pinch zooms about the pointer, drag pans, double-tap toggles
   * fit and 2.5× zoom, +/−/arrow keys work from the keyboard. The image has no
   * save control and its context menu and drag are off; a browser can still
   * reach anything it displays, so this discourages copying but cannot prevent it.
   */
  const SRC = `${import.meta.env.BASE_URL}brand/kala-chakra-poster.png`;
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

  function onload(e: Event) {
    const img = e.currentTarget as HTMLImageElement;
    natural = { w: img.naturalWidth, h: img.naturalHeight };
    reset();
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
    const moves: Record<string, () => void> = {
      '+': () => step(1.4), '=': () => step(1.4), '-': () => step(1 / 1.4), '0': reset,
      ArrowLeft: () => ([x, y] = clamp(x + pan, y, scale)),
      ArrowRight: () => ([x, y] = clamp(x - pan, y, scale)),
      ArrowUp: () => ([x, y] = clamp(x, y + pan, scale)),
      ArrowDown: () => ([x, y] = clamp(x, y - pan, scale)),
    };
    const act = moves[e.key];
    if (act) {
      e.preventDefault();
      act();
    }
  }
</script>

<svelte:window onresize={reset} />

<section class="no-print space-y-2" aria-label="Kāla Chakra poster">
  <div class="flex flex-wrap items-center gap-2">
    <h1 class="mr-auto text-lg font-bold text-maroon">Kāla Chakra</h1>
    <button type="button" class="btn-quiet" onclick={() => step(1 / 1.4)} aria-label="Zoom out">−</button>
    <output class="min-w-12 text-center text-sm" aria-live="polite">{zoomPercent}%</output>
    <button type="button" class="btn-quiet" onclick={() => step(1.4)} aria-label="Zoom in">+</button>
    <button type="button" class="btn-quiet" onclick={reset}>Fit</button>
  </div>

  <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
  <div
    bind:this={box}
    class="poster"
    role="img"
    aria-label="Kāla Chakra poster. Use plus and minus to zoom and the arrow keys to move."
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
      <p class="m-4 text-vermilion">The poster could not be loaded. Check your connection and try again.</p>
    {:else}
      <img
        src={SRC}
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

<style>
  .poster {
    position: relative;
    height: calc(100dvh - 15rem);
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
