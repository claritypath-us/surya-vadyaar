<script lang="ts">
  import Info from '../Info.svelte';
  import { GUIDE, INTERCHANGES, INTRO, LINES, NASTIKA, SOURCES, START, TERMINUS, type Hub, type Section, type Stop } from '../paths';

  /**
   * The route map of the paths of Sanātana Dharma, drawn like a metro map: one
   * coloured track per line, a dot for each station, and wide interchange
   * capsules where every line meets. On a phone it shows one line at a time
   * (chosen with the chips); from a wide screen up it shows all five side by
   * side. It prints with every line open.
   */
  type Pick = (typeof LINES)[number]['id'] | 'nastika';
  let picked = $state<Pick>('shastra');

  const sections: Section[] = [0, 1, 2];
  const stripe = `linear-gradient(90deg, ${LINES.map((line) => line.color).join(', ')})`;
  const hubs = (section: Section): Hub | undefined => INTERCHANGES[section as 0 | 1];
</script>

{#snippet source(stop: Stop)}
  <span class="links">
    <a href={stop.source.url} target="_blank" rel="noopener">{stop.source.label} ↗</a>
    {#each stop.more ?? [] as extra}<a href={extra.url} target="_blank" rel="noopener">{extra.label} ↗</a>{/each}
  </span>
{/snippet}

{#snippet hub(item: Hub)}
  <div class="hub">
    <span class="hub-bar" style:background={stripe}></span>
    <span class="hub-kind">{item.kind}</span>
    <strong class="hub-q">{item.question}</strong>
    <em class="hub-name">{item.name}</em>
    <span class="hub-texts">{item.texts}</span>
    {@render source(item)}
  </div>
{/snippet}

{#snippet station(item: Stop)}
  <strong class="q">{item.question}</strong>
  <em class="name">{item.name}</em>
  <span class="texts">{item.texts}</span>
  {@render source(item)}
{/snippet}

<section class="paths space-y-3" aria-labelledby="paths-title">
  <header class="no-print">
    <h1 id="paths-title" class="text-lg font-bold text-maroon">
      Paths of Sanātana Dharma
      <Info title="How to read this map">
        {#each GUIDE as line}<span class="mb-1 block">{line}</span>{/each}
        <span class="block">Sources: {#each SOURCES as src, i}{i ? ' · ' : ''}<a class="underline" href={src.url} target="_blank" rel="noopener">{src.label}</a>{/each}.</span>
      </Info>
    </h1>
    <p class="hint">{INTRO}</p>
  </header>

  <div class="chips no-print" role="radiogroup" aria-label="Choose a line">
    {#each LINES as line}
      <button type="button" role="radio" aria-checked={picked === line.id} class="pick" class:on={picked === line.id}
        style:--c={line.color} onclick={() => (picked = line.id)}>
        <span class="dot"></span>{line.name}
        <small>{line.tagline}</small>
      </button>
    {/each}
    <button type="button" role="radio" aria-checked={picked === 'nastika'} class="pick nastika-pick" class:on={picked === 'nastika'}
      style:--c={NASTIKA.color} onclick={() => (picked = 'nastika')}>
      <span class="dot"></span>Nāstika
      <small>debate partners</small>
    </button>
  </div>

  <div class="map" class:only-nastika={picked === 'nastika'}>
    <div class="heads" aria-hidden="true">
      {#each LINES as line}<span style:--c={line.color}><b>{line.name}</b> <small>{line.tagline}</small></span>{/each}
    </div>

    {@render hub(START)}

    {#each sections as section}
      <div class="cols">
        {#each LINES as line}
          <ol class="track" class:off={picked !== line.id} style:--c={line.color} aria-label="{line.name} line">
            {#each line.stops.filter(([at]) => at === section) as [, item]}
              <li class="stop">{@render station(item)}</li>
            {/each}
          </ol>
        {/each}
      </div>
      {#if hubs(section)}{@render hub(hubs(section)!)}{/if}
    {/each}

    {@render hub(TERMINUS)}
  </div>

  <section class="nastika" class:off={picked !== 'nastika'} style:--c={NASTIKA.color} aria-labelledby="nastika-title">
    <h2 id="nastika-title">In dialogue · the Nāstika schools</h2>
    <p class="hint">{NASTIKA.note}</p>
    <ol class="track dashed">
      {#each NASTIKA.stops as item}
        <li class="stop">{@render station(item)}</li>
      {/each}
    </ol>
  </section>
</section>

<style>
  .paths {
    --ink: #24180f;
    --soft: #5b4a36;
  }

  /* Line chooser: a phone shows one line at a time; wide screens show every line, so it hides. */
  .chips { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.4rem; }
  .pick {
    display: flex; flex-direction: column; align-items: flex-start; gap: 0.05rem;
    min-height: 48px; padding: 0.35rem 0.6rem; border: 2px solid var(--c); border-radius: 0.8rem;
    background: #fffdf7; color: var(--ink); font-weight: 700; text-align: left; cursor: pointer;
  }
  .pick small { font-size: 0.7rem; font-weight: 400; color: var(--soft); line-height: 1.1; }
  .pick .dot { display: inline-block; width: 0.7rem; height: 0.7rem; margin-right: 0.35rem; border-radius: 50%; background: var(--c); }
  .pick.on { background: var(--c); color: #fff; }
  .pick.on small { color: #fff; }
  .pick.on .dot { background: #fff; }

  .heads { display: none; }
  .map { position: relative; }

  /* A hub is an interchange capsule: a dark-ringed station with every line's colour across its top. */
  .hub {
    position: relative; display: flex; flex-direction: column; gap: 0.1rem; margin: 0.2rem 0;
    padding: 0.7rem 0.8rem 0.7rem 2.6rem; border: 3px solid var(--ink); border-radius: 1.2rem;
    background: #fff; overflow: hidden;
  }
  .hub-bar { position: absolute; inset: 0 0 auto 0; height: 0.45rem; }
  .hub::before {
    content: ''; position: absolute; left: 0.55rem; top: 1.1rem; width: 1.1rem; height: 1.1rem;
    border: 4px solid var(--ink); border-radius: 50%; background: #fff;
  }
  .hub-kind { font-size: 0.7rem; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; color: var(--soft); }
  .hub-q { font-size: 1.05rem; line-height: 1.25; }
  .hub-name, .name { font-family: 'EB Garamond', Georgia, serif; font-size: 1.05rem; color: #86570b; }
  .hub-texts, .texts { font-size: 0.9rem; line-height: 1.35; color: var(--soft); }

  .links { display: flex; flex-wrap: wrap; gap: 0 0.9rem; margin-top: 0.1rem; }
  .links a {
    display: inline-flex; align-items: center; min-height: 36px; font-size: 0.8rem; font-weight: 600;
    color: #8a3e12; text-decoration: underline dotted #b9a37c; text-underline-offset: 3px;
  }
  .links a:hover { color: #5e2a0c; }

  /* A track is one line's route: a thick coloured rail with a ringed dot at each station. */
  .cols { display: block; }
  .track { position: relative; min-height: 2rem; margin: 0; padding: 0.3rem 0; list-style: none; }
  .track::before {
    content: ''; position: absolute; left: 0.9rem; top: 0; bottom: 0; width: 0.5rem;
    margin-left: -0.25rem; background: var(--c);
  }
  .track.dashed::before { background: repeating-linear-gradient(var(--c) 0 0.5rem, transparent 0.5rem 0.9rem); }
  .stop { position: relative; display: flex; flex-direction: column; gap: 0.05rem; padding: 0.55rem 0 0.55rem 2.6rem; }
  .stop::before {
    content: ''; position: absolute; left: 0.9rem; top: 0.95rem; width: 1rem; height: 1rem;
    margin-left: -0.5rem; box-sizing: border-box; border: 4px solid var(--c); border-radius: 50%; background: #fff;
  }
  .q { font-size: 1rem; line-height: 1.3; }
  .track.off, .nastika.off { display: none; }
  .only-nastika { display: none; }

  .nastika { padding-top: 0.4rem; }
  .nastika h2 { color: var(--ink); }

  /* Wide screens: all five lines side by side, interchanges spanning them. */
  @media (min-width: 64rem) {
    .chips { display: none; }
    .only-nastika { display: block; }
    .track.off, .nastika.off { display: block; }
    .heads {
      position: sticky; top: 0; z-index: 5; display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 1rem;
      padding: 0.4rem 0; background: var(--color-cream);
    }
    .heads span { display: flex; flex-direction: column; padding: 0.3rem 0.7rem; border-radius: 0.6rem; background: var(--c); color: #fff; line-height: 1.15; }
    .heads small { font-size: 0.75rem; opacity: 0.95; }
    .cols { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 1rem; }
    .track { min-height: 2.5rem; }
    .track::before { left: 0.9rem; }
    .hub {
      align-items: center; margin: 0.2rem 0; padding: 0.9rem 1.5rem; text-align: center;
    }
    .hub::before { display: none; }
    .hub-q { font-size: 1.15rem; }
    .hub .links { justify-content: center; }
    .nastika .track { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 1rem; padding: 0; }
    .nastika .track::before { left: 0; right: 0; top: 1.4rem; bottom: auto; width: auto; height: 0.4rem; margin: 0; background: repeating-linear-gradient(90deg, var(--c) 0 0.6rem, transparent 0.6rem 1.1rem); }
    .nastika .stop { padding: 2.6rem 0.5rem 0.5rem 0; }
    .nastika .stop::before { left: 0.5rem; top: 0.9rem; }
  }

  @media print {
    .track.off, .nastika.off { display: block; }
    .only-nastika { display: block; }
    .cols { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 0.5rem; }
    .heads { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 0.5rem; }
    .stop, .hub { break-inside: avoid; }
    .q { font-size: 0.85rem; }
    .texts, .name { font-size: 0.75rem; }
  }
</style>
