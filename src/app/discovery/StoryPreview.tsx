import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useStoryNavigation } from "../journeys/StoryNavigation";
import { createPortal } from "react-dom";
import { storyPlace, storyPlaceId, type StoryPlace } from "./places";
import { RegionalStories } from "./RegionalStories";
import type { EarthScene } from "../useObservatory";
import "./preview-connector.css";
import { refreshAnnotations } from "../../globe/annotationInput";
import "./discovery.css";

const Preview = createContext<{
  active: StoryPlace | null;
  toggle: (place: StoryPlace, trigger: HTMLElement) => void;
} | null>(null);
export function StoryPreviewButton({
  id,
  title,
  triggerId,
  locateLabel = false,
}: {
  id: string;
  title: string;
  triggerId: string;
  locateLabel?: boolean;
}) {
  const preview = useContext(Preview);
  const navigation = useStoryNavigation();
  const place = storyPlace(id);
  if (!place || !preview) return null;
  const active = preview.active?.lon === place.lon && preview.active?.lat === place.lat;
  const projection = navigation?.previewMap ? "map" : "globe";
  const label = active ? `On ${projection}` : locateLabel ? `Locate on ${projection}` : "Preview";
  return (
    <button
      type="button"
      id={`preview-${triggerId}`}
      data-story-preview={id}
      className="story-preview-action"
      aria-label={locateLabel ? `${label}: ${title}` : `Preview ${title}`}
      aria-pressed={active}
      title={active ? "Remove the location preview" : `Preview ${title}`}
      disabled={!!navigation?.unavailable(id)}
      onClick={(event) => preview.toggle(place, event.currentTarget)}
    >
      <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" aria-hidden="true">
        <path d="M12.5 6.5C12.5 10 8 13.5 8 13.5S3.5 10 3.5 6.5a4.5 4.5 0 1 1 9 0Z" />
        <circle cx="8" cy="6.5" r="1.4" />
      </svg>
      <span>{label}</span>
    </button>
  );
}

