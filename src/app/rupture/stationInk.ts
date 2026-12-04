import signals from "../../sources/observations/recordings/tohoku-onset-signals.json";
import type { GeoPoint, ObservationMark, ObservationPath } from "../observations/types";
import { onsetSpan, type Station } from "./waveRecordings";

const recordings: Readonly<Record<string, readonly (number | null)[]>> = signals;
const lead = 1.2;
const width = 17.8;
const amplitude = 3.2;

const inks = [
  { line: 0xffc58d, nib: 0xffe3b8, rail: 0x756e63 },
  { line: 0x96e5ed, nib: 0xceffff, rail: 0x5e777d },
] as const;

function paperPoint(station: Station, degrees: number, rise = 0): GeoPoint {
  return { lon: ((station.lon + degrees + 540) % 360) - 180, lat: station.lat + rise, lift: 0.009 };
}

function paper(station: Station, color: number): ObservationPath[] {
  const points = Array.from({ length: 9 }, (_, i) => paperPoint(station, lead + (width * i) / 8));
  const ticks = [0, 30, 60, 90, 120].map((second) => {
    const degrees = lead + (second * width) / onsetSpan;
    const length = second === 30 ? 0.45 : 0.23;
    return { color, points: [paperPoint(station, degrees, -length), paperPoint(station, degrees, length)] };
  });
  return [{ color, points: [paperPoint(station, 0), points[0]!] }, { color, points }, ...ticks];
}

// The 900× archived sonifications retain one sample per recorded second when decoded at
// 900 Hz. Each two-minute excerpt has its own fixed gain; an absent source bin stays a gap.
export function stationInkFrame(pair: readonly Station[], seconds: number) {
  const paths: ObservationPath[] = [];
  const marks: ObservationMark[] = [];
  pair.slice(0, 2).forEach((station, slot) => {
    const ink = inks[slot]!;
    const start = station.onset?.start;
    const samples = recordings[station.id];
    if (start === undefined || !samples) return;
    paths.push(...paper(station, ink.rail));
    marks.push({ ...paperPoint(station, 0), id: station.id, size: 7, color: ink.nib });
    const count = Math.min(samples.length, Math.max(0, Math.floor(seconds - start) + 1));
    let run: GeoPoint[] = [];
    const finish = () => {
      if (run.length > 1) paths.push({ color: ink.line, points: run, widthPx: 1.85 });
      run = [];
    };
    for (let i = 0; i < count; i++) {
      const level = samples[i];
      if (level === undefined || level === null) {
        finish();
        continue;
      }
      const point = paperPoint(station, lead + (width * i) / onsetSpan, (level * amplitude) / 1000);
      run.push(point);
      if (i === count - 1 && seconds < start + onsetSpan)
        marks.push({ ...point, id: station.id + "-pen", size: 6, color: ink.nib });
    }
    finish();
  });
  return { paths, marks };
}
