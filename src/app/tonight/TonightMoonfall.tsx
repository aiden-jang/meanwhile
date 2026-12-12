import { aimAt, type TonightView } from "../../geo/tonight";
import type { CameraState } from "../../globe/controlsTypes";
import { lazy, Suspense, useSyncExternalStore } from "react";
import type { LunarDeparture, TonightPresentation } from "../../globe/scenePresentation";
import { SaveVisit } from "../visitor/VisitShelf";
import { StoryBar } from "../cinema/StoryBar";
import { useStoryNavigation } from "../journeys/StoryNavigation";
import { moonfallShare } from "../moonfall/moonfallShare";
import { ShareMoment } from "../observations/StorySession";
import { skyPosition, skyStoryMoment, type SkyPosition } from "./skyMoment";

const loadMoonfall = () => import("../moonfall/Moonfall").then(({ Moonfall }) => ({ default: Moonfall }));
const Moonfall = lazy(loadMoonfall);
const TerrainSources = lazy(() =>
  import("../moonfall/Moonfall").then(({ TerrainSources }) => ({ default: TerrainSources })),
);
const idle = () => () => {};

export function warmMoonfall() {
  void loadMoonfall().catch(() => undefined);
}

export function TonightMoonfall({
  aim,
  resume,
  view,
  onView,
  label,
  onReturn,
  earthView,
}: {
  aim: TonightPresentation;
  resume: SkyPosition["lunar"];
  view: TonightPresentation | null;
  onView: (view: TonightPresentation) => void;
  label: string;
  onReturn: () => void;
  earthView: string | undefined;
}) {
  const moon = view?.moonfall;
  const navigation = useStoryNavigation();
  const station = useSyncExternalStore(moon?.subscribe ?? idle, () => {
    const state = moon?.read();
    return !state || state.flying ? undefined : state.station;
  });
  const kept =
    station != null &&
    !!navigation?.library.saved.some(
      ({ id, position }) =>
        id === "moonfall" &&
        position.sky?.lunar?.eva === moon?.read().eva &&
        position.sky?.lunar?.station === station,
    );
  const bookmark = kept ? "Stop kept" : "Keep this stop";
  return (
    <div className="sky-cinema moonfall-cinema" data-moonfall-panel="">
      <h2 id="local-sky-title" className="sr-only">
        Moonfall
      </h2>
      <StoryBar
        title="Moonfall"
        back={<button type="button" id="moonfall-back" onClick={onReturn} title={label} aria-label={label} />}
        info={
          <Suspense fallback={<p>Loading terrain sources…</p>}>
            <TerrainSources />
          </Suspense>
        }
        save={
          station === null && navigation?.active === "moonfall" ? (
            <SaveVisit />
          ) : station != null && navigation ? (
            <button
              type="button"
              disabled={kept}
              aria-pressed={kept}
              aria-label={bookmark}
              title={bookmark}
              onClick={() => {
                const visit = navigation.current();
                if (visit) navigation.library.save(visit);
              }}
            />
          ) : undefined
        }
      >
        {view && moon && (
          <div className="moonfall-share">
            <ShareMoment
              current={() => skyStoryMoment("moonfall", skyPosition(view, false, false))}
              share={moonfallShare}
            />
            <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20">
              <path d="M12 16V3m-5 5 5-5 5 5M5 11H4v10h16V11h-1" />
            </svg>
          </div>
        )}
      </StoryBar>
      <Suspense
        fallback={
          <p className="moonfall-loading" role="status">
            Loading the lunar survey…
          </p>
        }
      >
        <Moonfall sky={aim} onView={onView} resume={resume} earthView={earthView} />
      </Suspense>
    </div>
  );
}

export function MoonfallEntry({ moonAboveHorizon, open }: { moonAboveHorizon: boolean; open: () => void }) {
  return (
    <div className="tonight-moonfall-entry">
      <button type="button" id="open-moonfall" onClick={open}>
        <strong>{moonAboveHorizon ? "Approach the Moon" : "Visit Apollo 17"}</strong>
        <span>Moonfall · Taurus–Littrow</span>
      </button>
    </div>
  );
}

export function lunarFlight(view: TonightView, map: boolean, camera?: CameraState) {
  const moon = view.bodies[0]!;
  const origin: LunarDeparture = {
    previous: view,
    map,
    camera,
    scroll: document.getElementById("observatory-intro")?.scrollTop ?? 0,
  };
  const aim = moon.altitude > 0 ? { ...view, look: aimAt(moon), targetName: moon.name } : view;
  return { ...origin, aim: { ...aim, nightTrail: undefined, lunarDeparture: origin } };
}
