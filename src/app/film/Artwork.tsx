import type { CSSProperties } from "react";
import { useLayoutEffect, useRef } from "react";
import { drawFilm } from "./drawFilm";
import type { FilmId } from "./filmIds";
import { archiveFrames } from "./filmTime";
import { films } from "./films";
import day from "./plates/day.webp";
import ocean from "./plates/ocean.webp";
import polar from "./plates/polar.webp";
import night from "./plates/night.webp";
import sun from "../sun/solar-disk.webp";
import earth from "./plates/earth.webp";
import sky from "./plates/sky.webp";
export { sky };
const pictures: Record<string, string> = { day, ocean, polar, night, sun, earth, sky };
const corners = ["left top", "right top", "left bottom", "right bottom"];
export function coverStyle(art: string): CSSProperties {
  const tile = art.match(/^(sky|earth)([0-3])$/);
  return {
    backgroundImage: "url(" + pictures[tile?.[1] ?? art] + ")",
    backgroundPosition: tile ? corners[Number(tile[2])] : "center",
    backgroundSize: tile ? "202% 202%" : "contain",
  };
}
export function Artwork({ id, phone, p }: { id: FilmId; phone: boolean; p: number }) {
  const { color, art } = films[id];
  const source = id === "time" ? archiveFrames[Math.round(p * 3)].art : art;
  const fx = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const ctx = fx.current?.getContext("2d");
    if (ctx) drawFilm(ctx, id, phone, p, color);
  }, [id, phone, p, color]);
  const k = p * p * (3 - 2 * p);
  const motion =
    id === "transit"
      ? { opacity: 1 - k * 0.85, transform: "translateY(" + 29 * k + "%) scale(" + (1 + 0.96 * k) + ")" }
      : id === "ambient"
        ? {
            transform:
              "translateY(" +
              Math.sin(2 * Math.PI * p) * 2.8 +
              "%) rotate(" +
              Math.sin(2 * Math.PI * p) * 7 +
              "deg)",
          }
        : undefined;
  return (
    <div className="film-art" aria-hidden="true">
      {id === "transit" && <div className="film-plate" style={coverStyle("sky1")} />}
      <div
        className={/\d/.test(source) ? "film-plate" : "film-planet"}
        style={{ ...coverStyle(source), ...motion }}
      />
      {id !== "discover" && id !== "share" && (
        <canvas className="film-overlay" ref={fx} width={phone ? 390 : 1440} height={phone ? 844 : 900} />
      )}
      <div className="film-shade" />
    </div>
  );
}
