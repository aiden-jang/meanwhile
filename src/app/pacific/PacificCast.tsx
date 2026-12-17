import { useRef, type CSSProperties, type PointerEvent } from "react";
import { ease } from "./aloha";
import { atlanticBottom, pacificBottom, marks, positionAt } from "./oceanSamples";
import { underwaterStart } from "./pacificMoment";
import "./pacific-cast.css";

const lines = marks.map((data, i) =>
  data
    .map(([t, d]) =>
      [(8 + t * 3.5).toFixed(2), ((360 * d) / (i ? atlanticBottom : pacificBottom)).toFixed(2)].join(","),
    )
    .join(" "),
);
export function PacificCast({
  position,
  meters,
  temperature,
  atlantic,
  inspect,
  seek,
  rotate,
  disabled,
}: {
  position: number;
  meters: number;
  temperature: number;
  atlantic: boolean;
  inspect: () => void;
  seek: (position: number) => void;
  rotate: (angle: number) => void;
  disabled: boolean;
}) {
  const scale = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; x: number; y: number; depth: number; moved: boolean }>();
  const max = atlantic ? atlanticBottom : pacificBottom;
  const step = atlantic ? 100 : 200;
  const fraction = meters / max;
  const visible = position >= underwaterStart;
  function start(e: PointerEvent<HTMLButtonElement>) {
    if (!e.isPrimary || e.button !== 0) return;
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, depth: meters, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent<HTMLButtonElement>) {
    const held = drag.current;
    if (!held || held.id !== e.pointerId || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const dy = e.clientY - held.y,
      dx = e.clientX - held.x;
    if (!held.moved && Math.hypot(dx, dy) < 4) return;
    held.moved = true;
    rotate(dx * 0.024);
    held.x = e.clientX;
    const span = scale.current?.getBoundingClientRect().height || innerHeight * 0.36;
    seek(positionAt(held.depth + (dy * max) / span, atlantic));
  }
  function scrub(e: PointerEvent<HTMLDivElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    seek(positionAt((max * (e.clientY - box.top)) / box.height, atlantic));
  }
  const title = atlantic ? "Argo float" : "Station ALOHA sampling instrument";
  return (
    <div
      className="pacific-cast"
      style={
        {
          "--cast-fraction": fraction,
          "--cast-mark": fraction * 100 + "%",
          "--cast-rise": ease(420, 545, position),
        } as CSSProperties
      }
    >
      <button
        type="button"
        className="pacific-instrument"
        data-position={position}
        data-depth={meters}
        data-argo={atlantic || undefined}
        aria-label={"Inspect " + title}
        disabled={disabled || !visible}
        onPointerDown={start}
        onPointerMove={move}
        onPointerCancel={() => {
          drag.current = undefined;
        }}
        onClick={(e) => {
          if (!e.detail || !drag.current?.moved) inspect();
        }}
      >
        <span role="img" aria-label={title} />
      </button>
      <div
        ref={scale}
        className="pacific-scale"
        aria-hidden="true"
        style={{ opacity: ease(440, 510, position), pointerEvents: visible && !disabled ? "auto" : "none" }}
        onPointerDown={(e) => {
          if (e.button === 0) {
            e.currentTarget.setPointerCapture(e.pointerId);
            scrub(e);
          }
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) scrub(e);
        }}
      >
        <svg viewBox="0 0 105 360" preserveAspectRatio="none">
          <polyline points={lines[+atlantic]} fill="none" stroke="#d8f6ff88" strokeWidth="1.5" />
          <circle cx={8 + temperature * 3.5} cy={360 * fraction} r="4" fill="#ffdaaa" />
        </svg>
        {Array.from({ length: Math.ceil(max / step) }, (_, i) => (
          <i key={i} style={{ top: ((i * step) / max) * 100 + "%" }}>
            {i % 5 === 0 && <span>{i ? (i * step) / 1000 + " km" : "0 m"}</span>}
          </i>
        ))}
        <b />
      </div>
    </div>
  );
}
