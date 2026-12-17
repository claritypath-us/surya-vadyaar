<script lang="ts">
  /**
   * The Kāla Chakra: an interactive wheel of Vedic time. Tap a ring segment, a
   * list row or an underlined term for its meaning and sources; zoom with
   * pinch, wheel or the + and − buttons. It is a self-contained page
   * (`public/kala-chakra.html`) shown in a frame so its own phone and desktop
   * layouts apply; the link opens it on its own, and it prints from there.
   */
  const page = `${import.meta.env.BASE_URL}kala-chakra.html`;
</script>

<section class="space-y-2" aria-labelledby="chakra-title">
  <div class="flex flex-wrap items-center gap-2">
    <h1 id="chakra-title" class="mr-auto text-lg font-bold text-maroon">Kāla Chakra</h1>
    <a class="btn-quiet inline-flex items-center" href={page} target="_blank" rel="noopener">Open full page ↗</a>
  </div>
  <iframe title="Kāla Chakra: the Vedic wheel of time" src={page} class="chakra" loading="lazy"></iframe>
</section>

<style>
  .chakra {
    display: block;
    width: 100%;
    height: calc(100dvh - 11.5rem);
    min-height: 26rem;
    border: 1px solid var(--color-line);
    border-radius: 1rem;
    background: #fff;
  }
</style>
