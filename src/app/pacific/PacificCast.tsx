import type { CSSProperties } from "react";
import { memo } from "react";
import instrument from "./ctd.webp";
import { deepestPressure, depthAtPressure } from "./aloha";
import "./pacific-cast.css";

const scale = Array.from({ length: 25 }, (_, i) => i * 200);
const bottom = depthAtPressure(deepestPressure);

const CastScale = memo(function CastScale() {
  return (
    <div className="pacific-scale" aria-hidden="true">
      {scale.map((meters) => (
        <i key={meters} style={{ top: `${(meters / 4800) * 100}%` }}>
          {meters % 1000 === 0 && <span>{meters ? `${meters / 1000} km` : "0 m"}</span>}
        </i>
      ))}
      <b />
    </div>
  );
});

export function PacificCast({ meters, reveal }: { meters: number; reveal: number }) {
  return (
    <div
      className="pacific-cast"
      aria-hidden={reveal < 1}
      style={
        {
          opacity: reveal,
          "--cast-fraction": meters / bottom,
          "--cast-mark": `${meters / 48}%`,
        } as CSSProperties
      }
    >
      <div className="pacific-water" />
      <div className="pacific-bed" />
      <div className="pacific-instrument">
        <img
          src={instrument}
          alt="Station ALOHA sampling instrument"
          width="500"
          height="500"
          draggable={false}
        />
      </div>
      <CastScale />
    </div>
  );
}
