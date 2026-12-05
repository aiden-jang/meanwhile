import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { mountWorldReadingCues } from "../../globe/worldReadingCues";
import { refreshAnnotations } from "../../globe/annotationInput";
import { useStoryNavigation } from "../journeys/StoryNavigation";
import { sanFrancisco } from "./SanFranciscoCoast";
import { readingCues } from "./readingCues";
import "./world-reading-cues.css";

export function WorldReadingCues() {
  const nav = useStoryNavigation();
  const group = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState<HTMLElement | null>(null);
  useLayoutEffect(() => setStage(document.getElementById("globe-view")), []);
  const enabled = !!stage && !!nav && !nav.previewOpen && !nav.unavailable("smoke");
  useLayoutEffect(() => {
    if (!enabled || !stage || !group.current) return;
    let attached: HTMLCanvasElement | null = null;
    let detach: (() => void) | undefined;
    const connect = () => {
      const canvas = stage.querySelector<HTMLCanvasElement>("canvas[data-engine]");
      if (canvas === attached || !group.current) return;
      detach?.();
      attached = canvas;
      detach = canvas ? mountWorldReadingCues(group.current, canvas) : undefined;
      if (canvas) refreshAnnotations();
    };
    connect();
    const observer = new MutationObserver(connect);
    observer.observe(stage, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["data-engine"],
    });
    return () => {
      observer.disconnect();
      detach?.();
    };
  }, [enabled, stage]);
  if (!enabled) return null;
  return createPortal(
    <div ref={group} className="world-reading-cues" aria-label="Readings on Earth" role="group">
      <div
        className="world-reading-cue"
        data-reading-cue="sf-coast"
        data-lon={sanFrancisco.lon}
        data-lat={sanFrancisco.lat}
        data-cue-hidden=""
      >
        <svg width="1" height="1" overflow="visible" aria-hidden="true">
          <path />
          <circle r="3.5" />
        </svg>
        <button
          id="world-san-francisco"
          aria-label="San Francisco coastal readings"
          type="button"
          onClick={(event) => {
            refreshAnnotations({ camera: "freeze" });
            nav.continueAt(
              { point: sanFrancisco, from: nav.previewMap ? "Map" : "Globe", zoom: 2.4 },
              event.currentTarget,
            );
          }}
        >
          <strong>San Francisco</strong>
          <small>Coastal readings ↗</small>
        </button>
      </div>
      {readingCues.map(({ title, note, trigger, moment, lon, lat }) => {
        const warm = () =>
          void (
            moment.id === "tide" ? import("../oahu/OahuRecord") : import("../observations/ObservationDeck")
          ).catch(() => {});
        return (
          <div
            className="world-reading-cue"
            data-reading-cue={moment.id}
            data-lon={lon}
            data-lat={lat}
            key={trigger}
            data-cue-hidden=""
          >
            <svg width="1" height="1" overflow="visible" aria-hidden="true">
              <path />
              <circle r="3.5" />
            </svg>
            <button
              type="button"
              id={trigger}
              onFocus={warm}
              onPointerEnter={warm}
              onClick={(event) => {
                event.currentTarget.focus({ preventScroll: true });
                refreshAnnotations({ camera: "freeze" });
                nav.resume(
                  {
                    id: moment.id,
                    seen: Date.now(),
                    position: { moment: { ...moment, map: nav.previewMap } },
                  },
                  trigger,
                  false,
                  { map: nav.previewMap },
                );
              }}
            >
              <strong>{title}</strong>
              <small>
                {note}
                <span aria-hidden="true"> ↗</span>
              </small>
            </button>
          </div>
        );
      })}
    </div>,
    stage,
  );
}
