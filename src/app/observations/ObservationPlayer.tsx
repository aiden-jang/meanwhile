import { CoastScanReading } from "./CoastScanReading";
import { fieldView, usePreparedFrames } from "./usePreparedFrames";
import { useBuoySelection } from "./useBuoySelection";
import { ObservationPicker } from "./ObservationPicker";
import { BuoyLink } from "../oahu/BuoyLink";
import { ScanMeasurements } from "./ScanMeasurements";
import { nearbyFlashes } from "./lightningNearby";
import { useStoryCompletion } from "../journeys/useStoryCompletion";
import { ObservationSourceNotes } from "./ObservationSourceNotes";
import { ObservationTransport } from "./ObservationTransport";
import { CoastFinding } from "../journeys/CoastFinding";
import { goldenGate } from "../journeys/coastRoute";
import { useStoryNavigation } from "../journeys/StoryNavigation";
import { WaterSourceRecord } from "../journeys/WaterSourceRecord";
import { MeasurementSound } from "../MeasurementSound";
import { PlaceComparison } from "./PlaceComparison";
import { ObservationInspection, useObservationInspection } from "./ObservationInspection";
import { FrameComparison } from "./FrameComparison";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { HOUR, nearest } from "../../sources/observations/common";
import { observations, type ObservationId } from "./catalogue";
import type { ObservationFrame, ObservationSource, ObservationView } from "./types";
import { RiverReading, useRiverGauge } from "./RiverReading";
import { ObservationChart } from "./ObservationChart";
import { DeepTimePin } from "./DeepTimePin";
import { useObservationData } from "./useObservationData";
import { observationReadiness } from "./observationReadiness";
import { useReportStorySource } from "./StorySourceStatus";
import { RainbeltControls } from "./RainbeltControls";
import { rainArchiveId } from "./rainCoastRecord";
import { DrifterTrack, useDrifterTrack } from "./DrifterTrack";
import { useStorySession } from "./StorySession";
import { restoreStoryChoice } from "./storyMoment";

const regionalArrival = () => {};
const EMPTY: readonly ObservationFrame[] = [];
const clock = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", dateStyle: "medium", timeStyle: "short" });

