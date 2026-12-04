import type { Controls } from "./controls";

type Coordinate = [number, number] | null;
const coordinates = new WeakMap<SVGPathElement, { text: string; points: Coordinate[] }>();

/** Both the forecast ridge and the probe follow the same projection as Earth. */
export function projectAuroraSection(svg: SVGSVGElement, controls: Controls, viewport: DOMRect) {
  const box = svg.getBoundingClientRect();
  if (!box.width || !box.height) return;
  for (const path of svg.querySelectorAll<SVGPathElement>("path[data-aurora-path]")) {
    const text = path.dataset["auroraPath"]!;
    let saved = coordinates.get(path);
    if (!saved || saved.text !== text) {
      saved = { text, points: JSON.parse(text) as Coordinate[] };
      coordinates.set(path, saved);
    }
    let line = "";
    let previous: { x: number; y: number } | null = null;
    for (const cell of saved.points) {
      const point = cell && controls.project(cell[0], cell[1], 1.01, viewport);
      if (point) {
        const same = previous && Math.abs(point.x - previous.x) < box.width * 0.45;
        line += `${same ? "L" : "M"}${(point.x - box.left).toFixed(1)},${(point.y - box.top).toFixed(1)}`;
      }
      previous = point;
    }
    if (path.getAttribute("d") !== line) path.setAttribute("d", line);
  }
}
