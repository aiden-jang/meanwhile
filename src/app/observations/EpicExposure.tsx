import { useRef, useState, type PointerEvent } from "react";
import { attr, place, useSurveySurface, type Row } from "../earth-stories/survey/surface";
import type { ObservationFrame, ObservationView } from "./types";
import { StoryProjection } from "./StoryProjection";
import "./epic-exposure.css";

const date = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
const time = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  timeZone: "UTC",
});
const coordinate = (n: number, positive: string, negative: string) =>
  Math.abs(n).toFixed(1) + "°" + (n < 0 ? negative : positive);
const empty: readonly ObservationFrame[] = [];

function GroundTrack({
  frame,
  frames,
  seek,
  archive,
}: {
  frame: ObservationFrame;
  frames: readonly ObservationFrame[];
  seek: (at: number) => void;
  archive: boolean;
}) {
  const { ref, events } = useSurveySurface(
    (svg, view) => {
      const points = frames.map((f) => f.camera && view.ground(f.camera.lon, f.camera.lat, 1.006));
      const gaps = (i: number) => {
        const a = points[i - 1],
          b = points[i];
        return !a || !b || Math.abs(b.x - a.x) > view.width * 0.48;
      };
      const path = points
        .map((p, i) => (p ? (gaps(i) ? "M" : "L") + p.x.toFixed(1) + "," + p.y.toFixed(1) : ""))
        .join("");
      for (const line of svg.querySelectorAll("[data-epic-path]")) attr(line, "d", path);
      points.forEach((p, i) => {
        const dot = svg.querySelector('[data-exposure="' + i + '"]');
        dot?.toggleAttribute("data-off", !p);
        if (p) place(dot, p);
      });
      const selected = frame.camera && view.ground(frame.camera.lon, frame.camera.lat, 1.006);
      const mark = svg.querySelector("[data-epic-ground]");
      mark?.toggleAttribute("data-off", !selected);
      const lead = svg.querySelector(".epic-sightline");
      lead?.toggleAttribute("data-off", !selected);
      if (selected) {
        place(mark, selected);
        attr(lead, "x1", selected.x.toFixed(1));
        attr(lead, "y1", selected.y.toFixed(1));
        const margin = view.width <= 550 ? 12 : Math.max(14, Math.min(36, view.width * 0.03));
        const print = Math.max(74, Math.min(168, view.width * 0.19));
        attr(lead, "x2", (view.width - margin - print).toFixed(1));
        attr(lead, "y2", (margin + print).toFixed(1));
        const shoulder = selected.x > view.width - 100 ? -12 : 12;
        const label = mark?.querySelector("text") ?? null;
        attr(label, "x", String(shoulder));
        attr(label, "text-anchor", shoulder < 0 ? "end" : "start");
      }
      const strips: Row[][] = [];
      points.forEach((p, i) => {
        if (!p) return;
        if (gaps(i)) strips.push([]);
        strips.at(-1)?.push({ base: { x: p.x, y: p.y - 17 }, tip: { x: p.x, y: p.y + 17 }, along: i });
      });
      return strips;
    },
    (along) => seek(frames[Math.round(along)]!.at),
  );
  return (
    <svg className="epic-track" ref={ref} aria-label={archive ? "DSCOVR ground track" : "EPIC image centers"}>
      <line className="epic-sightline" />
      <path className="epic-track-line" data-epic-path="" />
      {frames.map((f, i) => (
        <circle key={f.at} data-exposure={i} r="2.2" />
      ))}
      <g data-epic-ground="">
        <circle r="8" />
        <circle r="2.6" />
        <text y="22">{archive ? "Beneath DSCOVR" : "Image center"}</text>
      </g>
      <path className="epic-track-hit" data-epic-path="" {...events} />
    </svg>
  );
}

export function EpicExposure({
  view,
  map,
  onMap,
}: {
  view: ObservationView | null;
  map: boolean;
  onMap: (map: boolean) => void;
}) {
  const [camera, setCamera] = useState(!map);
  const optical = camera && !map;
  const drag = useRef<{ x: number; index: number }>();
  const sequence = view?.epicSequence;
  const frames = sequence?.frames ?? empty;
  const frame = view?.frame;
  const index = frames.findIndex((f) => f.at === frame?.at);
  const point = frame?.camera;
  const archive = sequence?.archive ?? false;
  const formatted = frame && date.format(frame.at) + " · " + time.format(frame.at) + " UTC";
  function choose(i: number) {
    const pick = frames[Math.max(0, Math.min(frames.length - 1, i))];
    if (pick) sequence?.seek(pick.at);
  }
  function advance(e: PointerEvent<HTMLDivElement>) {
    if (!drag.current || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const width = e.currentTarget.getBoundingClientRect().width;
    choose(
      drag.current.index + Math.round(((e.clientX - drag.current.x) / (width * 0.74)) * (frames.length - 1)),
    );
  }
  return (
    <div className="epic-exposure" data-view={optical ? "camera" : map ? "map" : "globe"} data-at={frame?.at}>
      {frame && sequence && (
        <GroundTrack frame={frame} frames={frames} seek={sequence.seek} archive={archive} />
      )}
      <div className="epic-darkroom" aria-hidden="true" />
      {frame?.photograph && view?.image && (
        <>
          <div className="epic-ident">
            <span>
              DSCOVR <b>/</b> EPIC
            </span>
            <time dateTime={new Date(frame.at).toISOString()}>{formatted}</time>
          </div>
          <div
            className="epic-print"
            role="slider"
            tabIndex={0}
            aria-label="Browse camera photographs"
            aria-valuemin={1}
            aria-valuemax={frames.length}
            aria-valuenow={index + 1}
            aria-valuetext={formatted}
            onPointerDown={(e) => {
              if (!e.isPrimary || e.button !== 0) return;
              e.stopPropagation();
              e.currentTarget.setPointerCapture(e.pointerId);
              drag.current = { x: e.clientX, index };
            }}
            onPointerMove={advance}
            onPointerUp={(e) => {
              if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                advance(e);
                e.currentTarget.releasePointerCapture(e.pointerId);
              }
              drag.current = undefined;
            }}
            onLostPointerCapture={() => {
              drag.current = undefined;
            }}
            onKeyDown={(e) => {
              const target =
                e.key === "Home"
                  ? 0
                  : e.key === "End"
                    ? frames.length - 1
                    : e.key === "ArrowRight" || e.key === "ArrowUp"
                      ? index + 1
                      : e.key === "ArrowLeft" || e.key === "ArrowDown"
                        ? index - 1
                        : null;
              if (target !== null) {
                e.preventDefault();
                choose(target);
              }
            }}
          >
            <img src={view.image.src} alt={frame.photograph.alt} draggable={false} />
          </div>
          <div className="epic-caption">
            <span>{optical ? "Drag the photograph" : "Drag the ground track"}</span>
            <strong>
              {optical
                ? "Exposure " +
                  String(index + 1).padStart(2, "0") +
                  " / " +
                  String(frames.length).padStart(2, "0")
                : point && coordinate(point.lat, "N", "S") + " · " + coordinate(point.lon, "E", "W")}
            </strong>
          </div>
        </>
      )}
      <StoryProjection map={map} onMap={onMap} showEarth={false}>
        {(["Camera", "Globe", "Map"] as const).map((name) => (
          <button
            type="button"
            key={name}
            aria-pressed={name === (optical ? "Camera" : map ? "Map" : "Globe")}
            onClick={() => {
              setCamera(name === "Camera");
              onMap(name === "Map");
            }}
          >
            {name}
          </button>
        ))}
      </StoryProjection>
    </div>
  );
}
