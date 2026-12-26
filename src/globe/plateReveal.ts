import type { Globe } from "./scene";

export function createPlateReveal(
  plates: Globe["plates"],
  reduced: MediaQueryList,
  origins: () => { lon: number; lat: number }[],
  wake: () => void,
) {
  let started = reduced.matches;
  let progress = started ? 1 : 0;
  plates.reveal(progress);

  function start() {
    if (started) return;
    started = true;
    // Live and some stories hide boundaries. Have the complete lines ready for Explore.
    const visible = plates.visible();
    if (!visible || reduced.matches) {
      progress = 1;
      plates.reveal(progress);
    } else plates.orderFrom(origins());
    if (visible) wake();
  }

  const timer = started ? undefined : window.setTimeout(start, 8_000);
  return {
    start,
    step(dt: number) {
      if (!started || progress === 1) return false;
      progress = reduced.matches || !plates.visible() ? 1 : Math.min(1, progress + dt / 1.5);
      plates.reveal(progress);
      return progress < 1;
    },
    dispose: () => window.clearTimeout(timer),
  };
}
