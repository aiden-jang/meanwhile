import type { CSSProperties } from "react";
import { playbackRange } from "../observations/playbackRange";
import type { useSkyScrub } from "./useSkyScrub";
import { NightPlayback } from "./NightPlayback";
import { TimelineTrack } from "../observations/TimelineTrack";
import type { localNight } from "../../geo/tonight";
import type { skyTimeFormats } from "./SkyEarthReading";

const minute = 60_000;

export function SkyTimeline({
  range,
  at,
  night,
  format,
  kept,
  onSeek,
  compact,
  city,
}: {
  range: ReturnType<typeof useSkyScrub>["range"];
  at: number;
  night: ReturnType<typeof localNight>;
  format: ReturnType<typeof skyTimeFormats>;
  kept?: readonly number[] | undefined;
  onSeek: (at: number, trace?: boolean) => void;
  city?: string | undefined;
  compact?: boolean;
}) {
  const max = Math.floor((night.end - night.start) / minute);
  const position = (at - night.start) / minute;
  const zone = city && format.local.formatToParts(at).find(({ type }) => type === "timeZoneName")?.value;
  return (
    <div className={compact ? "entry-scrub tonight-time" : "tonight-time"}>
      <div className="tonight-clock">
        <label htmlFor={range.id}>
          {city ? (zone ? city + " · " + zone : city) : compact ? "Scrub the night" : "City local time"}
        </label>
        <time dateTime={new Date(at).toISOString()}>
          {city ? format.clock.format(at) : format.local.format(at)}
        </time>
      </div>
      {city && <NightPlayback key={city} start={night.start} at={at} end={night.end} seek={onSeek} />}
      <TimelineTrack max={max} current={position} kept={kept}>
        <input
          {...range}
          type="range"
          className="scrub-slider tonight-scrub"
          {...(city
            ? {
                min: 0,
                max,
                value: position,
                style: { "--sky-progress": `${(position * 100) / Math.max(1, max)}%` } as CSSProperties,
              }
            : playbackRange(Math.round(position), max))}
          aria-label="City local time"
          aria-valuetext={format.local.format(at)}
          onChange={(event) => onSeek(night.start + event.currentTarget.valueAsNumber * minute)}
        />
      </TimelineTrack>
      <div className="tonight-clock tonight-edges">
        <span>
          {night.sunset ? "Sunset" : "Evening"} · {format.clock.format(night.start)}
        </span>
        <span>
          {night.sunrise ? "Sunrise" : "Morning"} · {format.clock.format(night.end)}
        </span>
      </div>
    </div>
  );
}
