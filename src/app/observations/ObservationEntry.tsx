import { loadShadowChase, preparedShadowChase } from "../shadow/loadShadowChase";
import { StoryLoading } from "../StoryLoading";
import { loadKilauea } from "../kilauea/loadKilauea";
import { useStoryNavigation } from "../journeys/StoryNavigation";
import { lazy, Suspense, useMemo } from "react";
import type { StoryId, useObservationDeck } from "./useObservationDeck";
import type { SkyCityPreference } from "../tonight/SkyCityPicker";
import type { EarthScene } from "../useObservatory";
import { RecordedReplay, type ReplayProps } from "./RecordedReplay";
import { isReplay } from "./replays";
import { StorySession } from "./StorySession";
import { PreviewArrival } from "./PreviewArrival";
import { searchStories } from "../storyIndex";
import { isEarthStory, isHorizonStory } from "../earth-stories/catalogue";
import "../earth-stories/stories.css";
import "../earth-stories/field-journeys.css";
import "../earth-stories/celestial.css";
import "../earth-stories/survey/survey.css";
import "../earth-stories/survey/landmark.css";
import "./observations.css";

const OahuRecord = lazy(() =>
  import("../oahu/OahuRecord").then(({ OahuRecord }) => ({ default: OahuRecord })),
);
const ObservationDeck = lazy(() =>
  import("./ObservationDeck").then(({ ObservationDeck }) => ({ default: ObservationDeck })),
);
const OrbitalPass = lazy(() => import("./OrbitalPass").then(({ OrbitalPass }) => ({ default: OrbitalPass })));
const Midnight = lazy(() => import("../horizon/MidnightSun"));
const Trails = lazy(() => import("../horizon/StarTrails"));
const EarthStory = lazy(() =>
  import("../earth-stories/EarthStory").then(({ EarthStory }) => ({ default: EarthStory })),
);

const IcebergDrift = lazy(() =>
  import("../iceberg/IcebergDrift").then(({ IcebergDrift }) => ({ default: IcebergDrift })),
);

const LightsReturn = lazy(() =>
  import("../lights/LightsReturn").then(({ LightsReturn }) => ({ default: LightsReturn })),
);

const LazyShadowChase = lazy(loadShadowChase);

const KilaueaJourney = lazy(() => loadKilauea().then(({ KilaueaJourney }) => ({ default: KilaueaJourney })));

export function ObservationDeckShell({
  deck,
  entry,
  scene,
  city,
  readCamera,
  restoreCamera,
  onClose,
  onRadar,
}: {
  deck: ReturnType<typeof useObservationDeck>;
  entry: StoryId;
  scene: EarthScene;
  city: SkyCityPreference;
  readCamera: NonNullable<ReplayProps["readCamera"]>;
  restoreCamera: NonNullable<ReplayProps["restoreCamera"]>;
  onClose: () => void;
  onRadar: () => void;
}): JSX.Element {
  const navigation = useStoryNavigation();
  const Horizon = entry === "trails" ? Trails : Midnight;
  const ShadowChase = useMemo(
    () => (entry === "shadow" ? preparedShadowChase() : undefined) ?? LazyShadowChase,
    [entry],
  );
  const fromExplore = deck.trigger?.startsWith("archive-story-") || deck.trigger?.startsWith("event-story-");
  const close = () => {
    if (navigation?.returnToBrowse()) return;
    onClose();
    requestAnimationFrame(() =>
      document.getElementById(deck.trigger ?? "observatory-scenes")?.focus({ preventScroll: !fromExplore }),
    );
  };
  const closeLabel =
    navigation?.returnLabel ??
    (deck.trigger?.startsWith("event-story-")
      ? "Back to earthquake"
      : deck.trigger?.startsWith("archive-story-")
        ? "Back to archive"
        : scene === "night"
          ? "Back to After Dark"
          : scene === "depth"
            ? "Back to Below the Surface"
            : "Back to Observatory");
  return (
    <StorySession.Provider key={`${entry}:${deck.revision}`} value={deck.session}>
      {deck.preview && <PreviewArrival place={deck.preview} ready={!!deck.view} />}
      <Suspense
        fallback={
          <div className="observatory-sidebar replay-sidebar">
            <section className="observatory-intro" aria-label="Opening story">
              <StoryLoading>
                Opening {searchStories.find(({ id }) => id === entry)?.title ?? "story"}…
              </StoryLoading>
              <div className="observatory-actions">
                <button type="button" onClick={close}>
                  {closeLabel}
                </button>
              </div>
            </section>
          </div>
        }
      >
        {(entry === "tide" || entry === "swell") && deck.session.initial?.chapter === "oahu" ? (
          <OahuRecord
            id={entry}
            onView={deck.update}
            onClose={close}
            closeLabel={closeLabel}
            onMap={deck.setMap}
            map={deck.map}
          />
        ) : isHorizonStory(entry) ? (
          <Horizon
            onView={deck.update}
            onClose={close}
            closeLabel={closeLabel}
            map={deck.map}
            onMap={deck.setMap}
          />
        ) : isEarthStory(entry) ? (
          <EarthStory
            id={entry}
            readCamera={readCamera}
            restoreCamera={restoreCamera}
            map={deck.map}
            onMap={deck.setMap}
            onView={deck.update}
            onClose={close}
            closeLabel={closeLabel}
            city={city}
            onRadar={onRadar}
          />
        ) : entry === "orbit" ? (
          <OrbitalPass
            city={city}
            map={deck.map}
            readCamera={readCamera}
            restoreCamera={restoreCamera}
            onMap={deck.setMap}
            onView={deck.update}
            onClose={close}
            closeLabel={closeLabel}
          />
        ) : entry === "iceberg" ? (
          <IcebergDrift
            map={deck.map}
            readCamera={readCamera}
            restoreCamera={restoreCamera}
            onMap={deck.setMap}
            onView={deck.update}
            onClose={close}
            closeLabel={closeLabel}
          />
        ) : entry === "lights" ? (
          <LightsReturn
            readCamera={readCamera}
            restoreCamera={restoreCamera}
            map={deck.map}
            onMap={deck.setMap}
            onView={deck.update}
            onClose={close}
            closeLabel={closeLabel}
          />
        ) : entry === "shadow" ? (
          <ShadowChase
            city={city.city}
            onView={deck.update}
            onMap={deck.setMap}
            onClose={close}
            closeLabel={closeLabel}
          />
        ) : entry === "kilauea" ? (
          <KilaueaJourney
            map={deck.map}
            onView={deck.update}
            onMap={deck.setMap}
            onClose={close}
            closeLabel={closeLabel}
          />
        ) : isReplay(entry) ? (
          <RecordedReplay
            entry={entry}
            readCamera={readCamera}
            restoreCamera={restoreCamera}
            map={deck.map}
            onMap={deck.setMap}
            onView={deck.update}
            onClose={close}
            closeLabel={closeLabel}
          />
        ) : (
          <ObservationDeck deck={{ ...deck, entry }} closeLabel={closeLabel} onClose={close} />
        )}
      </Suspense>
    </StorySession.Provider>
  );
}
