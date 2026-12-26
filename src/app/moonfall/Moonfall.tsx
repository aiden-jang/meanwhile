import { ExperienceEnding } from "../journeys/ExperienceEnding";
import { FlightControls } from "./FlightControls";
import { useStoryCompletion } from "../journeys/useStoryCompletion";
import { PlaybackButton } from "../PlaybackButton";
import { useEffect, useId, useState, useSyncExternalStore, type CSSProperties } from "react";
import { createMoonfall, type MoonfallProgress, type MoonfallView } from "../../globe/moonfall/scene";
import { loadLunarSurvey, lunarSources, traverses } from "../../sources/moonfall/apollo17";
import type { TonightPresentation } from "../../globe/scenePresentation";
import { lunarStationNotes } from "../../sources/moonfall/stationNotes";
import type { TonightView } from "../../geo/tonight";

const motion = "(prefers-reduced-motion: reduce)";
const km = new Intl.NumberFormat("en", { maximumFractionDigits: 2, minimumFractionDigits: 2 });

export function Moonfall({
  sky,
  onView,
  resume,
  earthView,
}: {
  earthView: string | undefined;
  sky: TonightView;
  resume?: MoonfallProgress | undefined;
  onView: (view: TonightPresentation) => void;
}): JSX.Element {
  const [experience, setExperience] = useState<MoonfallView | "failed" | null>(null);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const abort = new AbortController();
    let created: MoonfallView | undefined;
    void loadLunarSurvey(abort.signal)
      .then((survey) => {
        if (abort.signal.aborted) return;
        created = createMoonfall(survey, matchMedia(motion).matches);
        if (resume) {
          created.skip();
          created.select(resume.eva);
          created.project(resume.mapped, true);
          if (resume.station !== null) created.stopAt(resume.station);
          else created.seek(resume.meters);
        }
        setExperience(created);
        onView({ ...sky, moonfall: created });
      })
      .catch(() => {
        if (!abort.signal.aborted) setExperience("failed");
      });
    return () => {
      abort.abort();
      created?.dispose();
    };
  }, [sky, onView, attempt, resume]);

  if (experience === null)
    return (
      <p className="moonfall-loading" role="status">
        Loading the lunar survey…
      </p>
    );
  if (experience === "failed") {
    return (
      <div className="moonfall-loading">
        <p role="status">The lunar survey couldn’t load.</p>
        <div className="observatory-actions">
          <button
            type="button"
            onClick={() => {
              setExperience(null);
              retry((count) => count + 1);
            }}
          >
            Retry survey
          </button>
        </div>
      </div>
    );
  }
  return (
    <TraverseControls
      sky={sky}
      earthView={earthView}
      view={experience}
      wake={() => onView({ ...sky, moonfall: experience })}
    />
  );
}

