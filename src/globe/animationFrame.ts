// WebGL can stall the compositor while visible. Keep a pending archive frame recoverable
// through the main thread, with only one callback owning the next step.
const FALLBACK_MS = 250;

export function createAnimationFrame(fallback: () => boolean) {
  let draw: ((now: number, paced: boolean) => void) | undefined;
  let earliest = 0;
  let paced = false;
  let animation: number | undefined;
  let timer: number | undefined;
  function cancel() {
    if (animation !== undefined) window.cancelAnimationFrame(animation);
    if (timer !== undefined) window.clearTimeout(timer);
    draw = animation = timer = undefined;
    earliest = 0;
    paced = false;
  }
  function run(now: number) {
    const next = draw;
    const skipped = paced;
    cancel();
    if (!document.hidden) next?.(now, skipped);
  }
  function tick(now: number) {
    animation = undefined;
    if (!document.hidden && now < earliest) {
      paced = true;
      animation = window.requestAnimationFrame(tick);
    } else run(now);
  }
  function armFallback() {
    if (draw && timer === undefined && fallback()) {
      timer = window.setTimeout(() => {
        timer = undefined;
        run(performance.now());
      }, FALLBACK_MS);
    }
  }
  return {
    cancel,
    watch() {
      // Input or a new reading takes the very next refresh, even during a slow orbit.
      earliest = 0;
      armFallback();
    },
    request(callback: (now: number, paced: boolean) => void, after = 0) {
      draw = callback;
      earliest = after;
      animation = window.requestAnimationFrame(tick);
      armFallback();
    },
  };
}
