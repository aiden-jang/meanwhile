import { mapLayerNames, type MapLayer } from "./layerVisibility";
import type { FeedStatus } from "./feedStatus";
import { catalogueCoverage, layerHealth, layerMetadata } from "./layerMetadata";
import type { useMapLayers } from "./useMapLayers";
import { LayerPreview } from "./LayerPreview";
import "./layer-preview.css";

const groups: { name: string; layers: MapLayer[] }[] = [
  { name: "Weather & sky", layers: ["radar", "wind", "lightning", "aurora"] },
  { name: "Reported events", layers: ["earthquakes", "cyclones", "fires", "floods", "volcanoes"] },
];

export function LayerVisibility({
  layer,
  on,
  disabled,
  onChange,
}: {
  layer: MapLayer;
  on: boolean;
  disabled: boolean;
  onChange: (on: boolean) => void;
}) {
  return (
    <button
      type="button"
      className="layer-visibility"
      aria-label={mapLayerNames[layer]}
      aria-description={
        disabled ? "Unavailable in this archive" : `Toggle ${mapLayerNames[layer].toLowerCase()} visibility`
      }
      aria-pressed={on && !disabled}
      disabled={disabled}
      onClick={() => onChange(!on)}
    >
      <span className="layer-switch" aria-hidden="true">
        <span />
      </span>
    </button>
  );
}

export function LayerCatalogue({
  controls,
  quiet,
  disabled,
  onInspect,
  feeds,
  count,
  archived,
}: {
  feeds: FeedStatus;
  count: number;
  archived: boolean;
  controls: ReturnType<typeof useMapLayers>;
  quiet: (id: MapLayer, view: "catalogue") => string | null;
  disabled: (id: MapLayer) => boolean;
  onInspect: (id: MapLayer) => void;
}) {
  return (
    <div className="layer-list" data-inspecting={controls.inspector !== null || undefined}>
      {groups.map((group) => (
        <section
          className="layer-group"
          aria-label={group.name}
          key={group.name}
          hidden={group.name === "Reported events" && controls.inspector !== null}
        >
          <h2 hidden={controls.inspector !== null}>{group.name}</h2>
          {group.layers.map((id) => {
            const blocked = disabled(id);
            const on = controls.enabled[id] && !blocked;
            const sources = feeds.rows.filter((row) => layerMetadata[id].sources.includes(row.id));
            const health = on && !archived ? layerHealth(id, sources) : null;
            const healthy =
              on && !archived && sources.length > 0 && sources.every((row) => row.state === "ok") && !health;
            const quietText = on && !health ? quiet(id, "catalogue") : null;
            const waiting = on && !archived && !sources.some((row) => row.state === "ok");
            const status = blocked ? "Unavailable in this archive" : (health ?? (waiting ? quietText : null));
            const reading =
              id === "radar" && on && controls.radar?.at != null
                ? new Date(controls.radar.at).toISOString().slice(11, 16) + " UTC scan"
                : id === "earthquakes" && on
                  ? count.toLocaleString() + " filtered reports"
                  : null;
            const detail = status ?? reading;
            const unavailable = blocked || (health && sources.some((row) => row.state === "failed"));
            const hint = quietText && quietText !== detail ? quietText : null;
            const prefix = `layer-${id}`;
            return (
              <div key={id} className="layer-row" hidden={controls.inspector !== null}>
                <div className="layer-summary">
                  <button
                    type="button"
                    id={`inspect-${id}`}
                    className="layer-inspect"
                    aria-labelledby={`${prefix}-name`}
                    aria-describedby={[
                      `${prefix}-coverage`,
                      detail && `${prefix}-detail`,
                      hint && `${prefix}-hint`,
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    onClick={() => onInspect(id)}
                  />
                  <span className="field-layer-icon">
                    <LayerPreview layer={id} />
                    {healthy && <i data-healthy="" aria-hidden="true" />}
                  </span>
                  <span className="layer-name" id={`${prefix}-name`}>
                    {mapLayerNames[id]}
                    <span className="sr-only"> details</span>
                  </span>
                  <span id={`${prefix}-coverage`} className="layer-coverage">
                    {catalogueCoverage(id, archived)}
                  </span>
                  {detail && (
                    <span
                      id={`${prefix}-detail`}
                      className="field-layer-detail"
                      data-kind={unavailable ? "unavailable" : status ? "status" : "reading"}
                    >
                      {detail}
                    </span>
                  )}
                  {hint && (
                    <span id={`${prefix}-hint`} className="sr-only">
                      {hint}
                    </span>
                  )}
                  <svg
                    className="layer-chevron"
                    viewBox="0 0 16 16"
                    width="16"
                    height="16"
                    aria-hidden="true"
                  >
                    <path d="m6 3 5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.5" />
                  </svg>
                </div>
                <LayerVisibility
                  layer={id}
                  on={controls.enabled[id]}
                  disabled={blocked}
                  onChange={(on) => controls.change(id, on)}
                />
              </div>
            );
          })}
        </section>
      ))}
    </div>
  );
}
