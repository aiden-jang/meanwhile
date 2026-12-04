import { describe, expect, it } from "vitest";
import signals from "../../sources/observations/recordings/tohoku-onset-signals.json";
import { stationInkFrame } from "./stationInk";
import { waves } from "./waveRecordings";

const pair = [waves[0]!, waves[1]!];
const getInk = (seconds: number, color: number) =>
  stationInkFrame(pair, seconds).paths.find((path) => path.color === color);
const amber = 0xffc58d;
const cyan = 0x96e5ed;

describe("GSN station ink", () => {
  it("writes only the samples available at the held second and keeps the earlier record on the globe", () => {
    expect(getInk(0, amber)).toBeUndefined();
    expect(getInk(100, cyan)).toBeUndefined();
    const first = getInk(100, amber)!;
    expect(first.points.length).toBe(77);
    const held = getInk(145, amber)!;
    expect(held.points.length).toBe(121);
    expect(getInk(288, amber)).toEqual(held);
    expect(getInk(288, cyan)!.points.length).toBe(31);
    expect(getInk(110, amber)!.points.slice(0, first.points.length)).toEqual(first.points);
    const pens = (t: number) => stationInkFrame(pair, t).marks.map((point) => point.id);
    expect(pens(100)).toEqual(["MAJO", "MAJO-pen", "TATO"]);
    expect(pens(360)).toEqual(["MAJO", "TATO", "TATO-pen"]);
    expect(getInk(100, amber)).toEqual(first);
  });
  it("matches the signed extrema of the independently archived five-second bins at the same UTC", () => {
    const data: Record<string, readonly number[]> = signals;
    for (const station of waves) {
      const x: number[] = [];
      const y: number[] = [];
      const signal = data[station.id]!;
      const start = station.onset!.start;
      for (let t = Math.ceil(start / 5) * 5; t + 5 <= start + signal.length; t += 5) {
        const bin = station.envelope[t / 5];
        if (!bin) continue;
        const samples = signal.slice(t - start, t - start + 5);
        x.push(Math.min(...samples), Math.max(...samples));
        y.push(bin[0]!, bin[1]!);
      }
      const mean = (values: number[]) => values.reduce((sum, v) => sum + v, 0) / values.length;
      const a = mean(x),
        b = mean(y);
      const sum = x.reduce((value, n, i) => value + (n - a) * (y[i]! - b), 0);
      const variance = (values: number[], m: number) => values.reduce((v, n) => v + (n - m) ** 2, 0);
      expect(sum / Math.sqrt(variance(x, a) * variance(y, b)), station.id).toBeGreaterThan(0.99);
    }
  });
});