export function StoryPreview({
  children,
  scope,
  region,
}: {
  children: ReactNode;
  scope: string;
  region?: EarthScene | null | undefined;
}) {
  const navigation = useStoryNavigation();
  const latest = useRef(navigation);
  latest.current = navigation;
  const [pinned, setPinned] = useState(false);
  const trigger = useRef<HTMLElement | null>(null);
  const restoredTrigger = useRef("");
  const restoredStory = useRef("");
  const openAction = useRef<HTMLButtonElement>(null);
  const handoffFocus = useRef(false);
  const restoringFocus = useRef(false);
  useEffect(() => () => latest.current?.preview(), []);
  const touch = useRef<{ x: number; y: number; timer: ReturnType<typeof setTimeout>; held: boolean } | null>(
    null,
  );
  const cancelTouch = () => {
    if (touch.current) clearTimeout(touch.current.timer);
  };
  useEffect(() => cancelTouch, []);
  const [place, setPlace] = useState<StoryPlace | null>(null);
  const browsing = navigation?.browsingStories;
  useLayoutEffect(() => {
    const restored = browsing ? latest.current?.claimPin(scope) : null;
    if (restored) {
      const rail = document.getElementById("chrome-rail");
      if (rail) scroll.current = { rail, top: restored.listScroll };
      restoredStory.current = restored.story;
      restoredTrigger.current = restored.trigger;
      trigger.current = document.getElementById(restored.trigger);
      handoffFocus.current = true;
      setPlace(restored.place);
      setPinned(true);
      return;
    }
    restoredStory.current = "";
    setPinned(false);
    setPlace(null);
    latest.current?.preview(undefined, !!browsing);
  }, [scope, browsing]);
  useLayoutEffect(() => refreshAnnotations(), [place]);
  const scroll = useRef<{ rail: HTMLElement; top: number }>();
  useLayoutEffect(() => {
    if (pinned || (restoredStory.current && handoffFocus.current)) return;
    const held = scroll.current;
    scroll.current = undefined;
    if (held && browsing) held.rail.scrollTop = held.top;
  }, [pinned, browsing]);
  useLayoutEffect(() => {
    if (!pinned || !handoffFocus.current) return;
    handoffFocus.current = false;
    openAction.current?.focus({ preventScroll: true });
  }, [pinned]);
  const dismiss = (restoreFocus = false) => {
    restoredStory.current = "";
    setPinned(false);
    setPlace(null);
    navigation?.preview();
    const button = trigger.current?.isConnected
      ? trigger.current
      : document.getElementById(restoredTrigger.current);
    if (restoreFocus && button) {
      requestAnimationFrame(() => {
        restoringFocus.current = true;
        button.focus({ preventScroll: true });
        restoringFocus.current = false;
      });
    }
  };
  const locate = (region: StoryPlace, button?: HTMLElement) => {
    const rail = document.getElementById("chrome-rail");
    if (rail && !pinned) scroll.current = { rail, top: rail.scrollTop };
    if (button) {
      trigger.current = button;
      restoredTrigger.current = button.id;
      if (button.hasAttribute("data-story-locator")) handoffFocus.current = true;
      else button.focus({ preventScroll: true });
    } else handoffFocus.current = true;
    setPinned(true);
    setPlace(region);
    navigation?.preview(region);
  };
  const preview = (target: EventTarget | null) => {
    if (pinned || restoringFocus.current) return;
    if (target instanceof Element && target.closest(".discovery-preview")) return;
    const button = target instanceof Element ? target.closest("button[id]") : null;
    const previewed =
      button instanceof HTMLElement ? storyPlace(button.dataset["storyPreview"] ?? button.id) : undefined;
    trigger.current = previewed && button instanceof HTMLElement ? button : null;
    setPlace(previewed ?? null);
  };
  const opener = trigger.current ?? document.getElementById(restoredTrigger.current);
  const story = storyPlaceId(opener?.dataset["storyPreview"] ?? opener?.id ?? restoredStory.current);
  const stage = document.querySelector(".zones");
  return (
    <Preview.Provider
      value={{
        active: pinned ? place : null,
        toggle: (region, button) => {
          if (pinned && place === region) dismiss(true);
          else locate(region, button);
        },
      }}
    >
      <div
        onPointerOver={(event) => {
          // Touch WebKit sends a mouse hover after tapping Back, once the catalogue is under the finger again.
          if (event.pointerType !== "touch" && matchMedia("(any-hover: hover)").matches)
            preview(event.target);
        }}
        onFocusCapture={(event) => {
          if (!touch.current) preview(event.target);
        }}
        onPointerDown={(event) => {
          if (
            event.pointerType !== "touch" ||
            (event.target instanceof Element && event.target.closest("[data-story-preview]"))
          )
            return;
          const button = event.target instanceof Element ? event.target.closest("button[id]") : null;
          const region = button ? storyPlace(button.id) : null;
          cancelTouch();
          touch.current = null;
          if (!region) return;
          touch.current = {
            x: event.clientX,
            y: event.clientY,
            held: false,
            timer: setTimeout(() => {
              if (touch.current) {
                trigger.current = button instanceof HTMLElement ? button : null;
                touch.current.held = true;
                setPlace(region);
              }
            }, 400),
          };
        }}
        onPointerMove={(event) => {
          const start = touch.current;
          if (start && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 10) cancelTouch();
        }}
        onPointerUp={cancelTouch}
        onPointerCancel={() => {
          cancelTouch();
          touch.current = null;
        }}
        onContextMenu={(event) => {
          if (touch.current?.held) event.preventDefault();
        }}
        onPointerLeave={(event) => {
          cancelTouch();
          if (
            !pinned &&
            !(event.relatedTarget instanceof Element && event.relatedTarget.closest(".discovery-preview")) &&
            !document.activeElement?.closest("#stories-panel")
          )
            setPlace(null);
        }}
        onBlurCapture={(event) => {
          if (
            !pinned &&
            !event.currentTarget.contains(event.relatedTarget as Node) &&
            !(event.relatedTarget instanceof Element && event.relatedTarget.closest(".discovery-preview"))
          )
            setPlace(null);
        }}
        onKeyDownCapture={(event) => {
          if (event.key === "Escape" && place) {
            event.preventDefault();
            event.stopPropagation();
            dismiss(true);
          }
        }}
        onClickCapture={(event) => {
          const control = event.target instanceof Element ? event.target : null;
          if (control?.closest("[data-journey-control]")) {
            touch.current = null;
            dismiss();
            return;
          }
          if (control?.closest("[data-story-preview]")) {
            touch.current = null;
            return;
          }
          if (touch.current?.held) {
            event.preventDefault();
            event.stopPropagation();
          } else if (!(event.target instanceof Element && event.target.closest(".discovery-preview"))) {
            const button = event.target instanceof Element ? event.target.closest("button[id]") : null;
            if (button && /^(open-|search-story-|continue-story)/.test(button.id)) {
              setPinned(false);
              setPlace(null);
            } else dismiss();
          }
          touch.current = null;
        }}
      >
        {children}
        {region !== undefined && browsing && (
          <RegionalStories topic={region} locate={locate} hidden={pinned} />
        )}
        {place &&
          stage &&
          createPortal(
            <div
              className="discovery-preview"
              role="group"
              aria-label="Story location preview"
              data-located={pinned || undefined}
            >
              <svg className="preview-connector" data-evidence-connector="" aria-hidden="true">
                <path fill="none" />
                <circle r="2" />
              </svg>
              <span
                key={place.label}
                className="discovery-pin"
                data-observation-anchor=""
                data-evidence-source={pinned ? "true" : undefined}
                data-lon={place.lon}
                data-lat={place.lat}
                aria-hidden="true"
              />
              <div key={`caption-${place.label}`} className="discovery-preview-caption" data-evidence-body="">
                <i className="preview-connection-point" data-evidence-point="" aria-hidden="true" />
                <span>
                  {place.label}
                  {!pinned && <small>Story location preview</small>}
                </span>
                {pinned && story ? (
                  <button
                    ref={openAction}
                    id="catalogue-pin-open"
                    type="button"
                    disabled={!!navigation?.unavailable(story)}
                    onClick={(event) => {
                      event.currentTarget.focus({ preventScroll: true });
                      navigation?.openPinned(
                        story,
                        scope,
                        opener?.id ?? restoredTrigger.current,
                        scroll.current?.top ?? 0,
                      );
                    }}
                  >
                    Open story
                  </button>
                ) : !pinned ? (
                  <button type="button" onClick={() => locate(place)}>
                    Locate
                  </button>
                ) : null}
                <button type="button" aria-label="Dismiss location preview" onClick={() => dismiss(true)}>
                  <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
                    <path d="m3 3 10 10M13 3 3 13" fill="none" stroke="currentColor" strokeWidth="1.5" />
                  </svg>
                </button>
              </div>
            </div>,
            stage,
          )}
      </div>
    </Preview.Provider>
  );
}
