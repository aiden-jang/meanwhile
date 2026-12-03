import { spanDeg } from "../geo/sphere";
import type { Controls } from "./controlsTypes";

const layoutObstacles = [
  "#chrome-rail",
  ".island-note",
  ".stage-readout",
  ".dayline-label",
  ".explorer-fold",
  ".projection-switch",
  ".radar-canvas-credit",
].join(",");
const berths = [
  [1, -1],
  [-1, -1],
  [1, 1],
  [-1, 1],
  [0, -1],
  [0, 1],
  [-1, 0],
  [1, 0],
  [0, 2],
  [0, -2],
  [-1, -2],
  [1, -2],
] as const;
type Box = Pick<DOMRect, "top" | "left" | "right" | "bottom">;
const crosses = (x: number, y: number, w: number, h: number, b: Box) =>
  x < b.right + 4 && x + w > b.left - 4 && y < b.bottom + 4 && y + h > b.top - 4;
const painters = new WeakMap<
  HTMLCanvasElement,
  (controls: Controls, worldMarkers: readonly HTMLElement[]) => void
>();

export function mountWorldReadingCues(group: HTMLElement, canvas: HTMLCanvasElement) {
  const anchors = [...group.querySelectorAll<HTMLElement>("[data-reading-cue]")].map((host) => ({
    host,
    button: host.querySelector("button")!,
    line: host.querySelector("path")!,
    lon: Number(host.dataset["lon"]),
    lat: Number(host.dataset["lat"]),
    lastX: NaN,
    lastY: NaN,
    berth: 0,
  }));
  const blockers = [...document.querySelectorAll(layoutObstacles)];
  let resized = true;
  const onResize = () => {
    resized = true;
    canvas.dispatchEvent(new CustomEvent("scene-annotation"));
  };
  const observer = new ResizeObserver(onResize);
  [group, canvas, ...blockers, ...anchors.map((a) => a.button)].forEach((el) => observer.observe(el));
  function draw(controls: Controls, worldMarkers: readonly HTMLElement[]) {
    const camera = controls.state();
    let frame: DOMRect | undefined, surface: DOMRect | undefined;
    let blocks: DOMRect[] | undefined, markerBoxes: DOMRect[] | undefined;
    for (const cue of anchors) {
      const hidden = cue.host.hasAttribute("data-cue-hidden");
      const distance = spanDeg(camera.lon, camera.lat, cue.lon, cue.lat);
      const point =
        distance < (hidden ? 37 : 40) &&
        controls.project(cue.lon, cue.lat, 1.003, (surface ??= canvas.getBoundingClientRect()));
      if (!point) {
        if (!hidden) cue.host.setAttribute("data-cue-hidden", "");
        cue.lastX = cue.lastY = NaN;
        continue;
      }
      frame ??= group.getBoundingClientRect();
      const { x, y } = point;
      const left = Math.max(frame.left, 0) + 8,
        right = Math.min(frame.right, innerWidth) - 8;
      const top = Math.max(frame.top, 60) + 6,
        bottom = Math.min(frame.bottom, innerHeight) - 8;
      blocks ??= blockers.map((el) => el.getBoundingClientRect()).filter((box) => box.width && box.height);
      markerBoxes ??= worldMarkers
        .map((marker) => marker.getBoundingClientRect())
        .filter((box) => box.width && box.height);
      const clear =
        x >= left && x <= right && y >= top && y <= bottom && !blocks.some((b) => crosses(x, y, 1, 1, b));
      const w = cue.button.offsetWidth,
        h = cue.button.offsetHeight;
      const narrow = innerWidth < 700,
        gap = narrow ? 13 : 22,
        rise = narrow ? 15 : 24;
      let placed = false;
      if (clear && w && h)
        for (let n = 0; n < berths.length; n++) {
          const i = (cue.berth + n) % berths.length;
          const [side, vertical] = berths[i]!;
          const sideGap = vertical === 0 && narrow ? 8 : gap;
          const dx = side > 0 ? sideGap : side < 0 ? -w - sideGap : -w / 2;
          const clearance = Math.abs(vertical) === 2 ? rise + h / 2 : rise;
          let dy = vertical < 0 ? -h - clearance : vertical > 0 ? clearance : -h / 2;
          if (vertical === -2 && side !== 0) dy = Math.min(-h - 6, Math.max(dy, top - y));
          const bx = x + dx,
            by = y + dy;
          if (
            bx < left ||
            by < top ||
            bx + w > right ||
            by + h > bottom ||
            blocks.some((b) => crosses(bx, by, w, h, b)) ||
            markerBoxes.some((b) => crosses(bx, by, w, h, b))
          )
            continue;
          const ex = side > 0 ? dx : side < 0 ? dx + w : 0;
          const ey = side === 0 ? (dy < 0 ? dy + h : dy) : dy + h * 0.57;
          const localX = x - frame.left,
            localY = y - frame.top;
          if (hidden || Math.abs(localX - cue.lastX) >= 0.2 || Math.abs(localY - cue.lastY) >= 0.2) {
            cue.host.style.transform = `translate3d(${localX.toFixed(2)}px,${localY.toFixed(2)}px,0)`;
            cue.lastX = localX;
            cue.lastY = localY;
          }
          if (hidden || resized || cue.berth !== i) {
            cue.button.style.transform = `translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px)`;
            cue.line.setAttribute(
              "d",
              `M0 0 L${(ex - Math.sign(ex) * 6).toFixed(1)} ${ey.toFixed(1)} H${ex.toFixed(1)}`,
            );
          }
          cue.berth = i;
          placed = true;
          break;
        }
      if (hidden === placed) cue.host.toggleAttribute("data-cue-hidden", !placed);
    }
    resized = false;
  }
  painters.set(canvas, draw);
  return () => {
    observer.disconnect();
    if (painters.get(canvas) === draw) painters.delete(canvas);
  };
}

export function positionWorldReadingCues(
  canvas: HTMLCanvasElement,
  controls: Controls,
  worldMarkers: readonly HTMLElement[],
) {
  painters.get(canvas)?.(controls, worldMarkers);
}
