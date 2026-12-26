import { PlateScene } from "./PlateScene";
import { RainCoastScene } from "./RainCoastScene";
import { rainArchiveId } from "./rainCoastRecord";
import { EpicExposure } from "./EpicExposure";
import { lazy } from "react";
import { SmokeCityMark } from "./SmokeScan";
import { LightningLocation } from "./LightningLocation";
import { SwellScene } from "./SwellScene";
import { DrifterScene } from "./DrifterScene";
import { WindLocation } from "./WindLocation";
import { StoryDeparture } from "./StoryDeparture";
import { SharedStory } from "./SharedStory";
import { StoryLoading } from "../StoryLoading";
import { ExperienceEnding } from "../journeys/ExperienceEnding";
import { FixedJourneyEnding } from "../journeys/FixedJourney";
import { useStoryNavigation } from "../journeys/StoryNavigation";
import { CoastWorldReading } from "../journeys/CoastWorldReading";
import { WaterSourceRecord } from "../journeys/WaterSourceRecord";
import { ConnectedJourney } from "../journeys/ConnectedJourney";
import { RiverWorldReading } from "./RiverReading";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useObservatoryEscape } from "../useObservatoryEscape";
import { observations, type ObservationId } from "./catalogue";
import { loadSource } from "./load";
import { TideGauge } from "./TideGauge";
import { ObservationPlayer } from "./ObservationPlayer";
import type { ObservationSource } from "./types";
import type { useObservationDeck } from "./useObservationDeck";
import { swellBuoys } from "./swellBuoys";
import { StoryDockProvider } from "./StoryDock";
import { StoryProjection } from "./StoryProjection";

import { ShareMoment, useStorySession } from "./StorySession";

type Deck = Omit<ReturnType<typeof useObservationDeck>, "entry"> & {
  entry: Exclude<ObservationId, "iceberg" | "orbit">;
};

const PacificBuoys = lazy(() => import("./PacificBuoys"));
type DeckProps = { deck: Deck; onClose: () => void; closeLabel: string };

export function ObservationDeck(props: DeckProps): JSX.Element {
  const route = useStoryNavigation()?.route;
  if (props.deck.entry === "tsunami" && !route)
    return (
      <PacificBuoys
        onView={props.deck.update}
        map={props.deck.map}
        onMap={props.deck.setMap}
        onClose={props.onClose}
        closeLabel={props.closeLabel}
      />
    );
  return <ObservationReader {...props} />;
}

