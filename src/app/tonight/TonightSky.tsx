import { AfterDarkPicker } from "./AfterDarkPicker";
import { SkyInvitation } from "./SkyInvitation";
import type { CameraState } from "../../globe/controlsTypes";
import { ShareMoment } from "../observations/StorySession";
import { skyPosition, skyStoryMoment, type SkyPosition } from "./skyMoment";
import { ExperienceEnding } from "../journeys/ExperienceEnding";
import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { aimAt, localNight, moonsetBetween, skyBodies, type TonightView } from "../../geo/tonight";
import type { TonightPresentation } from "../../globe/scenePresentation";
import { skyOpening } from "./skyOpening";
import { nightfallPosition, skyLight } from "./nightfall";
import { useObservatoryEscape } from "../useObservatoryEscape";
import { useStoryNavigation } from "../journeys/StoryNavigation";
import { SkyWatch } from "./SkyWatch";
import { useSkyScrub } from "./useSkyScrub";
import { SkyTimeline } from "./SkyTimeline";
import { traceSkyBody } from "./traceSkyBody";
import { StoryDock } from "../observations/StoryDock";
import { SkyCityPicker, type SkyCityPreference } from "./SkyCityPicker";
import { MeteorNights } from "./MeteorNights";
import { useMeteorReturn } from "./useMeteorReturn";
import { SkyModeSwitch } from "./SkyModeSwitch";
import { SkyFocus, SkyObjects } from "./SkyObjects";
import { skyTargets } from "./skyTargets";
import { skyCities } from "./cities";
import { lunarFlight, MoonfallEntry, TonightMoonfall } from "./TonightMoonfall";
import { SkyEarthEntry, SkyEarthReading, SkyHeading, skyTimeFormats } from "./SkyEarthReading";
const MINUTE = 60_000;
export function TonightSky({
  view,
  onView,
  onJourney,
  onLocalSky,
  onMeteorEarth,
  onClose,
  preference,
  initialMode,
  fromPicker,
  returnSky,
  initialPosition,
  nightfall = false,
  orbit,
  onCityWeather,
  returnLabel,
  projection,
  camera,
  tabs,
}: {
  view: TonightPresentation | null;
  tabs?: ReactNode;
  onView: (next: TonightPresentation) => void;
  onJourney: (next: TonightPresentation) => void;
  onLocalSky: () => void;
  onMeteorEarth: (map: boolean) => void;
  onClose: () => void;
  preference: SkyCityPreference;
  initialMode: "sky" | "meteors" | "moonfall";
  fromPicker: boolean;
  returnSky?: TonightView | null | undefined;
  initialPosition: SkyPosition | undefined;
  nightfall?: boolean | undefined;
  orbit: boolean;
  onCityWeather: (city: SkyCityPreference["city"], at: number) => void;
  returnLabel: string;
  camera: { read: () => CameraState; restore: (camera: CameraState) => void };
  projection: { map: boolean; setMap: (map: boolean) => void };
}): JSX.Element {
  const back = useRef<HTMLButtonElement>(null);
  const [openedAt] = useState(() => Date.now());
  const [mode, setMode] = useState(initialMode === "moonfall" ? "sky" : initialMode);
  const [meteorDeparture, setMeteorDeparture] = useState<TonightView | null>(returnSky ?? null);
  const [started, setObserving] = useState(
    Boolean(initialPosition) && (!nightfall || !!initialPosition?.direct),
  );
  const [arrivalCity, setArrivalCity] = useState(() =>
    nightfall ? skyCities.find(({ name }) => name === initialPosition?.city) : undefined,
  );
  const city = arrivalCity ?? preference.city;
  const initial = useMemo(() => {
    if (mode === "sky" && returnSky?.city.name === city.name) return skyPosition(returnSky, false, false);
    return initialPosition?.city === city.name ? initialPosition : undefined;
  }, [mode, returnSky, city.name, initialPosition]);
  const navigation = useStoryNavigation();
  const guided = navigation?.route?.id === "above-earth";
  const entries = navigation?.library.saved;
  const night = useMemo(() => {
    const at = initial?.at ?? openedAt;
    const candidate = localNight(city, initial?.nightStart ?? at);
    return at < candidate.start && initial ? localNight(city, at - 12 * 3_600_000) : candidate;
  }, [city, openedAt, initial]);
  const format = useMemo(() => skyTimeFormats(city.zone), [city.zone]);
  const opening = useMemo(() => skyOpening(city, night, initial), [city, night, initial]);
  const current = view?.city.name === city.name ? view : opening;
  const { observing, range } = useSkyScrub(
    started || current.at !== opening.at || current.look !== opening.look,
  );
  const [departure, setDeparture] = useState(() =>
    view?.lunarDeparture
      ? { ...view.lunarDeparture, aim: view }
      : initialMode === "moonfall" || initial?.lunar
        ? lunarFlight(current, projection.map, projection.map || orbit ? camera.read() : undefined)
        : null,
  );
  const at = current.at;
  const moonset = useMemo(() => moonsetBetween(city, night.start, night.end), [city, night.start, night.end]);
  const kept = entries?.flatMap(({ id, position }) =>
    id === "sky" && position.sky?.city === city.name
      ? [Math.floor((position.sky.at - night.start) / MINUTE)]
      : [],
  );
  const { target } = skyTargets(current.bodies);
  function findBody(body: TonightView["bodies"][number]) {
    document.querySelector<HTMLDialogElement>(".sky-watch dialog[open]")?.close();
    setObserving(true);
    onLocalSky();
    onView(traceSkyBody(current, body, night));
  }
  function seek(at: number, trace = false) {
    const bodies = skyBodies(city, at);
    if (trace) {
      const target = bodies.find((body) => body.name === current.targetName) ?? bodies[0]!;
      const next = traceSkyBody({ ...current, at, bodies }, target, night);
      onView(target.altitude > 0 ? next : { ...next, look: current.look });
      return;
    }
    const followed =
      !projection.map &&
      !orbit &&
      current.nightTrail?.following &&
      bodies.find((body) => body.name === current.targetName);
    onView({
      ...current,
      at,
      bodies,
      look: followed && followed.altitude > 0 ? aimAt(followed) : current.look,
    });
    setObserving(true);
  }
  const sky = skyLight(city, at, night);
  useLayoutEffect(() => back.current?.focus({ preventScroll: true }), []);
  useLayoutEffect(() => {
    if (!departure && mode === "sky" && view?.city.name !== city.name) onView(opening);
  }, [view?.city.name, city.name, mode, opening, onView, departure]);
  const returnToSky = () => {
    if (!departure) return;
    if (initialMode === "moonfall") {
      onClose();
      return;
    }
    const { previous, camera: pose, map, scroll } = departure;
    onJourney(pose ? { ...previous, reference: pose } : previous);
    projection.setMap(map);
    if (pose) camera.restore(pose);
    setDeparture(null);
    requestAnimationFrame(() => {
      document.getElementById("observatory-intro")?.scrollTo(0, scroll);
      document.getElementById("open-moonfall")?.focus({ preventScroll: true });
    });
  };
  useLayoutEffect(() => {
    if (!departure) return;
    document.getElementById("moonfall-back")?.focus({ preventScroll: true });
    if (guided || fromPicker) onView(departure.aim);
  }, [departure, guided, fromPicker, onView]);
  const cityReference = mode === "sky" && !guided && !!initialPosition?.direct;
  const meteorEarth = mode === "meteors" && (projection.map || orbit);
  const meteorReturn = useMeteorReturn(current, onJourney, onLocalSky);
  const fromEarth = cityReference && (projection.map || orbit);
  const returnFromEarth = () => {
    onJourney(current);
    onLocalSky();
    requestAnimationFrame(() =>
      document.getElementById("see-observing-city")?.focus({ preventScroll: true }),
    );
  };
  useObservatoryEscape(
    departure ? returnToSky : meteorEarth ? meteorReturn.back : fromEarth ? returnFromEarth : onClose,
  );
  function approachMoon() {
    const flight = lunarFlight(current, projection.map, projection.map || orbit ? camera.read() : undefined);
    setDeparture(flight);
    onJourney(flight.aim);
    if (flight.map) projection.setMap(false);
  }

  if (departure)
    return (
      <TonightMoonfall
        aim={departure.aim}
        resume={initial?.lunar}
        view={view}
        onView={onView}
        label={initialMode === "moonfall" ? returnLabel : "Back to Tonight’s Sky"}
        onReturn={returnToSky}
        earthView={
          guided
            ? `${departure.previous.city.name} · ${format.local.format(departure.previous.at)}`
            : undefined
        }
      />
    );
  const title = mode === "sky" ? "Tonight’s Sky" : "Meteor Nights";
  const cinema =
    mode === "sky" && observing && !guided && !cityReference && !tabs && !projection.map && !orbit;
  const timeline = (
    <SkyTimeline
      range={range}
      at={at}
      night={night}
      format={format}
      kept={kept}
      onSeek={seek}
      compact={!!tabs}
      city={cinema ? city.name : undefined}
    />
  );
  const moonfallEntry = mode === "sky" && !guided && (
    <MoonfallEntry moonAboveHorizon={current.bodies[0]!.altitude > 0} open={approachMoon} />
  );
  if (fromEarth)
    return (
      <SkyEarthReading
        city={city}
        timeline={timeline}
        moonfall={moonfallEntry}
        onBack={returnFromEarth}
        onWeather={() => onCityWeather(city, at)}
      />
    );
  const objects = (
    <SkyObjects
      current={current}
      sky={sky}
      onFind={findBody}
      moonset={
        moonset === null
          ? undefined
          : `${at < moonset ? "Sets at" : "Set at"} ${format.clock.format(moonset)}`
      }
    />
  );
  const cityControls = (
    <>
      <SkyCityPicker
        city={city.name}
        select={(name) => {
          setArrivalCity(undefined);
          preference.select(name);
        }}
      />
      {cityReference && (
        <SkyEarthEntry
          city={city}
          open={() => {
            onJourney(current);
            projection.setMap(true);
          }}
        />
      )}
    </>
  );
  const share = (
    <ShareMoment
      current={() =>
        skyStoryMoment("sky", {
          ...skyPosition(current, projection.map, orbit),
          ...(projection.map || orbit ? { reference: camera.read() } : {}),
        })
      }
    />
  );
  const picker = mode === "sky" && navigation && (
    <AfterDarkPicker view={current} navigation={navigation} clock={format.clock} />
  );
  const modeSwitch = !meteorEarth && !(mode === "meteors" && fromPicker) && (
    <SkyModeSwitch
      mode={mode}
      sky={() => {
        onView(meteorDeparture?.city.name === city.name ? meteorDeparture : opening);
        setMode("sky");
        setObserving(true);
      }}
      meteors={() => {
        setMeteorDeparture(current);
        setMode("meteors");
      }}
    />
  );
  if (cinema)
    return (
      <SkyWatch
        current={current}
        back={back}
        label={returnLabel}
        close={onClose}
        city={cityControls}
        picker={picker}
        moonfall={moonfallEntry}
        timeline={timeline}
      >
        {objects}
        {modeSwitch}
        {share}
      </SkyWatch>
    );
  const heading = (
    <SkyHeading
      title={meteorEarth ? "Under the radiant" : title}
      label={meteorEarth ? `Back to ${city.name} sky` : returnLabel}
      back={back}
      picker={picker}
      onBack={meteorEarth ? meteorReturn.back : onClose}
      detail={mode === "sky" && (!!tabs || (observing && !guided))}
    />
  );
  if (
    (tabs || (initialPosition?.direct && returnLabel === `Back to ${initialPosition.city}`)) &&
    mode === "sky"
  )
    return (
      <>
        {heading}
        <SkyFocus
          current={current}
          onSelect={(targetName) => onView({ ...current, targetName, nightTrail: undefined })}
          onFind={findBody}
          moonfall={
            <button type="button" id="open-moonfall" onClick={approachMoon}>
              Moonfall
            </button>
          }
        />
        {timeline}
        <div className="entry-sky-city">{cityControls}</div>
        {tabs}
        <button
          type="button"
          className="reading-back"
          id="follow-nightfall"
          onClick={() => navigation?.openNightfall(nightfallPosition(Date.now(), city), "follow-nightfall")}
        >
          Follow nightfall
        </button>
        <details className="scene-entry-details">
          <summary>Sky details</summary>
          {objects}
          {share}
        </details>
      </>
    );
  return (
    <>
      {heading}
      {mode === "sky" && !observing && !guided && (
        <SkyInvitation
          arrivalCity={!!arrivalCity}
          city={city.name}
          at={at}
          time={format.local.format(at)}
          target={target}
          onFind={() => {
            if (target) findBody(target);
          }}
          onChange={() => setObserving(true)}
        />
      )}
      {!meteorEarth && cityControls}
      {moonfallEntry}
      {mode === "meteors" ? (
        <MeteorNights
          earth={meteorEarth}
          onEarth={() => {
            meteorReturn.leave();
            onMeteorEarth(navigation?.returnView?.flat ?? false);
            requestAnimationFrame(() => back.current?.focus({ preventScroll: true }));
          }}
          city={city}
          view={view}
          initialPosition={initialMode === "meteors" ? initial : undefined}
          initialLook={
            !fromPicker && meteorDeparture?.city.name === city.name ? meteorDeparture.look : initial?.look
          }
          onView={onView}
        />
      ) : (
        <>
          <StoryDock label="Tonight’s Sky time" deferOnShortPhone={!observing && !guided}>
            {timeline}
          </StoryDock>
          {objects}
        </>
      )}
      {modeSwitch}
      {mode === "sky" && observing && share}
      {!meteorEarth && <ExperienceEnding id={mode} />}
    </>
  );
}
