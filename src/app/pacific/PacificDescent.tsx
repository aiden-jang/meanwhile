import { useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties, PointerEvent, RefObject } from "react";
import type { StoryMoment } from "../observations/storyMoment";
import type { WorldSubject } from "../continuity/worldSubject";
import { StoryBar } from "../cinema/StoryBar";
import {
  PacificActions,
  PacificProfile,
  PacificSample,
  PacificSources,
  PacificTitle,
} from "./PacificProfile";
import "./pacific-readings.css";
import "./ocean-chapters.css";
import { PacificCast } from "./PacificCast";
import { PacificControls } from "./PacificControls";
import { PacificSection } from "./PacificSection";
import { attachPacificCast } from "./pacificCamera";
import { StoryProjection } from "../observations/StoryProjection";
import { descentDrag } from "../../globe/descentInput";
import { useDescentScrub, useDescentWheel } from "../useDescentScrub";
import {
  alohaStation,
  castAt,
  pacificId,
  pacificTitle,
  underwaterStart,
  type PacificPosition,
} from "./pacificMoment";
import type { CameraState } from "../../globe/controls";
import type { PassageCamera } from "../tonga/passageSurface";
import { clamp, ease } from "./aloha";
import { oceanSample } from "./oceanSamples";
import { useOceanJourney } from "./useOceanJourney";

