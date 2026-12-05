import {
  rainArchiveMap,
  rainArchiveTarget,
  rainArchiveTimes,
  rainRange,
  scanClock,
} from "../../app/observations/rainCoastRecord";
import type { ObservationData } from "../../app/observations/types";

const images = import.meta.glob<string>("./rain-coast/*.webp", { eager: true, import: "default" });
const bounds = [-147, 22, -107, 53] as const;

export const californiaRain: ObservationData = {
  target: rainArchiveTarget,
  mapTarget: rainArchiveMap,
  lens: { globe: 1.28, map: 4.25, approachSeconds: 0.85 },
  initial: 0,
  frames: rainArchiveTimes.map((at, index) => ({
    at,
    raster: {
      url: images[`./rain-coast/${scanClock(at).replace(":", "")}.webp`]!,
      bounds,
      opacity: 0.76,
    },
    measurements: [{ label: "San Francisco grid cell", value: rainRange(index) }],
  })),
  note: "NASA GPM IMERG · 5 January 2023, 00:00–06:00 UTC. Each scan estimates the mean precipitation rate during the following half hour. Blank cells can mean less than 0.1 mm/h or missing data. The regional extract covers 147°W–107°W and 22°N–53°N.",
};