export function ObservationPlayer({
  id,
  source,
  layerScan,
  lightningPlace,
  map,
  update,
  picker,
  cityArchive = false,
  showingForecast = false,
  onArrival,
}: {
  id: ObservationId;
  source: ObservationSource;
  layerScan?: ObservationFrame | undefined;
  lightningPlace?: { lon: number; lat: number } | undefined;
  map: boolean;
  update: (view: ObservationView | null, release?: boolean) => void;
  picker?: { value: string; select: (value: string) => void };
  cityArchive?: boolean;
  showingForecast?: boolean;
  onArrival?: (() => void) | undefined;
}): JSX.Element {
  const { initial, remember } = useStorySession();
  const coast = useStoryNavigation()?.route?.id === "reading-the-coast";
  const wave = coast && id === "tsunami";
  const tide = coast && id === "tide";
  const restoredChoice = restoreStoryChoice(id, initial?.choice);
  const [localOption, setOption] = useState(
    restoredChoice !== undefined &&
      (source.options?.some((p) => p.id === restoredChoice) ||
        /^pin:-?\d+(?:\.\d+)?,-?\d+(?:\.\d+)?$/.test(restoredChoice))
      ? restoredChoice
      : tide
        ? goldenGate.id
        : (source.options?.[0]?.id ?? ""),
  );
  const option = picker?.value ?? localOption;
  const [selectedAt, setSelectedAt] = useState<number | null>(initial?.at ?? null);
  const [playing, setPlaying] = useState(false);
  const pause = () => setPlaying(false);
  const restoreAt =
    id === "rain" || id === "river"
      ? (selectedAt ?? undefined)
      : id === "tide" && option === initial?.choice
        ? (selectedAt ?? undefined)
        : undefined;
  const { data, state, reason, retry } = useObservationData(source, option, restoreAt, !!layerScan);
  useReportStorySource(id, state, retry);
  const frames = useMemo(() => {
    const fresh = data?.frames ?? EMPTY;
    return layerScan && !fresh.some((frame) => frame.at === layerScan.at)
      ? [...fresh, layerScan].sort((a, b) => a.at - b.at)
      : fresh;
  }, [data?.frames, layerScan]);
  const nearbyCounts = useMemo(
    () => (lightningPlace ? frames.map((f) => nearbyFlashes(lightningPlace, f).count) : undefined),
    [lightningPlace, frames],
  );
  const seek = useCallback(
    (at: number) => {
      setPlaying(false);
      setSelectedAt(nearest(frames, at, (value) => value.at)?.at ?? null);
    },
    [frames],
  );
  const drifter = useDrifterTrack(id === "drifter" ? frames : EMPTY, seek);
  const frame =
    selectedAt === null ? frames[data?.initial ?? 0] : nearest(frames, selectedAt, ({ at }) => at);
  const index = frame ? frames.indexOf(frame) : 0;
  const buoyMarks = useBuoySelection(frames, wave, setPlaying, setOption);
  const { element, status, retry: retryImage } = usePreparedFrames(id, option, frames, frame);
  const time = frame ? (frame.timeLabel ?? `${clock.format(frame.at)} UTC`) : "";
  const metadata = observations[id];
  const latest = frames.at(-1);
  const holding = state !== "ready" && latest !== undefined;
  const canHold = id === "deep" || id === "swell" || coast;
  const inspection = useObservationInspection(frame);
  const inspect = inspection.pick;
  const river = useRiverGauge(frame, initial?.chapter);
  const { gauge, shown, pickMarks } = river;
  const presented = useRef<{ frame: ObservationFrame; image: HTMLImageElement | null; option: string }>();
  const readiness = observationReadiness({
    hasFrame: !!frame,
    loadingData: state === "loading",
    raster: !!frame?.raster || !!frame?.photograph,
    image: status,
  });
  const preparing = readiness === "preparing";
  const prior = presented.current?.option === option ? presented.current : undefined;
  const coastArchive = id === "rain" && option === rainArchiveId;
  const datedReading = id === "deep" || id === "epic" || coastArchive;
  const held = status === "failed" && (datedReading || id === "rain") ? prior : undefined;
  const previous = coastArchive ? prior : presented.current;
  const heldFrame = (preparing ? previous : held)?.frame;
  const displayed = datedReading ? heldFrame : undefined;
  const coastScan = coastArchive && (displayed ?? (readiness === "ready" ? frame : undefined));
  const heldTime = heldFrame ? (heldFrame.timeLabel ?? `${clock.format(heldFrame.at)} UTC`) : null;
  useStoryCompletion(
    selectedAt !== null &&
      frames.length > 1 &&
      index === frames.length - 1 &&
      !playing &&
      state === "ready" &&
      readiness === "ready",
  );

  useLayoutEffect(() => {
    if (preparing) {
      if (frame && ((id === "rain" && !datedReading) || wave)) remember?.({ at: frame.at, choice: option });
      return;
    }
    if (canHold && (!data || !frame) && state === "loading") return;
    update(
      data && frame
        ? {
            kind: "observation",
            target:
              frame.driftLeg?.target ??
              (map ? data.mapTarget : undefined) ??
              (drifter || wave || (id === "epic" && option === "transit")
                ? data.target
                : (frame.camera ?? data.target)),
            frame: held?.frame ?? shown ?? frame,
            image: held?.image ?? element,
            ...fieldView(id, option, frames, seek),
            ...(id === "air" ? { onPick: inspect, pickOnGlobe: true } : {}),
            ...(id === "river" || id === "smoke" ? { pickMarks, cameraKey: option } : {}),
            ...(drifter ? { ...drifter, cameraKey: option + ":" + frame.driftLeg?.start } : {}),
            ...(id === "tide" || frame.swellStation ? { cameraKey: option } : {}),
            ...(frame.swellStation ? { seekSwell: seek, showPlateBoundaries: false } : {}),
            ...(buoyMarks ? { pickMarks: buoyMarks } : {}),
            ...(!wave && !drifter && id !== "epic" && !map && playing && frame.camera
              ? { follow: frame.camera }
              : {}),
            ...(data.lens ? { lens: data.lens, arrive: onArrival ?? regionalArrival } : {}),
          }
        : null,
      (id === "rain" || tide) && !frame && (state === "empty" || state === "failed"),
    );
    if (readiness === "ready" && frame) presented.current = { frame, image: element, option };
    else if (!held) presented.current = undefined;
    if (frame)
      remember?.({
        choice: option,
        ...(id === "rain" || id === "deep" || id === "epic" ? { at: held?.frame.at ?? frame.at } : {}),
        chapter: gauge ? `gauge:${gauge.id}` : "",
      });
  }, [
    data,
    frame,
    element,
    frames,
    map,
    update,
    canHold,
    datedReading,
    state,
    remember,
    option,
    id,
    inspect,
    playing,
    preparing,
    readiness,
    gauge,
    shown,
    pickMarks,
    drifter,
    held,
    onArrival,
    wave,
    tide,
    buoyMarks,
    seek,
  ]);

  useEffect(() => {
    if (!playing || status === "loading") return;
    let timer = 0;
    function step() {
      window.clearTimeout(timer);
      if (document.hidden) return;
      timer = window.setTimeout(
        () => {
          const next = frames[index + 1];
          if (next) setSelectedAt(next.at);
          else setPlaying(false);
        },
        Math.max(id === "tide" ? 60 : 120, Math.min(800, 18_000 / frames.length)),
      );
    }
    step();
    document.addEventListener("visibilitychange", step);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", step);
    };
  }, [frames, id, index, playing, status]);

  const selectRecord = (value: string) => {
    if ((!canHold || tide) && !cityArchive) setSelectedAt(null);
    setPlaying(false);
    (picker?.select ?? setOption)(value);
  };
  return (
    <>
      {id === "rain" && (
        <WaterSourceRecord
          id="rain"
          at={readiness === "ready" ? frame?.at : heldFrame?.at}
          requestedAt={frame?.at}
          forecastVisible={showingForecast}
        />
      )}
      {frame &&
        selectedAt !== null &&
        frame.at !== selectedAt &&
        (id === "wind" || selectedAt === initial?.at) && (
          <p className="observation-note" role="status">
            {id === "wind"
              ? "This forecast run has no step at the selected time. Showing its nearest available step."
              : "The linked time is outside the available observations. Showing the nearest available moment."}
          </p>
        )}
      {source.options && (
        <ObservationPicker
          options={source.options}
          label={metadata.picker}
          option={option}
          folded={cityArchive}
          select={selectRecord}
        />
      )}
      {id === "tide" && !coast && option === "1612340" && (
        <BuoyLink at={frame?.at ?? Date.now()} map={map} archive />
      )}
      {coastScan && <CoastScanReading frame={coastScan} map={map} />}
      {id === "rain" && <RainbeltControls archive={option === rainArchiveId} pause={pause} />}
      {drifter && data?.mapTarget && (
        <DrifterTrack
          overview={data.mapTarget}
          fix={frame?.camera}
          leg={frame?.driftLeg}
          nextLeg={frame?.driftLeg && frames[frame.driftLeg.start + frame.driftLeg.points.length]?.driftLeg}
          seek={seek}
          pause={pause}
        />
      )}
      {frame && data && (
        <>
          <ObservationTransport
            {...{ frames, index, playing, seek }}
            frame={displayed ?? frame}
            time={datedReading && heldTime ? heldTime : time}
            selectedTime={time}
            label={id === "lightning" && frame === latest ? "Latest available scan" : metadata.time}
            sliderLabel={metadata.time}
            nearbyCounts={nearbyCounts}
            imagery={id === "smoke"}
            toggle={() => {
              if (!playing && index === frames.length - 1) setSelectedAt(frames[0]!.at);
              setPlaying(!playing);
            }}
          />
          {wave && frame.modeledArrival && (
            <p className="coast-wave-note">
              {frame.at >= frame.modeledArrival.at
                ? "Modeled front reached this buoy"
                : "Modeled front reaches this buoy"}
              {" · "}
              {(frame.modeledArrival.at - frames[0]!.at) / HOUR} h
            </p>
          )}
          {!cityArchive && !coastArchive && (
            <ScanMeasurements frame={displayed ?? frame} localLightning={!!lightningPlace} wave={wave} />
          )}
          {data.series &&
            (frame.gauges ? (
              <RiverReading
                at={frame.at}
                gauges={frame.gauges}
                series={data.series}
                selection={river}
                current={state === "ready"}
                pause={pause}
                seek={seek}
              />
            ) : (
              <ObservationChart
                series={data.series}
                at={frame.at}
                units={data.units}
                tide={frame.tide}
                onSeek={drifter || wave || id === "tide" ? seek : undefined}
              />
            ))}
          {id === "air" && (
            <ObservationInspection frame={frame} inspection={inspection} source={metadata.source} />
          )}
          {(id === "air" || id === "tide") && (
            <PlaceComparison source={source} option={option} data={data} frame={frame} tide={id === "tide"} />
          )}
          <FrameComparison
            label={lightningPlace ? "Compare scans" : undefined}
            frames={frames}
            index={index}
            select={(next) => seek(frames[next]!.at)}
          />
          {id === "tide" && state === "ready" && frame.tide && (
            <MeasurementSound
              key={option}
              value={frame.tide.observed}
              min={frame.tide.min}
              max={frame.tide.max}
              label="water level"
              explanation="Higher pitch means higher measured water within this harbor’s displayed range."
            />
          )}
          {data.chapters?.length ? (
            <div className="observatory-actions observation-chapters">
              {data.chapters.map(({ index: jump, label }) => (
                <button
                  type="button"
                  key={label}
                  aria-current={index === jump ? "step" : undefined}
                  onClick={() => {
                    setPlaying(false);
                    setSelectedAt(frames[jump]!.at);
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          ) : null}
        </>
      )}
      {id === "deep" && <DeepTimePin select={selectRecord} />}
      <ObservationSourceNotes
        id={id}
        state={state}
        reason={reason}
        retry={retry}
        latest={holding ? latest : undefined}
        imageStatus={status}
        retryImage={retryImage}
        heldTime={heldTime}
        requestedTime={datedReading && frame ? time : undefined}
        heldFailure={!!held}
        heldPhoto={!!frame?.photograph && !!element}
        note={data?.note}
      />
      {tide && (
        <CoastFinding
          harbor={source.options?.find(({ id }) => id === option)?.label ?? goldenGate.label}
          frame={frame}
        />
      )}
    </>
  );
}
