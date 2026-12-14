import { describe, expect, it } from "vitest";
import { orbitFrame } from "./orbit";

const size = 80;
const width = 128;
const duration = 2048 / 0.019;

function scene() {
  const terrain = new Uint8ClampedArray(width * width);
  const lights = new Uint8ClampedArray((width * width) / 2);
  const rgba = new Uint8ClampedArray(size * size * 4);
  const render = orbitFrame(size, { width, lights, terrain }, rgba);
  const sample = (x: number, y: number) => {
    const offset = (y * size + x) * 4;
    return Array.from(rgba.slice(offset, offset + 4));
  };
  return { terrain, lights, rgba, render, sample };
}

describe("rotating Earth", () => {
  it("faces the Caribbean, turns east and wraps the same latitude without a seam", () => {
    const { terrain, rgba, render, sample } = scene();
    const start = Math.floor((width * 660) / 2048);
    const row = Math.floor(width * ((90 - 20) / 360));
    terrain[2 * (row * width + start)] = 200;
    terrain[2 * (row * width + 1)] = 255;
    expect(render(0)).toBe(true);
    const first = rgba.slice();
    const red = () => sample(40, 40)[0];
    const center = red();
    expect(render(1)).toBe(false);
    render(duration / width);
    expect(red()).toBeLessThan(center);
    render((duration / width) * (width + 1 - start));
    expect(red()).toBeGreaterThan(center);
    expect(render(duration)).toBe(true);
    expect(rgba).toEqual(first);
  });

  it("illuminates the dark hemisphere only and leaves the sky transparent", () => {
    const { lights, render, sample } = scene();
    render(0);
    const day = sample(20, 40);
    const night = sample(60, 40);
    lights.fill(100);
    render(duration / 2);
    expect(sample(20, 40)).toEqual(day);
    expect(sample(60, 40)[0]).toBeGreaterThan(night[0]);
    expect(sample(60, 40)[3]).toBe(255);
    expect(sample(0, 0)[3]).toBe(0);
    expect(sample(4, 40)[3]).toBeGreaterThan(0);
  });
});
