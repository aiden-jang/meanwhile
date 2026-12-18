import { ExperienceEnding } from "../journeys/ExperienceEnding";
import { PressureChart } from "./PressureChart";
import { KeepPressure } from "./KeepPressure";
import { pressureShare } from "./pressureShare";
import { ShareMoment } from "../observations/StorySession";
import { ANTIPODE, ERUPTION, pressureAt, stations, timeLabel } from "./tongaTimeline";
import type { TongaStation, useTongaPlayback } from "./useTongaPlayback";

export function TongaConsole({
  playback,
  station,
  map,
  isOrbit,
  isVapor,
  inspect,
  kept,
  onRecording,
}: {
  playback: ReturnType<typeof useTongaPlayback>;
  station: TongaStation;
  map: boolean;
  isOrbit: boolean;
  isVapor: boolean;
  inspect: (minute: number) => void;
  kept: () => void;
  onRecording: ((station?: TongaStation) => void) | undefined;
}) {
  const { assets, images, minute, view, ended } = playback;
  const hasPressureReading = pressureAt(station, minute) !== null;
  return (
    <div className="archive-scene-console">
      {(assets === "partial" || assets === "error") && (
        <p className="observation-note" role="status">
          {assets === "partial"
            ? images.infrared
              ? "Water-vapor imagery unavailable. Infrared and pressure readings remain available."
              : "Infrared imagery unavailable. Water-vapor and pressure readings remain available."
            : "Satellite scans unavailable. The estimated wave and pressure readings remain available."}
        </p>
      )}
      <div className="archive-scene-controls tonga-chapters" role="group" aria-label="Tonga chapters">
        <button type="button" aria-pressed={!isVapor && !isOrbit} onClick={() => playback.seek(ERUPTION)}>
          Eruption
        </button>
        <button type="button" aria-pressed={isVapor && !isOrbit} onClick={() => playback.seek(320)}>
          Water vapor
        </button>
        <button type="button" aria-pressed={minute >= ANTIPODE} onClick={() => playback.seek(ANTIPODE)}>
          Antipode
        </button>
      </div>
      <div className="tonga-station">
        <label className="tonga-station-label">
          Ground station
          <select
            value={station.id}
            onChange={(event) => {
              const next = stations.find(({ id }) => id === event.currentTarget.value)!;
              playback.seek(next.peak, next);
            }}
          >
            {stations.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <PressureChart
          station={station}
          minute={minute}
          onSeek={(next) => playback.inspect(next, station, !!view.station)}
        />
        <button
          type="button"
          className="tonga-inspect"
          onClick={() => inspect(hasPressureReading ? Math.floor(minute) : station.peak)}
        >
          {hasPressureReading
            ? `Inspect ${station.name}’s record`
            : `Inspect the pressure peak · ${timeLabel(station.peak)} UTC`}
        </button>
        <KeepPressure station={station} minute={minute} map={map} onKept={kept} />
      </div>
      {onRecording && (
        <div className="archive-scene-controls">
          <button type="button" onClick={() => onRecording()}>
            Infrared scans
          </button>
          <button type="button" onClick={() => onRecording(station)}>
            {station.name} pressure
          </button>
        </div>
      )}
      <ShareMoment share={pressureShare} />
      {ended && !view.playing && <ExperienceEnding showSave={false} />}
    </div>
  );
}
