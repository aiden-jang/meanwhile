import { playbackRange } from "../observations/playbackRange";
import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { ReplayPanel, type ReplayProps } from "../observations/RecordedReplay";
import { useStorySession } from "../observations/StorySession";
import { useObservationImage } from "../observations/useObservationData";
import { StoryDock } from "../observations/StoryDock";
import { ObservationChart } from "../observations/ObservationChart";
import { useStoryNavigation } from "../journeys/StoryNavigation";
import { OahuStations } from "./OahuStations";
import { BuoyLink, openCoastalReading } from "./BuoyLink";
import records from "./oahu-record.json";
import relief from "./oahu-relief.webp";
import "./oahu.css";

let loadedRelief: HTMLImageElement | null = null;
const arrive = () => {};
const epoch = Date.UTC(2025, 9, 9);
const target = { lon: -157.94, lat: 21.48, zoom: 3.15 };
const lens = { globe: 14.5, map: 58, approachSeconds: 1.15 };
const raster = { url: relief, bounds: [-158.390205, 21.15, -157.499795, 21.8] as const, opacity: 1 };
const timestamp = (minute: number) => epoch + minute * 60000;
const closest = (rows: number[][], at: number) =>
  rows.reduce(
    (best, row, i) =>
      Math.abs(timestamp(row[0]!) - at) < Math.abs(timestamp(rows[best]![0]!) - at) ? i : best,
    0,
  );
const isoClock = (at: number) => new Date(at).toISOString().slice(11, 16) + " UTC";
const seriesFor = (id: "tide" | "swell") => [
  {
    id,
    label: id === "tide" ? "Observed tide" : "Significant wave height",
    samples: records[id].map((row) => [timestamp(row[0]!), row[1]!] as const),
  },
  ...(id === "tide"
    ? [
        {
          id: "predicted",
          label: "Predicted tide",
          samples: records.tide.map((row) => [timestamp(row[0]!), row[2]!] as const),
        },
      ]
    : []),
];

export function OahuRecord({ id, onView, ...panel }: ReplayProps & { id: "tide" | "swell" }) {
  const tide = id === "tide";
  const nav = useStoryNavigation();
  const { initial, remember } = useStorySession();
  const rows = records[id];
  const [index, setIndex] = useState(() => closest(rows, initial?.at ?? timestamp(12 * 60)));
  const [playing, setPlaying] = useState(false);
  const [minute, height, aux] = rows[index]!;
  const at = timestamp(minute!);
  const tag = tide ? "Honolulu Harbor" : "Mokapu Point";
  const clock = isoClock(at);
  const value = height!.toFixed(2) + " m";
  const series = useMemo(() => seriesFor(id), [id]);
  const image = useObservationImage(relief);
  const frame = useMemo(() => ({ at, raster }), [at]);
  const [settled, setSettled] = useState<boolean>();
  const framing = useMemo(() => ({ map: panel.map, onReady: () => setSettled(panel.map) }), [panel.map]);
  useLayoutEffect(() => {
    loadedRelief ??= image.element;
    if (!loadedRelief) return;
    onView({
      kind: "observation",
      target,
      frame,
      image: loadedRelief,
      lens,
      arrive,
      cameraKey: "oahu",
      localSurveyProjection: true,
      showPlateBoundaries: false,
      comparisonFrame: framing,
    });
    remember?.({ at, chapter: "oahu", choice: tide ? "1612340" : "098", map: panel.map });
  }, [onView, frame, image.status, image.element, at, remember, tide, panel.map, framing]);
  useEffect(() => {
    if (!playing) return;
    if (index === rows.length - 1) {
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => setIndex(index + 1), 220);
    return () => window.clearTimeout(timer);
  }, [index, playing, rows]);
  const seek = (i: number) => {
    setPlaying(false);
    setIndex(i);
  };
  return (
    <ReplayPanel
      {...panel}
      title={tide ? "Tide Watch" : "Swell Lines"}
      location="Oʻahu · Hawaiʻi"
      status={null}
      className="oahu-record"
      subtitle={
        tide
          ? "The harbor gauge measures water level every six minutes."
          : "The offshore buoy measures significant wave height every half hour."
      }
      deferSharedView
      sharing={false}
      ending={false}
      journeyControls={false}
      inset={
        <OahuStations
          tide={tide}
          value={value}
          clock={clock}
          ready={settled === panel.map}
          openBuoy={tide && nav ? (trigger) => openCoastalReading(nav, trigger, at, panel.map) : undefined}
        />
      }
      primaryAction={
        <>
          <div className="oahu-readout">
            <div className="oahu-instrument">
              {tide ? "NOAA tide gauge 1612340" : "PacIOOS · CDIP buoy 098"}
            </div>
            <h3>{tag}</h3>
            <div className="oahu-primary">
              <strong>{value}</strong>
              <span>{tide ? "above MLLW" : "significant wave height"}</span>
            </div>
            <div className="oahu-clock">
              <span>9 Oct 2025</span>
              <time dateTime={new Date(at).toISOString()}>{clock}</time>
            </div>
          </div>
          {tide && nav && <BuoyLink at={at} map={panel.map} />}
        </>
      }
      sources={
        <>
          <a href="https://tidesandcurrents.noaa.gov/stationhome.html?id=1612340">NOAA CO-OPS · Honolulu</a>
          <a href="https://www.ndbc.noaa.gov/station_page.php?station=51202">
            NOAA NDBC · Mokapu Point, station 51202
          </a>
          <a href="https://www.usgs.gov/3d-elevation-program">USGS 3DEP · land relief</a>
        </>
      }
    >
      <div className="oahu-plot">
        <div>
          <strong>{tide ? "Harbor water level" : "Offshore wave height"}</strong>
          <span>{tide ? "6-minute samples" : "30-minute samples"}</span>
        </div>
        <ObservationChart
          series={series}
          at={at}
          units="m"
          station={id}
          onSeek={(time) => seek(closest(rows, time))}
        />
        <small>
          {tide ? "Predicted tide" : "Dominant wave period"}{" "}
          <b>
            {aux!.toFixed(2)} {tide ? "m" : "s"}
          </b>
        </small>
      </div>
      <StoryDock>
        <div className="oahu-dock">
          <div>
            <label htmlFor="oahu-time">{tide ? "Harbor reading" : "Buoy reading"}</label>
            <output>{clock}</output>
          </div>
          <input
            id="oahu-time"
            aria-valuetext={clock}
            type="range"
            className="scrub-slider"
            {...playbackRange(index, rows.length - 1)}
            onChange={(e) => seek(e.currentTarget.valueAsNumber)}
          />
          <button
            type="button"
            onClick={() => {
              if (!playing && index === rows.length - 1) setIndex(0);
              setPlaying(!playing);
            }}
          >
            {playing ? "Pause" : "Play"}
          </button>
        </div>
      </StoryDock>
    </ReplayPanel>
  );
}
