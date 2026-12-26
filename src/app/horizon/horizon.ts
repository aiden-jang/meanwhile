import type { HorizonStoryId } from "../earth-stories/catalogue";
import type { ReplayProps } from "../observations/RecordedReplay";

export type HorizonProps = Pick<ReplayProps, "onClose" | "closeLabel" | "onView" | "onMap" | "map">;

export interface WindowView {
  id: string;
  label: string;
  place: string;
  start: number;
  end: number;
  zone: string;
  lat: number;
  lon: number;
}
export interface HorizonRenderer {
  draw(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    index: number,
    p: number,
    compare: boolean,
  ): { x: number; y: number; visible?: boolean };
  dispose(): void;
}
export interface Horizon {
  id: HorizonStoryId;
  views: readonly WindowView[];
  compare: string;
  compareOff: string;
  group: string;
  still: number;
  duration: number;
  read(index: number, p: number, compare: boolean): { caption: string; label: string; detail: string };
  create(): Promise<HorizonRenderer>;
}

export function fraction(view: WindowView, at: number | undefined, fallback: number) {
  if (at === undefined || !Number.isFinite(at) || at < view.start || at > view.end) return fallback;
  return (at - view.start) / (view.end - view.start);
}

export function momentAt(view: WindowView, p: number) {
  return Math.round(view.start + (view.end - view.start) * p);
}

export function localTime(zone: string) {
  const time = new Intl.DateTimeFormat("en-GB", {
    timeZone: zone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const date = new Intl.DateTimeFormat("en-GB", {
    timeZone: zone,
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  return { time: time.format, date: date.format };
}

export function exposure(p: number) {
  const minutes = Math.round(240 * p);
  return Math.floor(minutes / 60) + "h " + String(minutes % 60).padStart(2, "0") + "m";
}
