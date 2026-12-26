import { PlaybackIcon } from "./PlaybackIcon";
import { StoryOnward } from "./continuity/StoryOnward";
import { AuroraTransect, forecastStamp } from "./field/AuroraTransect";
import { useLayoutEffect, useRef } from "react";
import type { useAuroraOverflight } from "./useAuroraOverflight";
import { SkyCityPicker, type SkyCityPreference } from "./tonight/SkyCityPicker";
import { meteorDate, nextMeteor } from "./tonight/meteorCalendar";

export function AuroraOverflightControls({
  aurora,
  ready,
  solar,
  guided,
  onSunWatch,
  onCloseSun,
  onTonight,
  city,
}: {
  aurora: ReturnType<typeof useAuroraOverflight>;
  ready: boolean;
  solar: boolean;
  guided: boolean;
  onSunWatch: () => void;
  onCloseSun: () => void;
  onTonight: () => void;
  city: SkyCityPreference;
}): JSX.Element {
  const primary = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    if (!aurora.run || aurora.run.held || solar || guided) return;
    const frame = requestAnimationFrame(() => primary.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [aurora.run, solar, guided]);
  if (aurora.run?.probe !== undefined && !solar)
    return (
      <div className="aurora-overflight">
        <AuroraTransect run={aurora.run} select={aurora.inspectLatitude} />
        <p className="observatory-summary">NOAA OVATION · {forecastStamp(aurora.run.forecast)}</p>
      </div>
    );
  const other = aurora.routes.find((route) => route.hemisphere !== aurora.run?.route.hemisphere);
  const flight = aurora.run && !solar && !guided ? aurora.run : null;
  const source = (
    <a
      href="https://www.spaceweather.gov/products/aurora-30-minute-forecast"
      target="_blank"
      rel="noreferrer"
    >
      NOAA OVATION forecast
    </a>
  );
  const next = nextMeteor(Date.now());
  return (
    <div className="aurora-overflight" data-flight={flight ? "" : undefined}>
      <div
        className={flight ? "aurora-flight-actions" : "observatory-actions"}
        role="group"
        aria-label="After Dark views"
      >
        {(!solar || !aurora.run) && (
          <button
            ref={primary}
            id="open-aurora-overflight"
            type="button"
            className={solar ? undefined : "observatory-primary"}
            disabled={!ready || (!aurora.run && aurora.unavailable !== null)}
            onClick={() => {
              if (aurora.run) aurora.replay();
              else aurora.start();
              if (solar) onCloseSun();
            }}
          >
            {flight && <PlaybackIcon playing={false} ended />}
            {aurora.run ? "Replay flight" : "Follow the aurora"}
          </button>
        )}
        {flight ? (
          <>
            <p className="aurora-source">
              {flight.route.hemisphere === 1 ? "Northern oval" : "Southern oval"}
              {source}
            </p>
            <div className="aurora-destinations">
              <StoryOnward
                id="open-tonight-sky"
                label="Tonight’s Sky"
                onClick={onTonight}
                disabled={!ready}
              />
              <StoryOnward id="visit-sun-watch" label="Visit Sun Watch" onClick={onSunWatch} />
            </div>
          </>
        ) : (
          !guided && (
            <button type="button" id="open-tonight-sky" onClick={onTonight} disabled={!ready}>
              Tonight’s Sky
            </button>
          )
        )}
        {aurora.run && !solar && other && (
          <button
            type="button"
            onClick={() => {
              aurora.start(other.hemisphere);
              primary.current?.focus({ preventScroll: true });
            }}
          >
            {other.hemisphere === 1 ? "Northern oval" : "Southern oval"}
          </button>
        )}
      </div>
      {!solar && !aurora.run && (
        <div className="after-dark-city">
          <SkyCityPicker city={city.name} select={city.select} />
          {next && (
            <p className="observation-note">
              Next meteor viewing night · {next.name} · {meteorDate.format(Date.parse(next.day))}
            </p>
          )}
        </div>
      )}
      {aurora.run && !solar ? (
        <>
          {!flight && (
            <p className="observatory-summary">
              {source} · {aurora.run.route.hemisphere === 1 ? "Northern oval" : "Southern oval"}
            </p>
          )}
          {aurora.forecastAt && aurora.forecastAt !== aurora.run.forecast.forecastAt && (
            <button
              className="aurora-latest"
              type="button"
              onClick={() => aurora.start(aurora.run?.route.hemisphere)}
            >
              Open latest forecast
            </button>
          )}
        </>
      ) : aurora.unavailable && !solar ? (
        <p className="observatory-summary" role="status">
          {aurora.unavailable}
        </p>
      ) : null}
    </div>
  );
}