function TraverseControls({
  view,
  wake,
  sky,
  earthView,
}: {
  view: MoonfallView;
  wake: () => void;
  sky: TonightView;
  earthView: string | undefined;
}): JSX.Element {
  const { eva, flying, meters, playing, station, mapped } = useSyncExternalStore(view.subscribe, view.read);
  const id = useId();
  const route = traverses[eva]!;
  const length = Math.round(route.km * 1000);
  const stop = station === null ? null : route.stations[station];
  const note = stop && lunarStationNotes[stop.name];
  useStoryCompletion(!flying && !playing && meters >= length);
  if (flying) return <FlightControls sky={sky} view={view} wake={wake} />;
  const distance = `${km.format(meters / 1000)} of ${km.format(route.km)} km`;
  const act = (update: () => void) => {
    update();
    wake();
  };
  return (
    <div className="moonfall-survey">
      <div className="cinema-hero">
        <div className="cinema-kicker">
          Apollo 17 <span>·</span>
          <label className="moonfall-choice">
            Traverse {eva + 1}
            <select
              aria-label="Rover traverse"
              value={eva}
              onChange={(event) => act(() => view.select(Number(event.currentTarget.value)))}
            >
              {traverses.map(({ title }, i) => (
                <option key={title} value={i}>
                  {i + 1} · {title}
                </option>
              ))}
            </select>
          </label>
        </div>
        <h3 className="cinema-title">Taurus–Littrow</h3>
        <p className="moonfall-description">{route.day.replace("Dec", "December")} 1972</p>
        {earthView && <p className="moonfall-earth">Your Earth view · {earthView}</p>}
      </div>
      <div className="moonfall-finding">
        <div className="moonfall-stop-name">
          <div className="moonfall-choice">
            <h3>
              {stop?.name ??
                (meters <= 0
                  ? "Landing site"
                  : meters >= length
                    ? "Traverse complete"
                    : "Along the traverse")}
            </h3>
            <select
              aria-label="Geology stop"
              value={station ?? ""}
              onChange={(event) => act(() => view.stopAt(Number(event.currentTarget.value)))}
            >
              <option value="" disabled>
                Inspect a stop
              </option>
              {route.stations.map(({ name }, i) => (
                <option key={name} value={i}>
                  {name}
                </option>
              ))}
            </select>
          </div>
          {note && (
            <a
              href={note.journal}
              target="_blank"
              rel="noreferrer"
              aria-label="Read the mission journal"
              title="Read the mission journal"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" width="21" height="21">
                <path d="M5 19 19 5M6 5h13v13" />
              </svg>
            </a>
          )}
        </div>
        <p>
          {note?.text ??
            (meters >= length
              ? "Choose a stop to revisit the crew’s field notes or follow another traverse."
              : "Follow the rover track or choose a stop to read the crew’s field notes.")}
        </p>
      </div>
      <div className="moonfall-tools">
        <div className="moonfall-projection" role="group" aria-label="Lunar projection">
          <button type="button" aria-pressed={!mapped} onClick={() => act(() => view.project(false))}>
            Terrain
          </button>
          <button type="button" aria-pressed={mapped} onClick={() => act(() => view.project(true))}>
            Landing map
          </button>
        </div>
        <button
          type="button"
          className="moonfall-replay"
          aria-label="Replay descent"
          title="Replay descent"
          onClick={() => act(view.replay)}
        >
          <svg width="19" height="19" aria-hidden="true" viewBox="0 0 24 24">
            <path d="M4 10a8 8 0 1 1 1.5 7M4 4v6h6" />
          </svg>
        </button>
        <div className="moonfall-ending">
          <ExperienceEnding id="moonfall" showSave={false} autoRevealFinding={false} />
        </div>
      </div>
      <div className="moonfall-transport" role="group" aria-label="Rover playback">
        <div className="moonfall-distance">
          <output aria-live="off" htmlFor={id}>
            {distance}
          </output>
          {route.stations[0]?.name !== route.title && <span>{route.title}</span>}
        </div>
        <div className="moonfall-scrub">
          <PlaybackButton playing={playing} ended={meters >= length} onClick={() => act(view.toggleRoute)} />
          <input
            id={id}
            type="range"
            className="scrub-slider"
            min={0}
            max={250}
            value={Math.round((250 * meters) / length)}
            style={{ "--rover-position": `${(100 * meters) / length}%` } as CSSProperties}
            aria-label="Mapped distance"
            aria-valuetext={distance}
            onChange={(event) => act(() => view.seek((length * event.currentTarget.valueAsNumber) / 250))}
          />
        </div>
        <div className="moonfall-stations" role="group" aria-label="Jump to a stop">
          {route.stations.map(({ name }, index) => (
            <button
              type="button"
              key={name}
              aria-pressed={index === station}
              onClick={() => act(() => view.stopAt(index))}
            >
              {name}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function TerrainSources() {
  return (
    <>
      <h3>Terrain &amp; routes</h3>
      <p>
        Apollo 17 landed at 20.19° N, 30.77° E. Rover playback is paced by mapped distance. Elevations come
        from LRO stereo imagery registered to laser altimetry. The descent and low-angle light are
        illustrative. Haase and colleagues reconstructed the paths and stops from the mission map, surface
        photographs, and orbital images.
      </p>
      <div className="moonfall-links">
        <a href={lunarSources.terrain} target="_blank" rel="noreferrer">
          LRO terrain via USGS
        </a>
        <a href={lunarSources.routes} target="_blank" rel="noreferrer">
          Haase et al. rover tracks
        </a>
        <a href={lunarSources.moon} target="_blank" rel="noreferrer">
          NASA Moon mosaic
        </a>
      </div>
    </>
  );
}
