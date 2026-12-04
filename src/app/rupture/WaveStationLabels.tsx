import type { WavePin } from "./RecordedWaves";
import "./station-ink.css";

export function WaveStationLabels({
  pins,
  interactive,
  field = false,
  seconds = 0,
}: {
  pins: WavePin[] | null;
  interactive: boolean;
  field?: boolean;
  seconds?: number;
}) {
  return (
    <div
      className="recorded-anchors"
      data-station-field={field || undefined}
      aria-label={pins ? "Seismic stations" : undefined}
    >
      {pins ? (
        pins
          .filter((pin) => !field || pin.slot)
          .map(({ id, lon, lat, name, reached, slot, action, activate, active, onset, time, side }) => (
            <button
              key={id}
              type="button"
              aria-label={action}
              disabled={!interactive && !slot}
              title={slot && time ? `${name} · estimated onset ${time}` : name}
              data-observation-anchor=""
              data-compact-anchor=""
              data-wave-station={id}
              data-station-slot={slot}
              data-second={slot === "second" || undefined}
              data-projection-anchor={active || (interactive && slot === "first") || undefined}
              data-priority-anchor={active || undefined}
              data-active={active || undefined}
              data-tag-side={side}
              data-reached={reached || undefined}
              data-inscribing={
                (field && onset && seconds >= onset.start && seconds < onset.start + 120) || undefined
              }
              data-lon={lon}
              data-lat={lat}
              onClick={(event) => activate(event.currentTarget)}
            >
              <i aria-hidden="true" />
              {field ? (
                <span className="station-field-caption" aria-hidden="true">
                  <b>{name.split(",")[0]}</b>
                  <small>
                    {id} · {reached ? time : "Awaiting onset"}
                  </small>
                </span>
              ) : slot && onset ? (
                <span className="arrival-tag" aria-hidden="true">
                  <b>{name.split(",")[0]}</b>
                  <svg viewBox="0 0 570 100" preserveAspectRatio="none">
                    <path d={onset.path} />
                  </svg>
                  <small>{time}</small>
                </span>
              ) : (
                <span aria-hidden="true">{slot ? name.split(",")[0] : id}</span>
              )}
            </button>
          ))
      ) : (
        <span aria-hidden="true" data-observation-anchor="" data-lon={142.373} data-lat={38.297}>
          Epicenter
        </span>
      )}
    </div>
  );
}