function ObservationReader({ deck, onClose, closeLabel }: DeckProps): JSX.Element {
  const { initial } = useStorySession();
  const back = useRef<HTMLButtonElement>(null);
  const [loaded, setLoaded] = useState<{ id: ObservationId; source: ObservationSource | null } | null>(null);
  const [revision, retry] = useState(0);
  const [landed, setLanded] = useState(false);
  const arrive = useCallback(() => setLanded(true), []);
  const [buoy, setBuoy] = useState<string>(
    swellBuoys.find((b) => b.id === initial?.choice)?.id ?? swellBuoys[0].id,
  );
  const id = deck.entry;
  const journey = useStoryNavigation()?.route?.id;
  const cityArchive = id === "smoke" && !journey && initial?.choice === "new-york";
  const coastalRain =
    id === "rain" && (!!deck.view?.seekRain || (!deck.view && initial?.choice === rainArchiveId));
  const water = journey === "water-in-motion";
  const coast = journey === "reading-the-coast" && (id === "tsunami" || id === "tide");
  const wave = coast && id === "tsunami";
  const shareAfterReading = id === "river" || initial?.at === undefined;
  const showingForecast =
    water && id === "rain" && deck.shownSource === "atmospheric-river" && !!deck.view?.frame.paths?.length;
  const meta = observations[id];
  const title = meta.title;
  const picker = id === "swell" ? { value: buoy, select: setBuoy } : undefined;

  useLayoutEffect(() => back.current?.focus({ preventScroll: true }), [id]);
  useObservatoryEscape(onClose);
  const { update } = deck;
  const openFailed = loaded?.id === id && !loaded.source;
  useLayoutEffect(() => {
    if (showingForecast && openFailed) update(null, true);
  }, [showingForecast, openFailed, update]);

  useEffect(() => {
    let active = true;
    void loadSource[id]().then(
      (source) => {
        if (active) setLoaded({ id, source });
      },
      () => {
        if (active) setLoaded({ id, source: null });
      },
    );
    return () => {
      active = false;
    };
  }, [id, revision]);

  return (
    <section
      className={
        coast || id === "rain" || id === "river" || id === "drifter" || id === "smoke"
          ? "replay-region field-journey"
          : "replay-region"
      }
      aria-label={title}
      data-coast-observation={coast ? id : undefined}
    >
      <div
        className="observatory-stage replay-stage"
        data-stage="observation"
        role="group"
        aria-label={
          id === "epic"
            ? "DSCOVR photographs and ground track"
            : `${title} on the ${deck.map ? "map" : "globe"}`
        }
      >
        {id === "epic" && <EpicExposure view={deck.view} map={deck.map} onMap={deck.setMap} />}
        {id === "deep" && deck.view?.frame.plateTrack && deck.view.seekPlate && (
          <PlateScene track={deck.view.frame.plateTrack} at={deck.view.frame.at} seek={deck.view.seekPlate} />
        )}
        {coastalRain && <RainCoastScene at={deck.view?.frame.at} seek={deck.view?.seekRain} />}
        <StoryDeparture />
        {id === "swell" && deck.view?.frame.swellStation && deck.view.seekSwell && (
          <SwellScene
            station={deck.view.frame.swellStation}
            at={deck.view.frame.at}
            seek={deck.view.seekSwell}
          />
        )}
        {id === "drifter" && deck.view?.frame.driftLeg && deck.view.pickMarks && (
          <DrifterScene
            frame={deck.view.frame}
            leg={deck.view.frame.driftLeg}
            select={deck.view.pickMarks.select}
          />
        )}
        {id === "smoke" && <SmokeCityMark view={deck.view} opening={initial?.choice} />}
        {id === "lightning" && deck.view?.layerLocation && (
          <LightningLocation point={deck.view.layerLocation} frame={deck.view.frame} />
        )}
        {id === "wind" && deck.view?.layerLocation && (
          <WindLocation point={deck.view.layerLocation} frame={deck.view.frame} />
        )}
        {wave && <CoastWorldReading frame={deck.view?.frame} />}
        <div className="stage-corners" aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
        </div>
        {id !== "smoke" && id !== "epic" && (
          <div className="stage-ident">
            <span className="stage-rule" aria-hidden="true" />
            <span>
              {showingForecast
                ? "NOAA GFS forecast · opening Rainbelt"
                : wave
                  ? "2010 Chile tsunami"
                  : meta.source}
            </span>
          </div>
        )}
        {!deck.map && deck.view?.frame.tide && <TideGauge tide={deck.view.frame.tide} />}
        {id === "river" && (!water || landed) && <RiverWorldReading frame={deck.view?.frame} />}
        {id !== "smoke" && id !== "epic" && (
          <div className="stage-readout">
            {showingForecast
              ? "Forecast still on the map · water-vapor transport"
              : wave
                ? "NOAA ETOPO model · First arrivals"
                : coast
                  ? "Measured harbor levels"
                  : id === "rain"
                    ? "Satellite estimate · Precipitation rate"
                    : id === "river"
                      ? "Gauge readings · Discharge"
                      : `${deck.map ? "Map" : "Globe"} · ${meta.group}`}
          </div>
        )}
        {id !== "epic" && (
          <StoryProjection map={deck.map} onMap={deck.setMap}>
            {id === "swell" && (
              <div className="swell-buoys" role="group" aria-label="Pacific buoys">
                {swellBuoys.map(({ id, short, label }) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={buoy === id}
                    aria-label={`Show ${label} buoy`}
                    onClick={() => setBuoy(id)}
                  >
                    {short}
                  </button>
                ))}
              </div>
            )}
          </StoryProjection>
        )}
      </div>
      <div className="observatory-sidebar replay-sidebar">
        <StoryDockProvider>
          <div
            id="observatory-intro"
            className="observatory-intro observation-panel"
            tabIndex={-1}
            data-observation={deck.entry}
          >
            <div className="observation-heading">
              <h2>{title}</h2>
              <div className="observatory-actions">
                <button
                  className="reading-back"
                  type="button"
                  ref={back}
                  onClick={onClose}
                  aria-label={closeLabel}
                >
                  <span className="observation-back-full">{closeLabel}</span>
                  <span className="observation-back-compact">Back</span>
                </button>
              </div>
            </div>
            <p className="observation-note observation-introduction">
              {id === "wind" && deck.trigger === "open-layer-wind-story"
                ? "Follow the surface wind here through the forecast."
                : id === "lightning" && deck.trigger === "open-layer-lightning-story"
                  ? "Scrub the scans to see where flashes were detected nearby."
                  : cityArchive
                    ? "Five satellite images follow Canadian wildfire smoke across the Northeast from 6 to 8 June 2023."
                    : meta.description}
            </p>
            {id === "rain" && loaded?.id !== id && (
              <WaterSourceRecord id="rain" forecastVisible={showingForecast} />
            )}
            {!shareAfterReading && !water && <SharedStory />}
            <ConnectedJourney />
            {loaded?.id === id ? (
              loaded.source ? (
                <ObservationPlayer
                  key={id}
                  id={id}
                  source={loaded.source}
                  lightningPlace={id === "lightning" ? deck.view?.layerLocation : undefined}
                  layerScan={
                    id === "lightning" && deck.trigger === "open-layer-lightning-story"
                      ? deck.layerScan
                      : undefined
                  }
                  map={deck.map}
                  update={deck.update}
                  cityArchive={cityArchive}
                  showingForecast={showingForecast}
                  onArrival={id === "river" && water ? arrive : undefined}
                  {...(picker ? { picker } : {})}
                />
              ) : (
                <div className="observation-note" role="status">
                  <p>This view couldn’t open.</p>
                  <div className="observatory-actions">
                    <button type="button" onClick={() => retry((value) => value + 1)}>
                      Try again
                    </button>
                  </div>
                </div>
              )
            ) : (
              <StoryLoading>Opening {title}…</StoryLoading>
            )}
            {id === "river" && water && (
              <FixedJourneyEnding
                journey="water-in-motion"
                canRead
                ready
                title="Three ways to see water move"
                finishFocus=".related-stories summary"
              >
                <p>
                  Forecasts model moisture in the air. Satellites estimate rain. River gauges measure how much
                  water flows past a specific point.
                </p>
              </FixedJourneyEnding>
            )}
            {shareAfterReading && !water && <SharedStory />}
            <ShareMoment />
            <ExperienceEnding
              showSave={!coastalRain}
              showFinding={!coast}
              autoRevealFinding={id !== "deep" && id !== "epic" && !coastalRain}
              showLocation={id !== "river"}
            />
          </div>
        </StoryDockProvider>
      </div>
    </section>
  );
}
