import { useLayoutEffect, useMemo, useRef, type PointerEvent } from "react";
import type { TonightView } from "../../geo/tonight";
import { localNightOn } from "../../geo/tonight";
import type { PassageCamera } from "../tonga/passageSurface";
import { meteorCalendar } from "./meteorCalendar";
import { radiantGround, skyFrame } from "./meteorSky";
import "./meteor-earth.css";

const MINUTE = 60_000;
type Point = { x: number; y: number; at: number };
export function MeteorGroundTrack({
  world,
  view,
  onView,
}: {
  world: PassageCamera;
  view: TonightView;
  onView: (view: TonightView) => void;
}) {
  const shower = meteorCalendar.find((s) => s.day === view.shower);
  const svg = useRef<SVGSVGElement>(null);
  const path = useRef<(Point | null)[]>([]);
  const drag = useRef<number | null>(null);
  const latest = useRef(view);
  latest.current = view;
  const track = useMemo(() => {
    if (!shower) return [];
    const { start, end } = localNightOn(view.city, shower.day);
    const samples = Math.ceil((end - start) / (5 * MINUTE));
    return Array.from({ length: samples + 1 }, (_, i) => {
      const at = Math.min(end, start + i * 5 * MINUTE);
      return { at, ...radiantGround(shower, at) };
    });
  }, [shower, view.city]);
  useLayoutEffect(() => {
    const el = svg.current;
    if (!el || !shower || !track.length) return;
    const children = [...el.querySelectorAll<SVGPathElement>("path")];
    const [observer, overhead] = [...el.querySelectorAll<SVGGElement>("g")];
    const canvas = document.querySelector<HTMLCanvasElement>("#globe-view canvas");
    if (!canvas) return;
    let previousView: number[] = [];
    const draw = () => {
      const box = el.getBoundingClientRect(),
        bounds = canvas.getBoundingClientRect();
      if (!box.width || !box.height) return;
      const project = (p: { lon: number; lat: number }) => {
        const v = world.controls.project(p.lon, p.lat, 1.006, bounds);
        return v && { x: v.x - box.left, y: v.y - box.top };
      };
      const current = latest.current;
      const point = project(radiantGround(shower, current.at)),
        city = project(current.city);
      const pose = world.controls.state();
      const layout = [
        box.width,
        box.height,
        box.left,
        box.top,
        bounds.width,
        bounds.height,
        pose.lon,
        pose.lat,
        pose.zoom,
        world.morph.value,
        current.at,
        city?.x ?? 0,
        city?.y ?? 0,
        point?.x ?? 0,
        point?.y ?? 0,
      ];
      if (layout.every((value, index) => value === previousView[index])) return;
      previousView = layout;
      const strings = ["", "", "", ""];
      const fixed = (v: number) => v.toFixed(1);
      let last: Point | null = null;
      path.current = track.map((p) => {
        const px = project(p);
        let r = px && { ...px, at: p.at };
        if (r && last && Math.abs(r.x - last.x) > box.width * 0.52) {
          last = null;
          r = null;
        }
        if (r) {
          const coord = fixed(r.x) + "," + fixed(r.y);
          strings[0] += (last ? "L" : "M") + coord;
          if (p.at <= current.at) strings[1] += (last ? "L" : "M") + coord;
          if (Math.round((p.at - track[0]!.at) / MINUTE) % 60 === 0 && last) {
            const dx = r.x - last.x,
              dy = r.y - last.y,
              dist = Math.hypot(dx, dy) || 1;
            strings[2] +=
              "M" +
              fixed(r.x - (3 * dy) / dist) +
              "," +
              fixed(r.y + (3 * dx) / dist) +
              "l" +
              fixed((6 * dy) / dist) +
              "," +
              fixed((-6 * dx) / dist);
          }
        }
        last = r;
        return r;
      });
      strings[3] = strings[0]!;
      children.forEach((c, i) => {
        if (c.getAttribute("d") !== strings[i]) c.setAttribute("d", strings[i]!);
      });
      for (const [g, p] of [
        [observer, city],
        [overhead, point],
      ] as const) {
        if (!g) continue;
        g.style.visibility =
          p && p.x > 9 && p.x < box.width - 9 && p.y > 5 && p.y < box.height - 5 ? "visible" : "hidden";
        if (!p) continue;
        const placement = "translate(" + fixed(p.x) + "," + fixed(p.y) + ")";
        if (g.getAttribute("transform") !== placement) g.setAttribute("transform", placement);
        const label = g.querySelector("text");
        if (label) {
          const left = p.x > box.width - 130;
          label.setAttribute("text-anchor", left ? "end" : "start");
          label.setAttribute("x", left ? "-11" : "11");
        }
      }
    };
    draw();
    world.afterRender.add(draw);
    return () => {
      world.afterRender.delete(draw);
    };
  }, [shower, track, world]);
  if (!shower) return null;
  function seek(event: PointerEvent<SVGPathElement>) {
    if (!svg.current || !shower) return;
    const box = svg.current.getBoundingClientRect(),
      x = event.clientX - box.left,
      y = event.clientY - box.top;
    let found: number | undefined,
      closest = Infinity;
    for (let n = 1; n < path.current.length; n++) {
      const a = path.current[n - 1],
        b = path.current[n];
      if (!a || !b) continue;
      const dx = b.x - a.x,
        dy = b.y - a.y;
      if (Math.abs(dx) > box.width / 2) continue;
      const f = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1)));
      const d = (x - a.x - dx * f) ** 2 + (y - a.y - dy * f) ** 2;
      if (d < closest) {
        closest = d;
        found = Math.round((a.at + f * (b.at - a.at)) / MINUTE) * MINUTE;
      }
    }
    if (found === undefined || found === view.at) return;
    onView(skyFrame(view.city, shower, found, view.radiantTrail ?? [], view.look));
  }
  return (
    <svg
      ref={svg}
      className="meteor-ground-track"
      aria-label={shower.name + " radiant overhead during the selected night"}
      role="img"
    >
      <path className="radiant-future" />
      <path className="radiant-elapsed" />
      <path className="radiant-hours" />
      <path
        className="radiant-touch"
        aria-hidden="true"
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) return;
          drag.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          e.preventDefault();
          seek(e);
        }}
        onPointerMove={(e) => {
          if (drag.current === e.pointerId) seek(e);
        }}
        onPointerUp={(e) => {
          if (drag.current === e.pointerId) {
            seek(e);
            drag.current = null;
          }
        }}
        onLostPointerCapture={() => {
          drag.current = null;
        }}
        onPointerCancel={() => {
          drag.current = null;
        }}
      />
      <g className="meteor-observer">
        <circle r="3.5" />
        <text y="-12">{view.city.name}</text>
      </g>
      <g className="meteor-zenith">
        <circle r="7" />
        <circle r="2.4" />
        <text y="21">Radiant overhead</text>
      </g>
    </svg>
  );
}
