import { it, expect } from "vitest";
import { Vector3, Vector4, type WebGLRenderer, type Camera, type Scene } from "three";
import { drawDaylight, setDaylightSplit } from "./daylightSplit";
it("draws both times through one camera, preserving the original clip and sun", () => {
  const camera = {} as Camera;
  const sun = new Vector3(1, 0, 0);
  const clip = new Vector4(20, 0, 920, 650);
  const frames: unknown[] = [];
  const renderer = {
    domElement: {
      clientWidth: 1000,
      clientHeight: 650,
      getBoundingClientRect: () => ({ left: -10, width: 1000 }),
    },
    getScissor: (out: Vector4) => out.copy(clip),
    getScissorTest: () => true,
    setScissorTest: () => {},
    setScissor: (x: number | Vector4, y: number, w: number, h: number) =>
      typeof x === "number" ? clip.set(x, y, w, h) : clip.copy(x),
    render: (_: unknown, c: Camera) => {
      expect(c).toBe(camera);
      frames.push([clip.x, clip.z, sun.x]);
    },
  } as unknown as WebGLRenderer;
  try {
    setDaylightSplit({ at: Date.UTC(2026, 5, 21), x: 500 });
    drawDaylight(renderer, {} as Scene, camera, sun);
    expect(frames).toEqual([
      [20, 490, expect.not.closeTo(1)],
      [510, 430, 1],
    ]);
    expect(clip.toArray()).toEqual([20, 0, 920, 650]);
    expect(sun.toArray()).toEqual([1, 0, 0]);
  } finally {
    setDaylightSplit(null);
  }
});
