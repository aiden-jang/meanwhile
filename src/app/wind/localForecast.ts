import { windAt, windBearing } from "../../geo/windGrid";
import type { ObservationFrame } from "../observations/types";

type Wind = ReturnType<typeof windAt>;
export interface LocalWindSample {
  at: number;
  wind: Wind;
}

export function sampleLocalWind(
  frames: readonly ObservationFrame[],
  lon: number,
  lat: number,
): LocalWindSample[] {
  return frames.map(({ at, windGrid }) => ({ at, wind: windGrid ? windAt(windGrid, lon, lat) : null }));
}

export function localWindReading(wind: Wind) {
  const directed = wind !== null && wind.speed >= 0.5;
  return {
    speed: wind === null ? "—" : directed ? wind.speed.toFixed(1) : "<0.5",
    direction: directed ? windBearing(wind.east, wind.north) : null,
    degrees: directed ? ((Math.atan2(wind.east, wind.north) * 180) / Math.PI + 360) % 360 : null,
  };
}

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const clock = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "UTC",
});

export const forecastTime = (at: number) => `${day.format(at)} · ${clock.format(at)}`;
export const chartLeft = 27;
export const chartRight = 8;

export function windPlot(samples: readonly LocalWindSample[], width: number) {
  const speeds = samples.flatMap(({ wind }) => (wind === null ? [] : [wind.speed]));
  if (!speeds.length) return null;
  const low = Math.min(...speeds);
  const high = Math.max(...speeds);
  const idealStep = Math.max(1, high - low) / 3;
  const order = 10 ** Math.floor(Math.log10(idealStep));
  const step = ([1, 2, 5, 10].find((factor) => factor * order >= idealStep) ?? 10) * order;
  const floor = Math.max(0, Math.floor(low / step) * step);
  const ceiling = Math.max(floor + step, Math.ceil(high / step) * step);
  const y = (speed: number) => 11 + ((ceiling - speed) / (ceiling - floor)) * 68;
  const ticks = Array.from({ length: Math.round((ceiling - floor) / step) + 1 }, (_, i) => {
    const value = floor + i * step;
    return { label: Number(value.toFixed(2)), y: y(value) };
  });

  const first = samples[0]!.at;
  const last = samples.at(-1)!.at;
  const range = width - chartLeft - chartRight;
  const dots = samples.map(({ at, wind }) => ({
    at,
    x: chartLeft + (last === first ? 0.5 : (at - first) / (last - first)) * range,
    y: wind === null ? null : y(wind.speed),
  }));
  const path = dots
    .map(({ x, y }, i) => {
      if (y === null) return "";
      return `${dots[i - 1]?.y == null ? "M" : "L"}${x.toFixed(2)} ${y.toFixed(2)}`;
    })
    .join(" ");
  const lastIndex = dots.length - 1;
  const labels = lastIndex ? [0, lastIndex] : [0];
  const nextDay = samples.findIndex(({ at }) => day.format(at) !== day.format(first));
  const fits = (i: number) => i > 0 && dots[i]!.x - chartLeft > 80 && width - chartRight - dots[i]!.x > 80;
  const middle = fits(nextDay) ? nextDay : Math.floor(lastIndex / 2);
  if (width > 260 && fits(middle)) labels.splice(1, 0, middle);
  const times = labels.map(
    (i) =>
      ({
        x: dots[i]!.x,
        anchor: !lastIndex ? "middle" : i === 0 ? "start" : i === lastIndex ? "end" : "middle",
        label:
          i === 0 || i === lastIndex || i === nextDay ? forecastTime(dots[i]!.at) : clock.format(dots[i]!.at),
      }) as const,
  );
  return { dots, path, ticks, times };
}
