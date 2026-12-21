import { FilmEntry } from "./film/FilmEntry";
import { RecordButton } from "./capture/ClipControls";
import type { Clip } from "./capture/useClip";
import { Children, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { StoryMarkerToggle } from "./discovery/StoryMarkers";
import { FullscreenButton } from "./FullscreenButton";
import "./observatory-options.css";

export function ObservatoryOptions({
  openLive,
  children,
  clip,
  ready,
  saving,
  saveStill,
  rotation,
  landing,
  controlsLabel,
}: {
  openLive: () => void;
  children?: ReactNode;
  clip: Clip;
  ready: boolean;
  saving: boolean;
  saveStill: () => void;
  rotation: { enabled: boolean; set: (enabled: boolean) => void };
  landing: boolean;
  controlsLabel: string;
}): JSX.Element {
  const id = `view-options-${useId()}`;
  const panel = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [reduced, setReduced] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  useEffect(() => {
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(preference.matches);
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);
  const hasControls = Children.toArray(children).length > 0;
  const preferences = (
    <section className="view-option-group" aria-label={landing ? "Motion" : "Landing preferences"}>
      <h2>{landing ? "Motion" : "Landing preferences"}</h2>
      <button
        autoFocus={landing}
        type="button"
        aria-pressed={rotation.enabled}
        onClick={() => rotation.set(!rotation.enabled)}
      >
        Auto-rotate globe <span>{rotation.enabled ? "On" : "Off"}</span>
      </button>
      <p>
        {rotation.enabled && reduced
          ? "Enabled for the landing page. Paused by reduced motion."
          : "Landing page only. Drag to pause rotation."}
      </p>
    </section>
  );
  return (
    <>
      <button
        id="observatory-options"
        ref={trigger}
        type="button"
        className="observatory-save"
        {...{ popovertarget: id }}
        aria-controls={id}
        aria-label="View options"
        title="View options"
        onClick={() => {
          const rect = trigger.current?.getBoundingClientRect();
          if (rect && panel.current) {
            panel.current.style.insetBlockStart = `${rect.bottom + 8}px`;
            panel.current.style.maxBlockSize = `calc(100dvh - ${rect.bottom + 20}px)`;
          }
        }}
      >
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
          <path
            d="M3.5 7.5h8m5 0h4m-17 9h3m5 0h9"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <g fill="none" stroke="currentColor" strokeWidth="1.6">
            <circle cx="14" cy="7.5" r="2.5" />
            <circle cx="9" cy="16.5" r="2.5" />
          </g>
        </svg>
      </button>
      <div
        ref={panel}
        id={id}
        {...{ popover: "auto" }}
        data-view-popover=""
        className="observatory-options"
        role="region"
        aria-label="View options"
        onKeyDown={(event) => {
          if (event.key !== "Escape") return;
          event.preventDefault();
          event.stopPropagation();
          panel.current?.hidePopover();
          trigger.current?.focus({ preventScroll: true });
        }}
        onBlurCapture={(event) => {
          const next = event.relatedTarget;
          if (next instanceof Node && !event.currentTarget.contains(next) && next !== trigger.current)
            panel.current?.hidePopover();
        }}
      >
        {landing && (
          <>
            <section className="view-option-group">
              <button
                type="button"
                onClick={() => {
                  panel.current?.hidePopover();
                  openLive();
                }}
              >
                Open Meanwhile Live
              </button>
            </section>
            {preferences}
          </>
        )}
        {hasControls && (
          <section className="view-option-group" aria-label={controlsLabel}>
            <h2>{controlsLabel}</h2>
            <div
              className="explorer-view-options"
              onClick={(event) => {
                if ((event.target as Element).closest("button")) panel.current?.hidePopover();
              }}
            >
              {children}
            </div>
            <StoryMarkerToggle />
          </section>
        )}
        <section className="view-option-group" aria-label="Capture">
          <h2>Capture</h2>
          <button
            type="button"
            id="capture-still"
            onClick={() => {
              panel.current?.hidePopover();
              saveStill();
            }}
            disabled={saving || !ready}
            aria-describedby={!ready ? `${id}-capture-note` : undefined}
          >
            {saving ? "Saving image" : "Save image"}
          </button>
          <RecordButton
            clip={clip}
            ready={ready}
            unavailableNote={`${id}-capture-note`}
            close={() => panel.current?.hidePopover()}
          />
          {!ready && <p id={`${id}-capture-note`}>Image and video capture are unavailable for this view.</p>}
          <FullscreenButton />
        </section>
        <section className="view-option-group" aria-label="Cinema">
          <h2>Cinema</h2>
          <FilmEntry place="options" />
          <FilmEntry place="elsewhere" film="two" label="Elsewhere" />
          <FilmEntry place="ambient" film="ambient" label="Ambient Earth" />
          <FilmEntry place="postcard" film="share" label="Make a postcard" />
        </section>
        {!landing && preferences}
      </div>
    </>
  );
}
