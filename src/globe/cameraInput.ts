import { descentDrag, scrollDescent, type ScrubDepth } from "./descentInput";

interface Point {
  x: number;
  y: number;
}
interface CameraInput {
  blocked: () => boolean;
  depthScrub: () => ScrubDepth | null;
  grab: () => void;
  begin: () => void;
  drag: (from: Point, to: Point, velocityFrom: Point, elapsed: number) => void;
  release: (stale: boolean, remaining: number) => void;
  zoom: (factor: number, x: number, y: number) => void;
  nudge: (lon: number, lat: number, factor?: number) => void;
  reset: () => void;
  change: () => void;
}

export function attachCameraInput(canvas: HTMLCanvasElement, input: CameraInput) {
  const pointers = new Map<number, Point>();
  let start: Point | null = null;
  let dragging = false;
  let draggingDepth = false;
  let lastMove = { x: 0, y: 0, t: 0 };
  let pinchDist = 0;
  const spread = () => {
    const [a, b] = [...pointers.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };
  const startDrag = (point: Point) => {
    start = point;
    dragging = false;
    draggingDepth = false;
    lastMove = { ...point, t: performance.now() };
  };
  const down = (event: PointerEvent) => {
    if (input.blocked() || event.button !== 0) return;
    try {
      canvas.setPointerCapture(event.pointerId);
    } catch {
      /* pointer already released */
    }
    const point = { x: event.clientX, y: event.clientY };
    pointers.set(event.pointerId, point);
    if (pointers.size === 1) startDrag(point);
    input.grab();
    if (pointers.size === 2) {
      draggingDepth = false;
      pinchDist = spread();
      input.begin();
      dragging = true;
    }
  };
  const move = (event: PointerEvent) => {
    const prev = pointers.get(event.pointerId);
    if (!prev || input.blocked()) return;
    const point = { x: event.clientX, y: event.clientY };
    pointers.set(event.pointerId, point);
    if (pointers.size > 2) return;
    if (pointers.size === 2) {
      const now = spread();
      if (pinchDist > 0 && now > 0) {
        const [a, b] = [...pointers.values()] as [Point, Point];
        input.zoom(now / pinchDist, (a.x + b.x) / 2, (a.y + b.y) / 2);
        pinchDist = now;
        input.change();
      }
      return;
    }
    let dy = point.y - prev.y;
    if (!dragging) {
      if (!start || Math.hypot(point.x - start.x, point.y - start.y) <= 5) return;
      dy = point.y - start.y;
      draggingDepth = !!input.depthScrub() && Math.abs(dy) > Math.abs(point.x - start.x);
      if (!draggingDepth) input.begin();
      dragging = true;
    }
    if (draggingDepth) {
      input.depthScrub()?.(descentDrag(dy, canvas.clientHeight), "drag");
      return;
    }
    const t = performance.now();
    const elapsed = (t - lastMove.t) / 1000;
    input.drag(prev, point, lastMove, elapsed);
    if (elapsed > 0.004) lastMove = { ...point, t };
    input.change();
  };
  const up = (event: PointerEvent) => {
    if (!pointers.delete(event.pointerId)) return;
    pinchDist = pointers.size === 2 ? spread() : 0;
    input.release(performance.now() - lastMove.t > 90 || event.type === "pointercancel", pointers.size);
    if (pointers.size === 0) start = null;
    // Let the pinch settle unless the remaining finger deliberately starts another drag.
    if (pointers.size === 1) startDrag(pointers.values().next().value!);
  };
  const wheel = (event: WheelEvent) => {
    if (input.blocked()) return;
    const scrub = input.depthScrub();
    if (scrub && scrollDescent(event, canvas.clientHeight, scrub)) return;
    event.preventDefault();
    const mode = event.deltaMode;
    const pixels = event.deltaY * (mode === 1 ? 16 : mode === 2 ? canvas.clientHeight : 1);
    if (!pixels) return;
    const travel = Math.abs(pixels);
    // Boost fine scroll deltas without capping large wheel gestures at a fraction of their travel.
    const fineScroll = Math.max(0, 1 - travel / 160);
    const sensitivity = 0.0011 + (0.0028 * fineScroll) / (1 + travel / 40);
    input.zoom(Math.exp(-pixels * sensitivity), event.clientX, event.clientY);
    input.change();
  };
  const reset = () => {
    if (input.blocked()) return;
    input.reset();
    input.change();
  };
  const key = (event: KeyboardEvent) => {
    if (input.blocked() || event.metaKey || event.ctrlKey || event.altKey) return;
    const active = document.activeElement;
    if (active && active !== document.body && active !== canvas && active.id !== "globe-view") return;
    const step = event.shiftKey ? 24 : 8;
    switch (event.key) {
      case "ArrowLeft":
        input.nudge(-step, 0);
        break;
      case "ArrowRight":
        input.nudge(step, 0);
        break;
      case "ArrowUp":
        input.nudge(0, step);
        break;
      case "ArrowDown":
        input.nudge(0, -step);
        break;
      case "+":
      case "=":
        input.nudge(0, 0, 1.25);
        break;
      case "-":
      case "_":
        input.nudge(0, 0, 1 / 1.25);
        break;
      case "0":
        input.reset();
        break;
      default:
        return;
    }
    event.preventDefault();
    input.change();
  };
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);
  canvas.addEventListener("wheel", wheel, { passive: false });
  canvas.addEventListener("dblclick", reset);
  window.addEventListener("keydown", key);
  return () => {
    canvas.removeEventListener("pointerdown", down);
    canvas.removeEventListener("pointermove", move);
    canvas.removeEventListener("pointerup", up);
    canvas.removeEventListener("pointercancel", up);
    canvas.removeEventListener("wheel", wheel);
    canvas.removeEventListener("dblclick", reset);
    window.removeEventListener("keydown", key);
  };
}
