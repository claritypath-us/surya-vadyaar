<script lang="ts">
  import { TREE_GROUND, TREE_HOW, TREE_KEY, TREE_KEY_COLORS, TREE_NOTES, TREE_TAGLINE, TREE_TIERS, TREE_TITLE } from '../tree';

  /**
   * The tree of Sanātana Dharma literature as a page you read rather than a
   * picture you pan. Five tiers run from the roots (Śruti) to the crown
   * (Darśana). On a phone each tier folds, so you open one at a time and the
   * numbered chips jump between them; from a wide screen up every tier is open
   * with its heading beside it. Printing opens every tier.
   */
  let open = $state<boolean[]>(TREE_TIERS.map((_, i) => i === 0));

  /** Open tier `index`, close the others on a phone, and bring it to the top. */
  function jump(index: number) {
    open = open.map((_, i) => i === index);
    queueMicrotask(() => document.getElementById(`tier-${index + 1}`)?.scrollIntoView({ block: 'start', behavior: 'smooth' }));
  }

  /** Fold or unfold one tier. */
  const toggle = (index: number) => (open[index] = !open[index]);
</script>

<article class="tree space-y-3" aria-labelledby="tree-title">
  <header class="hero-tree">
    <span class="om" aria-hidden="true">ॐ</span>
    <h1 id="tree-title">{TREE_TITLE}</h1>
    <p class="tag">{TREE_TAGLINE}</p>
    <ul class="key" aria-label="Colour key">
      {#each TREE_KEY as name, i}
        <li><span class="swatch" style:background={TREE_KEY_COLORS[i]}></span>{i < 5 ? `${i + 1} ` : ''}{name}</li>
      {/each}
    </ul>
    <p class="how">{TREE_HOW}</p>
  </header>

  <nav class="jump no-print" aria-label="Tiers">
    {#each TREE_TIERS as tier, i}
      <button type="button" style:--c={tier.color} aria-current={open[i] || undefined} onclick={() => jump(i)}>
        <b>{tier.n}</b><span>{tier.title.split(/ · |,/)[0] ?? tier.title}</span>
      </button>
    {/each}
  </nav>

  <div class="ground">
    {@html TREE_GROUND}
  </div>

  {#each TREE_TIERS as tier, i}
    <section id="tier-{tier.n}" class="tier" style:--c={tier.color} aria-labelledby="tier-{tier.n}-title">
      <div class="head">
        <button type="button" class="fold-btn" aria-expanded={open[i]} aria-controls="tier-{tier.n}-body" onclick={() => toggle(i)}>
          <span class="num">{tier.n}</span>
          <span class="titles">
            <span class="kind">{tier.kind}</span>
            <h2 id="tier-{tier.n}-title">{tier.title}</h2>
          </span>
          <span class="chev" aria-hidden="true">{open[i] ? '−' : '+'}</span>
        </button>
        <p class="sum">{@html tier.summary}</p>
        <p class="meta">
          <span class="date">{tier.date}</span>
          <a href={tier.srcUrl} target="_blank" rel="noopener">{tier.srcLabel} ↗</a>
        </p>
      </div>
      <div id="tier-{tier.n}-body" class="body" class:shut={!open[i]}>{@html tier.html}</div>
    </section>
  {/each}

  <footer class="notes">{@html TREE_NOTES}</footer>
</article>

<style>
  .tree {
    --ink: #2a2118;
    --soft: #5b4a36;
    color: var(--ink);
  }

  .hero-tree {
    display: flex; flex-direction: column; align-items: center; gap: 0.5rem; padding: 1.4rem 1rem 1.1rem;
    border-radius: 1rem; background: #24180f; color: #faf6ee; text-align: center;
  }
  .om { font-family: 'Noto Serif Devanagari', serif; font-size: 2.2rem; line-height: 1; color: #d9b25f; }
  h1 { font-family: 'EB Garamond', Georgia, serif; font-size: clamp(1.9rem, 6vw, 3.4rem); font-weight: 600; line-height: 1.05; }
  .tag { max-width: 60rem; font-family: 'EB Garamond', Georgia, serif; font-style: italic; font-size: 1.15rem; color: #e6d5b8; }
  .key { display: flex; flex-wrap: wrap; justify-content: center; gap: 0.4rem 1.1rem; margin-top: 0.3rem; font-size: 0.85rem; color: #f1e6d2; list-style: none; padding: 0; }
  .key li { display: inline-flex; align-items: center; gap: 0.4rem; }
  .swatch { width: 0.8rem; height: 0.8rem; border: 1.5px solid #faf6ee; border-radius: 50%; }
  .how { font-size: 0.85rem; color: #e6d5b8; }

  /* Numbered chips to jump between tiers; they stay in view on a phone. */
  .jump {
    position: sticky; top: 0; z-index: 5; display: grid; grid-template-columns: repeat(5, 1fr); gap: 0.3rem;
    padding: 0.35rem 0; background: var(--color-cream);
  }
  .jump button {
    display: flex; flex-direction: column; align-items: center; min-height: 48px; padding: 0.2rem 0.1rem;
    border: 2px solid var(--c); border-radius: 0.7rem; background: #fffdf7; color: var(--ink); line-height: 1.1; cursor: pointer;
  }
  .jump b { font-size: 1.05rem; color: var(--c); }
  .jump span { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.68rem; }
  .jump button[aria-current] { background: var(--c); }
  .jump button[aria-current] b, .jump button[aria-current] span { color: #fff; }

  .ground { text-align: center; font-size: 0.9rem; color: var(--soft); }
  .ground :global(a) { font-family: 'EB Garamond', Georgia, serif; font-size: 1.4rem; font-weight: 600; }

  /* A tier: a coloured rail down its left side, like the trunk the branches grow from. */
  .tier { scroll-margin-top: 4.2rem; border-left: 0.5rem solid var(--c); border-radius: 0.3rem 0 0 0.3rem; padding-left: 0.8rem; }
  .head { display: flex; flex-direction: column; gap: 0.25rem; }
  .fold-btn {
    display: flex; align-items: center; gap: 0.7rem; width: 100%; min-height: 56px; padding: 0.2rem 0; text-align: left; cursor: pointer;
  }
  .num {
    display: grid; place-items: center; flex: none; width: 2.4rem; height: 2.4rem; border-radius: 50%;
    background: var(--c); color: #fff; font: 600 1.3rem 'EB Garamond', Georgia, serif;
  }
  .titles { display: flex; flex: 1; flex-direction: column; }
  .kind { font-size: 0.7rem; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; color: var(--c); }
  h2 { margin: 0; font: 600 1.45rem/1.15 'EB Garamond', Georgia, serif; color: var(--ink); }
  .chev { font-size: 1.6rem; color: var(--c); }
  .sum { font-size: 0.95rem; color: var(--soft); }
  .meta { display: flex; flex-wrap: wrap; align-items: center; gap: 0.2rem 1rem; font-size: 0.8rem; }
  .date { font-weight: 600; color: var(--c); }
  .meta a, .tier :global(.src) {
    display: inline-flex; align-items: center; min-height: 36px; font-size: 0.8rem; font-weight: 600; color: #8a3e12;
    text-decoration: underline dotted #b9a37c; text-underline-offset: 3px; white-space: nowrap;
  }
  .body { padding: 0.5rem 0 1rem; }
  .body.shut { display: none; }

  /* Content of a tier. */
  .tier :global(.grid), .tier :global(.stack), .tier :global(.commentarial) { display: grid; gap: 0.7rem; }
  .tier :global(.grid) { grid-template-columns: minmax(0, 1fr); }
  .tier :global(.commentarial) { margin-top: 0.7rem; }
  .tier :global(.card) { padding: 0.8rem 0.9rem; border: 1px solid #e6dac3; border-top: 4px solid var(--c); border-radius: 0.7rem; background: #fffdf7; }
  .tier :global(.label) { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.2rem 0.6rem; margin-bottom: 0.15rem; }
  .tier :global(.label > div:first-child) { font-size: 0.68rem; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; color: var(--c); }
  .tier :global(h3) { margin: 0 0 0.35rem; font: 600 1.25rem/1.2 'EB Garamond', Georgia, serif; }
  .tier :global(.list) { margin: 0; padding: 0; list-style: none; }
  .tier :global(.list li) { margin: 0 0 0.6rem; font-size: 0.95rem; line-height: 1.4; }
  .tier :global(.list b) { font-weight: 700; }
  .tier :global(.sub) { display: block; font-size: 0.88rem; color: var(--soft); }
  .tier :global(.note) { margin: 0.3rem 0 0; font-size: 0.85rem; font-style: italic; color: var(--soft); }
  .tier :global(.lk) { color: inherit; text-decoration: underline dotted #b9a37c; text-underline-offset: 3px; }
  .tier :global(.lk:hover) { color: #a3401a; }
  .tier :global(.src:hover) { color: #5e2a0c; }

  /* The four Vedas and the layers of each. */
  .tier :global(.layers) { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.5rem; }
  .tier :global(.layer) { padding: 0.5rem 0.7rem; border: 1px dashed var(--c); border-radius: 0.6rem; background: #fffdf7; }
  .tier :global(.lname) { font: 600 1.1rem 'EB Garamond', Georgia, serif; }
  .tier :global(.ldesc) { font-size: 0.8rem; color: var(--soft); }
  .tier :global(.kandas) { display: flex; flex-wrap: wrap; gap: 0.2rem 1.2rem; font-size: 0.9rem; color: var(--soft); }
  .tier :global(.vedas) { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.7rem; }
  .tier :global(.srow) { display: grid; grid-template-columns: 2.2rem minmax(0, 1fr); gap: 0.4rem; padding: 0.25rem 0; border-top: 1px solid #efe6d2; font-size: 0.9rem; line-height: 1.35; }
  .tier :global(.srow b) { color: var(--c); }
  .tier :global(.mukhya) { padding: 0.8rem 0.9rem; border: 1px solid #e6dac3; border-radius: 0.7rem; background: #fffdf7; }
  .tier :global(.mname) { font: 600 1.15rem 'EB Garamond', Georgia, serif; }
  .tier :global(.mdesc) { font-size: 0.85rem; color: var(--soft); }
  .tier :global(.chips) { display: flex; flex-wrap: wrap; gap: 0.4rem 0.9rem; margin-top: 0.4rem; font-size: 0.95rem; }
  .tier :global(.legend) { margin: 0; font-style: normal; }

  /* Schools of Vedānta. */
  .tier :global(.schools) { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.5rem; }
  .tier :global(.school) { padding: 0.55rem 0.8rem; border: 1px solid #e6dac3; border-left: 4px solid var(--c); border-radius: 0.6rem; background: #fffdf7; }
  .tier :global(.sname) { font: 600 1.15rem 'EB Garamond', Georgia, serif; }
  .tier :global(.who) { font-size: 0.85rem; color: var(--soft); }
  .tier :global(.idea) { font-size: 0.85rem; font-style: italic; }

  .notes { padding-top: 0.5rem; border-top: 1px solid var(--color-line); font-size: 0.85rem; color: var(--soft); }
  .notes :global(p) { margin: 0 0 0.6rem; }
  .notes :global(a) { text-decoration: underline dotted #b9a37c; text-underline-offset: 3px; }

  @media (min-width: 40rem) {
    .tier :global(.grid) { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .tier :global(.vedas) { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .tier :global(.layers) { grid-template-columns: repeat(4, minmax(0, 1fr)); }
    .tier :global(.schools) { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }

  /* Wide screens: every tier open, its heading in a column beside the cards. */
  @media (min-width: 64rem) {
    .jump { display: none; }
    .tier { display: grid; grid-template-columns: 17rem minmax(0, 1fr); gap: 1.5rem; padding-left: 1.2rem; }
    .head { position: sticky; top: 0.75rem; align-self: start; }
    .fold-btn { pointer-events: none; }
    .chev { display: none; }
    .body.shut { display: block; }
    .tier :global(.grid) { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .tier :global(.vedas) { grid-template-columns: repeat(4, minmax(0, 1fr)); }
    .tier :global(.schools) { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  }

  @media print {
    .jump { display: none; }
    .body.shut { display: block; }
    .chev { display: none; }
    .tier { break-inside: auto; }
    .tier :global(.card) { break-inside: avoid; }
    .tier :global(.grid) { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .hero-tree { background: none; color: #000; border: 1px solid #000; }
    .hero-tree * { color: #000 !important; }
  }
</style>
