import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { mesh } from "topojson-client";
import type { Topology } from "topojson-specification";
import countriesUrl from "world-atlas/countries-110m.json?url";
import { reportPosition } from "./reportFormat";
import { reportMapFrame, reportMapLine } from "./reportMapGeometry";
import "./report-map.css";

const names = { cyclone: "Cyclone", fire: "Wildfire", flood: "Flood", volcano: "Volcano" };
interface Position {
  lon: number;
  lat: number;
}
interface MapReport extends Position {
  kind: keyof typeof names;
  label: string;
  track?: readonly Position[] | undefined;
}

let boundaries: Promise<string> | undefined;
function countryBoundaries() {
  boundaries ??= fetch(countriesUrl)
    .then(async (response) => {
      if (!response.ok) throw new Error("Country boundaries unavailable");
      const world: Topology = await response.json();
      return mesh(world).coordinates.map(reportMapLine).join("");
    })
    .catch(() => {
      boundaries = undefined;
      return "";
    });
  return boundaries;
}

function ReportMapDialog({ report, onClose }: { report: MapReport; onClose: () => void }) {
  const panel = useRef<HTMLDialogElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  const plot = useRef<HTMLDivElement>(null);
  const title = useId();
  const [world, setWorld] = useState(false);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [borders, setBorders] = useState("");
  const [terrainFailed, setTerrainFailed] = useState(false);
  const coords = reportPosition(report);
  const track = useMemo(
    () => reportMapLine(report.track?.map((fix) => [fix.lon, fix.lat]) ?? []),
    [report.track],
  );
  useLayoutEffect(() => {
    const dialog = panel.current!;
    const area = plot.current!;
    dialog.showModal();
    back.current?.focus({ preventScroll: true });
    const measure = () => setSize({ width: area.clientWidth, height: area.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(area);
    return () => {
      observer.disconnect();
      dialog.close();
    };
  }, []);
  useEffect(() => {
    let active = true;
    void countryBoundaries().then((path) => {
      if (active) setBorders(path);
    });
    return () => {
      active = false;
    };
  }, []);
  const frame = reportMapFrame(report.lon, report.lat, size.width, size.height, world);
  const tiles = [0];
  if (!world && frame.left - 180 * frame.scaleX > 0) tiles.unshift(-360);
  if (!world && frame.left + 180 * frame.scaleX < size.width) tiles.push(360);
  const gridStep = world ? 30 : 10;
  let grid = "";
  for (let lon = -180; lon <= 180; lon += gridStep) grid += "M" + lon + ",-90v180";
  for (let lat = -90; lat <= 90; lat += gridStep) grid += "M-180," + lat + "h360";
  return createPortal(
    <dialog
      ref={panel}
      className="report-map"
      data-kind={report.kind}
      aria-labelledby={title}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key === "Escape") {
          event.preventDefault();
          onClose();
        }
      }}
    >
      <header className="report-map-bar">
        <button ref={back} type="button" onClick={onClose} aria-label="Back to report">
          <span aria-hidden="true">‹ </span>Back to report
        </button>
        <span>{names[report.kind]} report</span>
      </header>
      <div className="report-map-heading">
        <h2 id={title}>{report.label}</h2>
        <p>{coords}</p>
      </div>
      <figure>
        <div className="report-map-plot" ref={plot}>
          {size.width > 0 && size.height > 0 && (
            <svg
              role="img"
              aria-label={`Reported position at ${coords}`}
              viewBox={`0 0 ${size.width} ${size.height}`}
              data-lon={report.lon}
              data-lat={report.lat}
            >
              <g transform={`translate(${frame.left} ${frame.top}) scale(${frame.scaleX} ${frame.scaleY})`}>
                {tiles.map((offset) => (
                  <g key={offset} transform={`translate(${offset})`}>
                    <image
                      href="/earth/terrain.webp"
                      x="-180"
                      y="-90"
                      width="360"
                      height="180"
                      preserveAspectRatio="none"
                      opacity=".76"
                      onError={() => setTerrainFailed(true)}
                    />
                    <path d={grid} className="report-map-grid" vectorEffect="non-scaling-stroke" />
                    <path d={borders} className="report-map-borders" vectorEffect="non-scaling-stroke" />
                    {track && (
                      <path d={track} className="report-map-track" vectorEffect="non-scaling-stroke" />
                    )}
                  </g>
                ))}
              </g>
              <g className="report-map-marker" transform={`translate(${frame.markerX} ${frame.markerY})`}>
                <circle r="12" fillOpacity=".22" stroke="currentColor" strokeWidth="1.5" />
                <circle r="4.5" />
              </g>
            </svg>
          )}
          <div role="group" aria-label="Map extent" className="report-map-extent">
            <button type="button" aria-pressed={!world} onClick={() => setWorld(false)}>
              Region
            </button>
            <button type="button" aria-pressed={world} onClick={() => setWorld(true)}>
              World
            </button>
          </div>
        </div>
        <figcaption>
          <span>{report.kind === "cyclone" && track ? "Selected reported fix" : "Reported position"}</span>
          <small>
            {terrainFailed && !borders
              ? "Basemap unavailable"
              : terrainFailed
                ? "Basemap · Natural Earth"
                : "Basemap · NASA Blue Marble (2004)" + (borders ? " / Natural Earth" : "")}
          </small>
        </figcaption>
      </figure>
    </dialog>,
    document.querySelector(".frame") ?? document.body,
  );
}

export function ReportMapAction(report: MapReport) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  if (
    !Number.isFinite(report.lon) ||
    !Number.isFinite(report.lat) ||
    Math.abs(report.lat) > 90 ||
    Math.abs(report.lon) > 180
  )
    return null;
  return (
    <>
      <button
        ref={trigger}
        className="report-map-action"
        type="button"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        Show on map
      </button>
      {open && (
        <ReportMapDialog
          report={report}
          onClose={() => {
            setOpen(false);
            requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }));
          }}
        />
      )}
    </>
  );
}
