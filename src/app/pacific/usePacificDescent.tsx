import { useCallback, useEffect, useRef, useState } from "react";
import type { CameraState } from "../../globe/controls";
import type { useGlobeCamera } from "../useGlobeCamera";
import type { useObservatory } from "../useObservatory";
import type { StoryMoment } from "../observations/storyMoment";
import type { WorldSubject } from "../continuity/worldSubject";
import { sceneEntry } from "../continuity/sceneEntry";
import {
  pacificId,
  pacificMoment,
  readPacificPosition,
  stationCastTrigger,
  type PacificPosition,
} from "./pacificMoment";
import type { PacificDescent as Descent } from "./PacificDescent";

type Visit = {
  origin: CameraState;
  originMap: boolean;
  map: boolean;
  position: PacificPosition;
  Scene: typeof Descent;
  fromStation: boolean;
  fromFiji?: boolean;
  approachOnOpen: boolean;
};
export interface PacificEntry {
  visible: boolean;
  loading: boolean;
  status: string;
  current: () => StoryMoment | undefined;
  open: (button?: HTMLElement | null, at?: StoryMoment) => void;
}
type ContinueAt = (subject: WorldSubject, opener?: HTMLElement, leave?: () => void, map?: boolean) => void;

export function usePacificDescent(
  { world, camera: sharedCamera }: Pick<ReturnType<typeof useGlobeCamera>, "world" | "camera">,
  { checkpoint, ready }: Pick<ReturnType<typeof useObservatory>, "checkpoint" | "ready">,
  map: boolean,
  linked?: StoryMoment,
) {
  const [visit, setVisit] = useState<Visit | null>(null);
  const [returnMap, setReturnMap] = useState<boolean>();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const loading = useRef(false);
  const initialLink = useRef(linked?.id === pacificId ? linked : undefined);
  const progress = useRef<PacificPosition>(readPacificPosition());

  const open = useCallback(
    async (button?: HTMLElement | null, at?: StoryMoment, fromFiji = false) => {
      const surface = world.current;
      if (!surface || loading.current) return false;
      loading.current = true;
      button?.focus({ preventScroll: true });
      checkpoint.current();
      const entry = sceneEntry();
      const origin = surface.controls.state();
      surface.controls.setView(origin);
      surface.wake();
      sharedCamera.current = origin;
      setFailed(false);
      setPending(true);
      try {
        const { PacificDescent: Scene } = await import("./PacificDescent");
        if (entry?.id !== sceneEntry()?.id || surface !== world.current) return false;
        progress.current = readPacificPosition(at);
        setReturnMap(undefined);
        setVisit({
          origin,
          originMap: map,
          map: at?.map ?? map,
          position: progress.current,
          fromStation: button?.id === stationCastTrigger,
          fromFiji,
          approachOnOpen: !at,
          Scene,
        });
        return true;
      } catch {
        setFailed(true);
        return false;
      } finally {
        initialLink.current = undefined;
        loading.current = false;
        setPending(false);
      }
    },
    [world, sharedCamera, checkpoint, map],
  );

  useEffect(() => {
    if (ready && initialLink.current) void open(null, initialLink.current);
  }, [ready, open]);

  function restore(saved: Visit | null) {
    if (saved) progress.current = saved.position;
    setReturnMap(undefined);
    setVisit(saved);
  }
  const current = () => (visit ? pacificMoment(progress.current, visit.map) : initialLink.current);
  return {
    active: pending || visit !== null,
    visible: visit !== null,
    projection: visit ? (returnMap ?? visit.map) : undefined,
    loading: pending,
    status: failed ? "Couldn’t open. Try again." : pending ? "Opening the descent…" : "",
    current,
    open: (button?: HTMLElement | null, at?: StoryMoment) => void open(button, at),
    openFromFiji: (button: HTMLElement) => open(button, undefined, true),
    history: {
      key: visit ? pacificId : "",
      capture: () => (visit ? { ...visit, position: progress.current, approachOnOpen: false } : null),
      restore,
    },
    surface: (continueAt: ContinueAt) =>
      visit && (
        <visit.Scene
          world={world}
          fromStation={visit.fromStation}
          fromFiji={!!visit.fromFiji}
          approachOnOpen={visit.approachOnOpen}
          origin={visit.origin}
          originMap={visit.originMap}
          map={returnMap ?? visit.map}
          onReturnMap={setReturnMap}
          onMap={(next) => setVisit((held) => (held && held.map !== next ? { ...held, map: next } : held))}
          initial={visit.position}
          current={current}
          onProgress={(position) => {
            progress.current = position;
          }}
          onBack={() => history.back()}
          onSurface={(subject, opener) => continueAt(subject, opener, () => restore(null), visit.map)}
        />
      ),
  };
}
