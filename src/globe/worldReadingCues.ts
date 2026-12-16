import { spanDeg } from "../geo/sphere";
import type { Controls } from "./controlsTypes";

const layoutObstacles = [
  "#chrome-rail",
  ".island-note",
  ".stage-readout",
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
  [0, 0],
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
    fullWidth: 0,
    fullHeight: 0,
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
    const occupied: Box[] = [];
    // Give the place closest to the camera first choice of space in the phone sky.
    const distanceToCamera = (cue: (typeof anchors)[number]) =>
      spanDeg(camera.lon, camera.lat, cue.lon, cue.lat);
    for (const cue of [...anchors].sort((a, b) => distanceToCamera(a) - distanceToCamera(b))) {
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
      blocks ??= blockers
        .filter((el) => el.checkVisibility({ visibilityProperty: true }))
        .map((el) => el.getBoundingClientRect())
        .filter((box) => box.width && box.height);
      if (!markerBoxes) {
        markerBoxes = worldMarkers
          .map((marker) => marker.getBoundingClientRect())
          .filter((box) => box.width && box.height);
        // The boundary text moves independently of the camera and its anchor has zero size.
        const boundary = canvas
          .closest(".zones")
          ?.querySelector("[data-dayline-label][data-visible] .scene-cue-label");
        if (boundary?.checkVisibility({ visibilityProperty: true }))
          markerBoxes.push(boundary.getBoundingClientRect());
      }
      const clear =
        x >= left && x <= right && y >= top && y <= bottom && !blocks.some((b) => crosses(x, y, 1, 1, b));
      const squeezed = cue.host.hasAttribute("data-compact-cue");
      if (!squeezed) {
        cue.fullWidth = cue.button.offsetWidth;
        cue.fullHeight = cue.button.offsetHeight;
      }
      const w = cue.fullWidth,
        h = cue.fullHeight;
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
            markerBoxes.some((b) => crosses(bx, by, w, h, b)) ||
            occupied.some((b) => crosses(bx, by, w, h, b))
          )
            continue;
          const ex = side > 0 ? dx : side < 0 ? dx + w : 0;
          const ey = side === 0 ? (dy < 0 ? dy + h : dy) : dy + h * 0.57;
          // Keep the label on the pixel grid as the projected position moves between pixels.
          const localX = Math.round(x) - frame.left,
            localY = Math.round(y) - frame.top;
          if (hidden || Math.abs(localX - cue.lastX) >= 0.2 || Math.abs(localY - cue.lastY) >= 0.2) {
            cue.host.style.transform = `translate3d(${localX.toFixed(2)}px,${localY.toFixed(2)}px,0)`;
            cue.lastX = localX;
            cue.lastY = localY;
          }
          if (hidden || squeezed || resized || cue.berth !== i) {
            cue.host.removeAttribute("data-compact-cue");
            cue.button.style.transform = `translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px)`;
            cue.line.setAttribute(
              "d",
              `M0 0 L${(ex - Math.sign(ex) * 6).toFixed(1)} ${ey.toFixed(1)} H${ex.toFixed(1)}`,
            );
          }
          occupied.push({ left: bx, top: by, right: bx + w, bottom: by + h });
          cue.berth = i;
          placed = true;
          break;
        }
      // At world scale on a short phone, the full coastal label can have no berth between Hawaii and the controls.
      if (
        !placed &&
        narrow &&
        cue.host.dataset["readingCue"] === "sf-coast" &&
        x >= left &&
        x <= right &&
        y >= top &&
        y <= bottom
      ) {
        const size = 48;
        const limit = Math.min(bottom, (surface ?? canvas.getBoundingClientRect()).bottom - 2);
        const obstacles = [...blocks, ...markerBoxes, ...occupied];
        let best: { left: number; top: number; cost: number } | undefined;
        const xs = [
          x - size / 2,
          left,
          right - size,
          ...obstacles.flatMap((b) => [b.left - size - 5, b.right + 5]),
        ];
        const ys = [
          y - size / 2,
          top,
          limit - size,
          ...obstacles.flatMap((b) => [b.top - size - 5, b.bottom + 5]),
        ];
        for (const cy of ys) {
          if (cy < top || cy + size > limit) continue;
          for (const cx of xs) {
            if (cx < left || cx + size > right) continue;
            const cost = (cx + size / 2 - x) ** 2 + (cy + size / 2 - y) ** 2;
            if (best && cost >= best.cost) continue;
            if (!obstacles.some((box) => crosses(cx, cy, size, size, box)))
              best = { left: cx, top: cy, cost };
          }
        }
        if (best) {
          const dx = best.left - x,
            dy = best.top - y;
          const edgeX = Math.min(dx + size, Math.max(dx, 0)),
            edgeY = Math.min(dy + size, Math.max(dy, 0));
          cue.host.setAttribute("data-compact-cue", "");
          cue.host.style.transform = `translate3d(${(x - frame.left).toFixed(2)}px,${(y - frame.top).toFixed(2)}px,0)`;
          cue.button.style.transform = `translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px)`;
          cue.line.setAttribute("d", `M0 0 L${edgeX.toFixed(1)} ${edgeY.toFixed(1)}`);
          occupied.push({ left: best.left, top: best.top, right: best.left + size, bottom: best.top + size });
          cue.lastX = x - frame.left;
          cue.lastY = y - frame.top;
          placed = true;
        }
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
