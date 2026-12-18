import type { CSSProperties } from "react";

export function timelinePosition(value: number, min: number, max: number) {
  return max > min ? Math.max(0, Math.min(1, (value - min) / (max - min))) : 0;
}

export function playbackRange(value: number, max: number, min = 0) {
  const bounded = Math.max(min, Math.min(max, value));
  return {
    min,
    max,
    value: bounded,
    "data-playback-range": "",
    style: { "--played": timelinePosition(bounded, min, max) * 100 + "%" } as CSSProperties,
  };
}
