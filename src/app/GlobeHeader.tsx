import { KeyboardHelp } from "./CanvasFooter";
import { FilmHost } from "./film/FilmHost";
import { ClipNotice } from "./capture/ClipControls";
import type { Clip } from "./capture/useClip";
import { ObservatoryOptions } from "./ObservatoryOptions";
import { StillNotice } from "./StillNotice";
import type { Dispatch, SetStateAction } from "react";
import type { FeedSnapshot } from "./feed";
import type { FeedStatus } from "./feedStatus";
import { FeedDot } from "./FeedDot";
import { Wordmark } from "./Wordmark";
import { CreatorCredit } from "./CreatorCredit";
import { refreshAnnotations } from "../globe/annotationInput";
import { HeaderNavigation } from "./HeaderNavigation";
import { ProjectionSwitch } from "./ProjectionSwitch";

interface Props {
  clip: Clip;
  notice: string | null;
  download: (() => void) | null;
  dismiss: () => void;
  ready: boolean;
  observing: boolean;
  landing: boolean;
  localSky: boolean;
  onHome: () => void;
  home: { readonly current: { lon: number; lat: number; zoom: number } };
  onReset: () => void;
  headShown: boolean;
  chromeFloats: boolean;
  setHeadOpen: Dispatch<SetStateAction<boolean>>;
  snapshot: Pick<FeedSnapshot, "coveredSince" | "stats" | "archive">;
  flat: boolean;
  setFlat: Dispatch<SetStateAction<boolean>>;
  saving: boolean;
  saveStill: () => void;
  feeds: FeedStatus;
  playing: boolean;
  archived: boolean;
  clearable: boolean;
  openLive: () => void;
  rotation: { enabled: boolean; set: (enabled: boolean) => void };
}

export function SkipControls({ observing, railShown }: { observing: boolean; railShown: boolean }) {
  return (
    <a
      className="skip-controls"
      href={observing ? "#observatory-intro" : "#chrome-rail"}
      onClick={(event) => {
        event.preventDefault();
        const controls = document.querySelector<HTMLElement>(
          observing ? "#observatory-intro" : railShown ? "#chrome-rail" : "#explorer-fold",
        );
        if (controls && getComputedStyle(controls).visibility !== "hidden") controls.focus();
        else document.querySelector<HTMLElement>(".zone-panel:not([data-open=false]) button")?.focus();
      }}
    >
      Skip to controls
    </a>
  );
}

export function GlobeHeader({
  clip,
  notice,
  download,
  dismiss,
  observing,
  landing,
  localSky,
  ready,
  onHome,
  home,
  onReset,
  headShown,
  chromeFloats,
  setHeadOpen,
  snapshot,
  flat,
  setFlat,
  saving,
  saveStill,
  feeds,
  rotation,
  playing,
  archived,
  clearable,
  openLive,
}: Props): JSX.Element {
  const keyboard = <KeyboardHelp {...{ flat, localSky, playing, archived, clearable }} />;
  return (
    <>
      <header id="chrome-head" className="zone-head flex items-center" hidden={!headShown}>
        <Wordmark onHome={onHome} />
        <div className="observatory-header-actions">
          {!observing && <ProjectionSwitch flat={flat} setFlat={setFlat} visible={headShown} />}
          <nav className="header-navigation" aria-label="Observatory">
            <HeaderNavigation exploring={!observing} />
          </nav>
          <FeedDot feeds={feeds} archiveFrom={snapshot.archive?.from ?? null} />
          <ObservatoryOptions
            openLive={openLive}
            clip={clip}
            ready={ready}
            saving={saving}
            saveStill={saveStill}
            rotation={rotation}
            landing={landing}
            controlsLabel={observing ? "Local sky controls" : flat ? "Map controls" : "Globe controls"}
          >
            {!observing && (
              <>
                <button
                  autoFocus
                  type="button"
                  onClick={() => refreshAnnotations({ camera: "reset", home: home.current })}
                  aria-description="Recenter the camera without changing layers, filters or time"
                >
                  Reset camera
                </button>
                <button
                  type="button"
                  onClick={onReset}
                  aria-description="Reset the camera and earthquake filters, and return to live"
                >
                  {snapshot.archive ? "Reset to live" : "Reset view & filters"}
                </button>
                {keyboard}
                {!chromeFloats && (
                  <button
                    type="button"
                    onClick={() => setHeadOpen(false)}
                    aria-expanded={true}
                    aria-controls="chrome-head"
                  >
                    Hide bar
                  </button>
                )}
              </>
            )}
            {!!localSky && keyboard}
          </ObservatoryOptions>
        </div>
        <StillNotice message={notice} download={download} dismiss={dismiss} />
      </header>

      <FilmHost />
      <ClipNotice clip={clip} />
      <CreatorCredit />

      {/* The way back. The fold control goes with the bar, so the unfold cannot live there. */}
      {headShown ? null : (
        <button
          type="button"
          id="show-top-bar"
          onClick={() => setHeadOpen(true)}
          aria-label="Show the top bar"
          aria-expanded={false}
          aria-controls="chrome-head"
          className="absolute top-3 right-4 z-[3] cursor-pointer bg-deck/60 px-2.5 py-2 font-mono
            text-[15px] leading-none text-dim backdrop-blur-xl backdrop-saturate-50
            transition-colors hover:text-ink"
        >
          &#8964;
        </button>
      )}
    </>
  );
}
