import { useEffect, useId, useRef, type ReactNode } from "react";
import { layerTime } from "./layerTime";
import { RadarCanvasCredit } from "./CanvasFooter";
import type { useMapLayers } from "./useMapLayers";
import type { WeatherLayerId } from "./weatherLayers";
import { mapLayerNames, type MapLayer } from "./layerVisibility";
import "./layer-readout.css";

export function LayerReadout({
  controls,
  withLegend = false,
  legend,
}: {
  controls: ReturnType<typeof useMapLayers>;
  withLegend?: boolean;
  legend?: ReactNode;
}): JSX.Element | null {
  const id = `layer-times-${useId()}`;
  const panel = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const resize = () => {
      if (panel.current?.matches(":popover-open") && trigger.current) {
        positionReadout(trigger.current, panel.current);
      }
    };
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);
  if (controls.suspended || (!controls.active && !legend)) return null;
  const radar = controls.followingStorm && !controls.radar?.image ? null : controls.radar;
  const weather = (["wind", "lightning"] as WeatherLayerId[]).filter(
    (id) => controls.active && controls.visible[id] && controls.weather[id]?.frame,
  );
  const hasTimes = weather.length > 0 || Boolean(radar);
  if (!hasTimes && !legend) return null;
  const close = () => {
    panel.current?.hidePopover();
    trigger.current?.focus({ preventScroll: true });
  };
  return (
    <div className="layer-readout">
      <RadarCanvasCredit radar={radar} />
      <button
        ref={trigger}
        className="layer-times-toggle"
        aria-label={withLegend ? "Sources & legend" : "Sources & times"}
        type="button"
        {...{ popovertarget: id }}
        onClick={() => {
          if (trigger.current && panel.current) positionReadout(trigger.current, panel.current);
        }}
      >
        {withLegend && (
          <svg
            viewBox="0 0 20 20"
            width="18"
            height="18"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M8 5h9M8 10h9M8 15h9" />
            <path d="M3 5h.4M3 10h.4M3 15h.4" strokeWidth="2.5" />
          </svg>
        )}
        {withLegend ? (
          <span>
            Sources<span className="layer-times-suffix"> &amp; legend</span>
          </span>
        ) : (
          <span>
            Sources<span className="layer-times-suffix"> &amp; times</span>
          </span>
        )}
        <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
          <path d="m3 4 3 3 3-3" fill="none" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </button>
      <div
        ref={panel}
        id={id}
        className={withLegend ? "layer-times-popover globe-info-popover" : "layer-times-popover"}
        {...{ popover: "auto" }}
        role={withLegend ? "region" : "group"}
        aria-label={withLegend ? "Sources & legend" : "Weather layer times"}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            event.stopPropagation();
            close();
          }
        }}
      >
        <div className="layer-times-heading">
          {withLegend && <h2>Sources & legend</h2>}
          <button
            type="button"
            autoFocus={withLegend}
            aria-label={withLegend ? "Close sources and legend" : "Close layer times"}
            onClick={close}
          >
            Close
          </button>
        </div>
        {withLegend && (
          <div className="layer-times-enabled">
            <h3>Enabled layers</h3>
            <p>
              {(Object.keys(mapLayerNames) as MapLayer[])
                .filter((id) => controls.visible[id])
                .map((id) => mapLayerNames[id])
                .join(" · ") || "All layers are off."}
            </p>
          </div>
        )}
        {withLegend && hasTimes && <h3>Displayed times</h3>}
        {radar && (
          <span>
            RainViewer radar ·{" "}
            {radar.at === undefined ? (
              "No scan image displayed"
            ) : (
              <time dateTime={new Date(radar.at).toISOString()}>{layerTime(radar.at)}</time>
            )}
          </span>
        )}
        {weather.map((id) => {
          const view = controls.weather[id]!;
          const time = new Date(view.frame!.at).toISOString();
          return (
            <span key={id}>
              {id === "wind" ? "GFS wind forecast" : "GOES-East lightning"} ·{" "}
              <time dateTime={time}>{layerTime(view.frame!.at)}</time>
              {view.lastAvailable ? " · last available" : ""}
            </span>
          );
        })}
        <span>
          Earth imagery · NASA{" "}
          <a
            href="https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography/"
            target="_blank"
            rel="noreferrer"
            aria-describedby="external-link-hint"
          >
            Blue Marble (2004)
          </a>
          {" · "}
          <a
            href="https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/"
            target="_blank"
            rel="noreferrer"
            aria-describedby="external-link-hint"
          >
            Black Marble (2016)
          </a>
        </span>
        {legend && (
          <section className="globe-info-legend" aria-label="Legend">
            <h3>Legend</h3>
            {legend}
          </section>
        )}
      </div>
    </div>
  );
}

function positionReadout(trigger: HTMLButtonElement, panel: HTMLDivElement) {
  const { top, bottom, left } = trigger.getBoundingClientRect();
  panel.toggleAttribute("data-open-below", window.innerHeight - bottom > top);
  panel.style.setProperty("--layer-times-top", `${bottom + 8}px`);
  panel.style.setProperty("--layer-times-bottom", `${Math.max(12, window.innerHeight - top + 8)}px`);
  panel.style.setProperty("--layer-times-left", `${left}px`);
}