export function PacificDescent({
  fromStation,
  fromFiji,
  approachOnOpen,
  origin,
  originMap,
  map,
  onMap,
  onReturnMap,
  world,
  onBack,
  initial,
  current,
  onProgress,
  onSurface,
}: {
  fromStation: boolean;
  fromFiji: boolean;
  approachOnOpen: boolean;
  origin: CameraState;
  originMap: boolean;
  map: boolean;
  onMap: (map: boolean) => void;
  onReturnMap: (map: boolean) => void;
  world: RefObject<PassageCamera>;
  onBack: () => void;
  initial: PacificPosition;
  current: () => StoryMoment | undefined;
  onProgress: (position: PacificPosition) => void;
  onSurface: (subject: WorldSubject, opener: HTMLElement) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  const profile = useRef<HTMLButtonElement>(null);
  const closeProfile = useRef<HTMLButtonElement>(null);

  const cast = useRef<ReturnType<typeof attachPacificCast> | null>(null);
  const live = useRef(initial);
  const exiting = useRef<"back" | "surface">();
  const gesture = useRef<{ id: number; y: number; start: number; height: number } | null>(null);
  const [{ position, profile: profileOpen, section, atlantic = false }, setView] = useState(initial);
  const [exit, setExit] = useState<"back" | "surface">();
  const returning = exit !== undefined;
  const journey = useOceanJourney(live, cast, seek);
  const scrub = useDescentScrub(position, 1000, atlantic ? 100 : 1, !returning, seek);
  useDescentWheel(dialog, scrub.move, () => {
    if (!exiting.current) journey.stop();
  });

  const under = position >= underwaterStart;
  const region =
    position < 150
      ? "Orbit"
      : position < 392
        ? atlantic
          ? "Atlantic approach"
          : "Pacific approach"
        : !under
          ? "Waterline"
          : position < 910
            ? "Deep ocean"
            : "Seafloor";
  const { reading, depth, meters } = oceanSample(position, atlantic);
  const temperature = reading[1]!.toFixed(2);
  const valueText = under ? `${depth} m below sea level, ${temperature} °C` : region;
  const immersed = under && !section;
  const deepest = position === 1000 && !atlantic;
  const surfacingFromSample = exit === "surface" && !profileOpen;
  const visuals = {
    "--ocean-reveal": section ? 0 : ease(169, 337, position),
  } as CSSProperties;

  useLayoutEffect(() => world.current?.wake(), [section, profileOpen, position, atlantic, world]);
  const initialApproach = useRef(journey.jump);
  useLayoutEffect(() => {
    const node = dialog.current;
    node?.showModal();
    if (initial.profile) closeProfile.current?.focus({ preventScroll: true });
    else back.current?.focus({ preventScroll: true });
    if (node && world.current) {
      cast.current = attachPacificCast(world.current, node, origin, fromFiji);
      if (initial.atlantic) cast.current.arrive(true);
      cast.current.seek(initial.position, !!initial.atlantic);
      if (approachOnOpen && initial.position === 0) {
        if (fromFiji) initialApproach.current(underwaterStart - 12);
        else if (fromStation) initialApproach.current(530);
      }
    }
    return () => {
      cast.current?.dispose();
      cast.current = null;
      node?.close();
    };
  }, [approachOnOpen, fromFiji, fromStation, initial, origin, world]);

  function update(view: PacificPosition) {
    live.current = view;
    setView(view);
    if (!exiting.current) onProgress(view);
  }

  function seek(next: number, other = !!live.current.atlantic) {
    const units = other ? 100 : 1;
    const n = Math.round(clamp(next / 1000) * 1000 * units) / units;
    const keep = n >= underwaterStart || exiting.current === "surface";
    update({
      position: n,
      atlantic: other,
      profile: keep && live.current.profile,
      section: !other && keep && !!live.current.section,
    });
    cast.current?.seek(n, other);
  }
  function manual(next: number) {
    journey.stop();
    seek(next);
  }
  function showProfile() {
    if (returning) return;
    journey.stop();
    update({ ...live.current, profile: true });
    requestAnimationFrame(() => closeProfile.current?.focus({ preventScroll: true }));
  }
  function compare() {
    if (returning) return;
    update({ ...live.current, profile: false, section: false });
    dialog.current?.querySelector<HTMLInputElement>("#pacific-depth")?.focus({ preventScroll: true });
    journey.cross();
  }
  function returnToGlobe() {
    if (exiting.current) return;
    exiting.current = "back";
    setExit("back");
    if (map !== originMap) onReturnMap(originMap);
    update({ ...live.current, profile: false });
    cast.current?.reset();
    journey.jump(0, onBack);
  }

  function surface(opener: HTMLElement) {
    if (exiting.current || !world.current) return;
    exiting.current = "surface";
    setExit("surface");
    cast.current?.surface();
    const subject: WorldSubject = {
      point: alohaStation,
      from: pacificTitle,
      storyId: pacificId,
      layer: "wind",
      stories: ["float", "drifter"],
      zoom: 1.85,
      reading: {
        label: "Recorded profile",
        value: `${temperature} °C · ${depth} m`,
        at: castAt,
        precision: "date",
      },
    };
    journey.jump(0, () => onSurface(subject, opener));
  }

  function dismissProfile() {
    update({ ...live.current, profile: false });
    requestAnimationFrame(() => profile.current?.focus());
  }

  function drag(event: PointerEvent<HTMLDivElement>) {
    const held = gesture.current;
    if (!held || held.id !== event.pointerId || returning) return;
    seek(held.start + descentDrag(event.clientY - held.y, held.height) * 1000);
  }
  function release(event: PointerEvent<HTMLDivElement>) {
    if (gesture.current?.id === event.pointerId) gesture.current = null;
  }

  return (
    <dialog
      ref={dialog}
      className="pacific-preview"
      aria-label={pacificTitle}
      data-profile={profileOpen || undefined}
      data-atlantic={atlantic || undefined}
      data-crossing={journey.crossing || undefined}
      data-section-view={section || undefined}
      data-immersed={immersed || undefined}
      data-surfacing={exit === "surface" || undefined}
      data-region={region}
      data-underwater={under || undefined}
      data-returning={returning || undefined}
      style={visuals}
      onPointerDownCapture={scrub.stop}
      onKeyDownCapture={scrub.stop}
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.stopPropagation();
        if (
          profileOpen &&
          event.target instanceof Element &&
          event.target.closest("dialog") === dialog.current
        ) {
          event.preventDefault();
          dismissProfile();
        }
      }}
      onCancel={(event) => {
        event.preventDefault();
        if (profileOpen) {
          dismissProfile();
        } else returnToGlobe();
      }}
    >
      <PacificSection immersed={immersed || atlantic || journey.crossing} />

      <div
        className="pacific-gesture"
        aria-hidden="true"
        onPointerDown={(event) => {
          if (returning || event.button !== 0 || !event.isPrimary) return;
          journey.stop();
          const height = event.currentTarget.getBoundingClientRect().height;
          gesture.current = {
            id: event.pointerId,
            y: event.clientY,
            start: live.current.position,
            height,
          };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={drag}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={release}
      />
      {!section && (
        <PacificCast
          meters={meters}
          position={position}
          atlantic={atlantic}
          temperature={reading[1]}
          disabled={returning || profileOpen}
          inspect={showProfile}
          rotate={(angle) => cast.current?.rotate(angle)}
          seek={manual}
        />
      )}
      <StoryBar
        title={atlantic ? "Float Dive" : profileOpen ? "Station ALOHA · 19 Dec 2024" : pacificTitle}
        info={<PacificSources />}
        back={
          <button
            type="button"
            ref={back}
            aria-label={fromFiji ? "Back to Beneath Fiji" : fromStation ? "Back to Station ALOHA" : "Back"}
            aria-disabled={returning || undefined}
            onClick={returnToGlobe}
          />
        }
      >
        {!atlantic && (
          <StoryProjection
            map={map && !immersed}
            globeActive={!map && !immersed}
            label="Pacific projection"
            onMap={(next) => {
              if (returning) return;
              journey.stop();
              update({ ...live.current, section: under });
              onMap(next);
            }}
          >
            {under && (
              <button
                type="button"
                aria-pressed={immersed}
                disabled={returning}
                onClick={() => update({ ...live.current, section: false })}
              >
                Dive
              </button>
            )}
          </StoryProjection>
        )}
      </StoryBar>
      <PacificTitle
        position={position}
        meters={meters}
        profile={profileOpen}
        atlantic={atlantic}
        crossing={journey.crossing}
      />
      {!profileOpen && !journey.crossing && (
        <div className="pacific-reading" data-surfacing={surfacingFromSample || undefined}>
          {under ? (
            <PacificSample depth={depth} temperature={temperature} />
          ) : (
            <button
              type="button"
              disabled={returning}
              className="ocean-action"
              onClick={() => journey.jump(position < 290 ? 435 : 514)}
            >
              {position < 290 ? "Approach the water" : atlantic ? "Follow the float" : "Lower the sampler"}{" "}
              <span aria-hidden="true">→</span>
            </button>
          )}
          {under && (
            <PacificActions
              surfaceVisible={deepest || surfacingFromSample}
              atlantic={atlantic}
              meters={meters}
              returning={returning}
              onSurface={(event) => surface(event.currentTarget)}
              onCompare={compare}
              onOpen={showProfile}
              button={profile}
            />
          )}
        </div>
      )}
      {profileOpen && (
        <PacificProfile
          atlantic={atlantic}
          meters={meters}
          onCompare={compare}
          onSeek={manual}
          reading={reading}
          depth={depth}
          close={closeProfile}
          current={current}
          onClose={dismissProfile}
          onSurface={(event) => surface(event.currentTarget)}
        />
      )}
      <PacificControls
        position={position}
        meters={meters}
        section={!!section}
        valueText={valueText}
        returning={
          exit === "surface"
            ? "Surfacing at Station ALOHA"
            : !returning
              ? ""
              : fromFiji
                ? "Returning to Fiji"
                : fromStation
                  ? "Returning to Station ALOHA"
                  : "Returning to your globe"
        }
        onSeek={manual}
        onJump={journey.jump}
        atlantic={atlantic}
        crossing={journey.crossing}
        playback={journey.playback}
        onPlay={() => {
          update({ ...live.current, profile: false, section: false });
          journey.toggle();
        }}
      />
    </dialog>
  );
}
