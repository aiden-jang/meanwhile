export type StoryTiming = "sampled" | "elapsed" | "frames" | "panorama";

export function createStoryTimer(initial: number) {
  // An unrelated render must not rewind the playhead to the last published reading.
  let cursor = initial;
  let reading = initial;
  let previous: number | undefined;
  let publishedAt = -Infinity;
  return {
    seek(next: number) {
      cursor = reading = next;
      previous = undefined;
      publishedAt = -Infinity;
    },
    resetTime() {
      previous = undefined;
    },
    tick(
      now: number,
      last: number,
      waiting: boolean,
      rate: number,
      timing: StoryTiming,
      pace?: (position: number) => number,
    ) {
      const elapsed = previous === undefined ? 0 : now - previous;
      previous = now;
      if (!waiting) {
        const dt = timing === "elapsed" ? elapsed : Math.min(100, elapsed);
        cursor = Math.min(last, cursor + dt * rate * (pace?.(cursor) ?? 1));
      }
      if (cursor >= last) return last;
      const next = timing === "frames" ? Math.floor(cursor) : cursor;
      if (next === reading || now - publishedAt < (timing === "panorama" ? 30 : 65)) return;
      publishedAt = now;
      reading = next;
      return next;
    },
  };
}
