<script lang="ts">
  import type { TimelineKind } from './engine';

  let { kind }: { kind: TimelineKind } = $props();
  // Line drawings on a 24 by 24 grid.
  const PATHS: Record<TimelineKind, string> = {
    earth: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18M3 12h18M12 3c-5 5-5 13 0 18M12 3c5 5 5 13 0 18',
    life: 'M5 19C4 10 10 4 20 4c0 10-6 16-15 15M5 19l9-9',
    people: 'M9 11a3.5 3.5 0 1 0 0-7a3.5 3.5 0 0 0 0 7M2.5 20c0-4 3-6 6.5-6s6.5 2 6.5 6M16 5a3 3 0 0 1 0 6M18 14c2.5.7 3.5 2.800 3.5 6',
    history: 'M3 21h18M5 21V10M9 21V10M15 21V10M19 21V10M3 10h18L12 3z',
    tradition: 'M12 4c3 3 3 6 0 8c-3-2-3-5 0-8M4 13c1 5 4 7 8 7s7-2 8-7c-3 0-6 1-8 4c-2-3-5-4-8-4',
    future: 'M12 3l2.2 6.800L21 12l-6.800 2.2L12 21l-2.2-6.800L3 12l6.800-2.2z',
    family: 'M3 11l9-7l9 7M5 10v10h14V10M12 17c-4-2.5-3-6 0-4c3-2 4 1.500 0 4',
  };
</script>

<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={PATHS[kind]} /></svg>
