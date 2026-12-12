import { describe, expect, it } from "vitest";
import { drawFilm } from "./drawFilm";

function recording(phone: boolean) {
  const noop = () => {};
  let depth = 0;
  const labels: { name: string; left: number; right: number; y: number }[] = [];
  const arcs: number[] = [];
  const gradient = () => ({ addColorStop: noop });
  const measure = (text: string) => text.length * (phone ? 7 : 11);
  const context = {
    save: () => depth++,
    restore: () => depth--,
    globalAlpha: 1,
    clearRect: noop,
    beginPath: noop,
    stroke: noop,
    fill: noop,
    clip: noop,
    translate: noop,
    scale: noop,
    fillRect: noop,
    lineTo: noop,
    setLineDash: noop,
    createLinearGradient: gradient,
    createRadialGradient: gradient,
    arc: (x: number, y: number, radius: number) => arcs.push(x, y, radius),
    measureText: (text: string) => ({ width: measure(text) }),
    textAlign: "left",
    fillText(name: string, x: number, y: number) {
      const left = this.textAlign === "right" ? x - measure(name) : x;
      labels.push({ name, left, right: left + measure(name), y });
    },
  };
  return (id: string, p: number) => {
    labels.length = 0;
    arcs.length = 0;
    drawFilm(context as unknown as CanvasRenderingContext2D, id, phone, p, "#aaffee");
    return { depth, arcs: [...arcs], labels: [...labels] };
  };
}

describe.each([true, false])("film overlay on phone = %s", (phone) => {
  it("keeps tracked labels out of the header, story copy and transport at both ends and mid-flight", () => {
    const render = recording(phone);
    const scenes = [
      "aurora",
      "meteor",
      "orbit",
      "sun",
      "transit",
      "storm",
      "quake",
      "lava",
      "fire",
      "water",
      "weather",
      "time",
    ];
    for (const scene of scenes) {
      for (const p of [0, 0.25, 0.5, 0.75, 1]) {
        const { labels, depth } = render(scene, p);
        expect(depth).toBe(0);
        if (scene !== "time" || p === 0.25) expect(labels.length).toBeGreaterThan(0);
        for (const label of labels) {
          expect(label.left, label.name).toBeGreaterThanOrEqual(phone ? 16 : 570);
          expect(label.right, label.name).toBeLessThanOrEqual(phone ? 374 : 1392);
          expect(label.y, label.name).toBeGreaterThanOrEqual(phone ? 84 : 122);
          expect(label.y, label.name).toBeLessThanOrEqual(phone ? 426 : 708);
        }
      }
    }
  });

  it("restores the same particles after scrubbing and clamps the end of the flight path", () => {
    const render = recording(phone);
    const first = render("meteor", 0.35);
    expect(first.arcs.length).toBeGreaterThan(0);
    expect(render("meteor", 0.8).arcs).not.toEqual(first.arcs);
    expect(render("meteor", 0.35).arcs).toEqual(first.arcs);
    expect(render("orbit", 1.1)).toEqual(render("orbit", 1));
    expect(render("orbit", NaN)).toEqual(render("orbit", 0));
  });
});
