import { frameHeldAurora } from "./auroraFlight";
import type { Group, PerspectiveCamera, WebGLRenderer } from "three";
import type { AuroraRun } from "../sources/auroraRoute";
import { isGlobalRadar, type RadarView } from "../app/radar/radarCamera";
import type { LayerEmphasis } from "../app/weatherLayers";
import type { Controls } from "./controlsTypes";
import type { createSurfaceLayers } from "./surfaceLayers";
import { createAuroraVeil } from "./auroraVeil";
import { createRadarReveal } from "./radarReveal";
import { createRadarSurface } from "./radarSurface";
import { createLocalSkyLight } from "./localSkyLight";
import { createFloatPresentation } from "./floatPresentation";
import { hasMoonNight, type TonightPresentation } from "./skyPresentation";
import { createShadowChase } from "./shadowChase";
import { positionObservationAnchors } from "./observationAnchors";
import { createObservationArrival } from "./observationArrival";
import { createObservationLayer } from "./observationLayer";
import { projectSurvey } from "./surveyProjection";
import type { ObservationView } from "../app/observations/types";
import { createOrbitalFraming } from "./orbitalFraming";
import type { createLayerEmphasis } from "./layerEmphasis";
import { createObservationPicking } from "./observationPicking";
import { createFijiSectionCamera } from "./fijiSectionCamera";
import { createDaylineLabel } from "./daylineLabel";
import { createHawaiiRelief } from "./hawaiiRelief";
import { createSurveyZoom } from "./surveyZoom";
import { isLocalView, liveLayerView, type GlobePresentation, type PassageOptics } from "./presentationMode";
import { presentGeography, type SurfaceGeography } from "./presentationGeography";
export { isLocalView, isRecordedFlight, isShadowChase } from "./presentationMode";
export type { GlobePresentation, PassageOptics } from "./presentationMode";
export type { LunarDeparture, TonightPresentation } from "./skyPresentation";
export function createPresentation(
  spin: Group,
  catalogue: Group,
  controls: Controls,
  lights: ReturnType<typeof createSurfaceLayers>,
  dayline: { value: number },
  canvas: HTMLCanvasElement,
  emphasis: ReturnType<typeof createLayerEmphasis>,
  wake: () => void,
) {
  let showDayline = false;
  let planetarium = false;
  let skyCamera: ReturnType<Controls["state"]> | undefined;
  let skyView: TonightPresentation | null = null;
  let localLight: ReturnType<typeof createLocalSkyLight> | undefined;
  let forecastReading = false;
  let veil: ReturnType<typeof createAuroraVeil> | undefined;
  let held: AuroraRun | null = null;
  let oval: AuroraRun["route"] | null = null;
  let radar: ReturnType<typeof createRadarSurface> | undefined;
  let stormKey: string | undefined;
  let stormArrival = 0;
  let activeObservation: ObservationView | null = null;
  let observationCrossing: string | undefined;
  let radarTarget: RadarView["target"] | undefined;
  let returnCamera: ReturnType<Controls["state"]> | undefined;
  const projection = { value: 0 };
  const islands = createHawaiiRelief(canvas, controls, spin, projection);
  const lens = createSurveyZoom();
  const optics: PassageOptics = { magnification: 1, releaseSurvey: lens.release };
  let framed = false;
  const fiji = createFijiSectionCamera(canvas, controls);
  const arrival = createObservationArrival(controls, canvas);
  const radarReveal = createRadarReveal(controls, canvas);
  let observations: ReturnType<typeof createObservationLayer> | undefined;
  function observationLayer() {
    if (observations) return observations;
    observations = createObservationLayer(projection);
    spin.add(observations.object);
    return observations;
  }
  let dive: ReturnType<typeof createFloatPresentation> | undefined;
  let shadow: ReturnType<typeof createShadowChase> | undefined;
  let chase: ObservationView["shadow"];
  let comparisonFrame: ObservationView["comparisonFrame"];
  let registeredFrame: ObservationView["comparisonFrame"];
  let replay: ObservationView["follow"];
  let holdingGeography = false;
  let replayBank = 0;
  let replayPitch = 0;
  const orbital = createOrbitalFraming();
  const picking = createObservationPicking(canvas, controls);
  const placeDayline = createDaylineLabel(canvas, controls, lights.sun);
  let orbitalMoon = false;
  let overviewRadar = false;
  let radarDeparting = false;
  let liveFocus: LayerEmphasis | null = null;
  function step(dt: number, reduced: boolean, elapsed = dt, cameraMoving = true) {
    const live = optics.liveWeight ?? 1;
    dayline.value = showDayline ? lights.reveal.value * live : 0;
    veil?.trace(controls.auroraSweep());
    const camera = controls.state();
    radar?.setCamera(camera, cameraMoving);
    const detail = Math.max(0, Math.min(1, (camera.zoom - 1) / 1.7));
    const revealingRadar = radarReveal.step(elapsed, reduced);
    const focusingLayers = emphasis.step(liveFocus, dt, reduced, live, forecastReading ? detail : 0);
    const radarArriving = radar?.step(
      dt,
      reduced,
      (overviewRadar ? (0.7 + 0.3 * detail) * emphasis.radar() : 1) * live,
      radarDeparting,
    );
    const diving = dive?.step(dt, reduced, elapsed);
    const lunar = skyView?.moonfall?.step(dt, reduced);
    const approaching = arrival.step(dt, reduced);
    stormArrival = cameraMoving && !reduced ? Math.max(0, stormArrival - elapsed) : 0;
    const overlayWeight = (activeObservation ? 1 : emphasis.weather()) * live;
    const tracing =
      observations?.step(stormArrival ? 0 : dt, reduced, overlayWeight, elapsed, controls.state().zoom) ??
      false;
    const orbiting = orbital.step(dt, reduced);
    const zooming = lens.step(dt, elapsed, reduced, arrival.ready(), holdingGeography);
    const guided = controls.guidance.following();
    const bank = guided && !reduced && controls.morph() === 0 ? (replay?.bank ?? radarReveal.bank()) : 0;
    const pitch = guided && replay && !reduced && controls.morph() === 0 ? (replay.pitch ?? 0) : 0;
    const easing = Math.abs(bank - replayBank) + Math.abs(pitch - replayPitch) > 0.0005;
    const rotate = replayBank !== bank || replayPitch !== pitch;
    if (rotate) {
      const gain = easing && !reduced ? -Math.expm1(-8 * dt) : 1;
      replayBank += (bank - replayBank) * gain;
      replayPitch += (pitch - replayPitch) * gain;
      controls.setReplayAngle(replayBank, replayPitch);
    }
    let following = false;
    const destination = replay ?? chase?.pose;
    if (guided && destination && !reduced && arrival.ready()) {
      const current = controls.state();
      const { lon, lat, zoom } = destination;
      const turn = ((((lon - current.lon) % 360) + 540) % 360) - 180;
      if (Math.abs(turn) + Math.abs(lat - current.lat) + Math.abs(zoom - current.zoom) > 0.003) {
        const gain = -Math.expm1(-7 * dt);
        controls.setView({
          lon: current.lon + turn * gain,
          lat: current.lat + (lat - current.lat) * gain,
          zoom: current.zoom + (zoom - current.zoom) * gain,
        });
        following = true;
      }
    }
    if (rotate && !following) controls.apply();
    if (
      comparisonFrame &&
      registeredFrame !== comparisonFrame &&
      controls.morph() === Number(comparisonFrame.map) &&
      arrival.ready() &&
      lens.ready() &&
      (!guided || (!cameraMoving && !following && !easing))
    ) {
      registeredFrame = comparisonFrame;
      comparisonFrame.onReady();
    }
    return (
      fiji.moving() ||
      zooming ||
      focusingLayers ||
      revealingRadar ||
      radarArriving ||
      easing ||
      following ||
      tracing ||
      orbiting ||
      !!diving ||
      !!lunar ||
      approaching
    );
  }
  function set(mode: GlobePresentation, geography: SurfaceGeography, cutawayCamera = false) {
    const mapLayers = liveLayerView(mode);
    forecastReading = !!mapLayers && !mapLayers.base && mapLayers.reading === "aurora";
    if (mapLayers) mode = mapLayers.base ?? null;
    if (mode === "landing") mode = "dayline";
    if (mode === "planetarium" && !planetarium) skyCamera = returnCamera ?? controls.state();
    const local = isLocalView(mode) ? mode : null;
    const observation = local?.kind === "observation" ? local : null;
    const hold = observation?.holdGeography === true;
    controls.setLocalSurveyProjection(observation?.localSurveyProjection === true);
    controls.setLayerProjection(!!(observation?.layerLocation || (mapLayers && !mode && !cutawayCamera)));
    if (hold && !holdingGeography) controls.setView(controls.state());
    const nextStorm = mapLayers?.storm?.cameraKey;
    if (nextStorm !== stormKey) {
      stormKey = nextStorm;
      stormArrival = nextStorm ? 1.4 : 0;
    }
    picking.set(observation ?? mapLayers?.storm ?? null);
    const weather = local?.kind === "radar" ? local : null;
    const float = local?.kind === "float-dive" ? local : null;
    const overflight = mode && typeof mode === "object" && "route" in mode ? mode : null;
    const route = overflight?.route ?? null;
    const previousSky = skyView;
    skyView = local?.kind === "tonight" ? local : (observation?.sky ?? null);
    if (skyView?.reference && (!previousSky?.reference || previousSky.city !== skyView.city))
      controls.flyTo(skyView.reference.lon, skyView.reference.lat, skyView.reference.zoom);
    const sweep = mode === null ? mapLayers?.radar?.reveal : undefined;
    controls.guidance.configure(
      skyView
        ? null
        : observation
          ? (observation.cameraKey ?? "observation")
          : weather
            ? `radar:${weather.region}`
            : (float ?? sweep ?? (route ? "aurora" : mode === "planetarium" ? mode : null)),
      () => {
        if (observation) {
          const pose = observation.follow ?? observation.shadow?.pose ?? observation.target;
          orbital.set(observation.frame.orbit);
          if (!hold) controls.flyTo(pose.lon, pose.lat, pose.zoom);
        } else if (weather) {
          controls.flyTo(weather.target.lon, weather.target.lat, weather.target.zoom);
        } else if (float) {
          controls.flyTo(float.target.lon, float.target.lat, float.target.zoom);
        } else if (route) controls.setOverflight(route.focus);
        else if (mode === "planetarium") {
          if (skyCamera) controls.flyTo(skyCamera.lon, skyCamera.lat, skyCamera.zoom);
          controls.setPlanetarium(true);
        }
      },
      !!observation?.follow || !!observation?.shadow || !!float || !!route,
    );
    const guided = controls.guidance.following();
    const returningFromArchive = arrival.set(observation);
    comparisonFrame = observation?.comparisonFrame;
    if (!comparisonFrame) registeredFrame = undefined;
    lens.set(observation, activeObservation);
    replay = observation?.follow;
    if (skyView || guided || !observation?.frame.orbit)
      orbital.set(skyView ? undefined : observation?.frame.orbit);
    orbitalMoon = !!observation?.frame.orbit?.eclipse;
    if (planetarium !== (mode === "planetarium")) controls.setPlanetarium(mode === "planetarium");
    planetarium = mode === "planetarium";
    if (route !== oval && (guided || !route)) controls.setOverflight(route?.focus ?? null);
    const heldRun = overflight?.held ? overflight : null;
    if (heldRun !== held) frameHeldAurora(controls, heldRun, held);
    held = heldRun;
    if (skyView && !localLight) {
      localLight = createLocalSkyLight(lights.sun, controls.localSky.up, canvas);
      spin.add(localLight.object);
    }
    if (localLight)
      controls.setLocalSky(skyView?.earthReference ? null : skyView, planetarium && !returningFromArchive);
    if (mode === "dayline" && !showDayline) lights.begin();
    showDayline = mode === "dayline";
    if (route && !veil) {
      veil = createAuroraVeil(lights.sun);
      spin.add(veil.object);
    }
    if (oval !== route) veil?.set(route);
    oval = route;

    if (float && !dive) {
      dive = createFloatPresentation(controls, canvas);
      spin.add(dive.object);
    }
    dive?.set(float, mode === "dayline", mode === "dayline" || mode === null);
    const overlay =
      observation ??
      mapLayers?.storm ??
      mapLayers?.observation ??
      (weather?.lightning
        ? { kind: "observation" as const, frame: weather.lightning, image: null, target: weather.target }
        : null);
    (overlay ? observationLayer() : observations)?.set(overlay);
    canvas.toggleAttribute("data-observation-curtain", !!overlay?.curtain);
    if (!overlay?.curtain) canvas.removeAttribute("data-curtain-folding");
    chase = observation?.shadow;
    if (chase && observation && !shadow) {
      shadow = createShadowChase(projection);
      spin.add(shadow.object);
    }
    if (shadow) {
      shadow.object.visible = !!chase;
      if (chase && observation) shadow.set(observation.frame.at, chase.point, chase.locator);
    }
    presentGeography(geography, observation);
    catalogue.visible = local === null;
    if (weather) {
      returnCamera ??= controls.state();
      const { target } = weather;
      if (guided && target !== radarTarget) controls.flyTo(target.lon, target.lat, target.zoom);
    } else if (observation) {
      returnCamera ??= controls.state();
      const { target } = observation;
      if (
        !hold &&
        guided &&
        (holdingGeography || target !== activeObservation?.target) &&
        observation.sky?.sunCover === undefined
      ) {
        const crossing = observation.crossing === true && observationCrossing !== observation.cameraKey;
        if (crossing) observationCrossing = observation.cameraKey;
        controls.flyTo(target.lon, target.lat, target.zoom, crossing);
      }
      if (!observation.crossing && observation.arrive) observationCrossing = undefined;
    } else if (returnCamera) {
      if (
        !cutawayCamera &&
        (mode === "dayline" ||
          mode === null ||
          mapLayers ||
          ((returningFromArchive || activeObservation) && mode === "planetarium"))
      )
        controls.flyTo(returnCamera.lon, returnCamera.lat, returnCamera.zoom);
      returnCamera = undefined;
    }
    radarReveal.set(sweep);
    holdingGeography = hold;
    activeObservation = observation;
    radarTarget = weather?.target;
    const radarFrame = weather ?? mapLayers?.radar;
    liveFocus =
      mapLayers?.emphasis === "catalogue" ||
      (mode === null && (mapLayers?.emphasis !== "radar" || radarFrame?.image))
        ? (mapLayers?.emphasis ?? null)
        : null;
    overviewRadar = !weather && !!mapLayers?.radar;
    radarDeparting = weather?.departing === true;
    if (radarFrame && !radar) {
      radar = createRadarSurface(projection, radarReveal.uniforms, { canvas, wake });
      spin.add(radar.object);
    }
    radar?.setImage(radarFrame?.image ?? null, isGlobalRadar(radarFrame?.region), radarFrame?.detailScan);
    dayline.value = showDayline ? lights.reveal.value : 0;
  }
  return {
    optics,
    prepareRaster: (...params: Parameters<ReturnType<typeof createObservationLayer>["prepareRaster"]>) =>
      observationLayer().prepareRaster(...params),
    set,
    step,
    foldCurtain(complete: () => void) {
      const started = observations?.foldCurtain(() => {
        canvas.removeAttribute("data-curtain-folding");
        complete();
      });
      if (started) canvas.setAttribute("data-curtain-folding", "");
      return !!started;
    },
    acceptsLivePicks: () => liveFocus !== "catalogue",
    shadows: () => !!chase,
    orbitalMoon: () => orbitalMoon,
    localMoon: () =>
      hasMoonNight(skyView)
        ? controls.localSky.amount() * Math.min(13, 3600 / Math.max(1, canvas.clientHeight))
        : 0,
    renderMoon(renderer: WebGLRenderer, camera: PerspectiveCamera) {
      return skyView?.moonfall?.render(renderer, camera) ?? false;
    },
    skyOpacity(camera: PerspectiveCamera, section?: { value: number }) {
      if (framed) {
        controls.apply();
        camera.updateProjectionMatrix();
      }
      fiji.reset(camera);
      projection.value = controls.morph();
      veil?.opacity(Math.max(0, 1 - 2 * projection.value));
      const zoom =
        lens.magnification(projection.value, camera.aspect) *
        orbital.magnification(controls.magnification(), projection.value) *
        optics.magnification;
      if (camera.zoom !== zoom) {
        camera.zoom = zoom;
        camera.updateProjectionMatrix();
      }
      orbital.apply(
        camera,
        projection.value,
        controls.apply,
        (activeObservation?.target.zoom ?? 1) / controls.state().zoom,
      );
      fiji.apply(camera, section);
      framed = !!optics.frame;
      optics.frame?.(camera, canvas);
      if (observations) observations.positionReadings(canvas, controls, camera);
      else projectSurvey(canvas, camera, controls, undefined, 0, 0);
      positionObservationAnchors(canvas, controls, !!activeObservation || !!skyView || planetarium);
      islands.draw(activeObservation?.target, zoom, activeObservation?.cameraKey === "oahu");
      placeDayline(dayline.value);
      dive?.size();
      const amount = controls.localSky.amount() * (1 - projection.value);
      lights.apply(amount);
      return (
        localLight?.draw(
          camera,
          amount,
          projection.value === 0 && amount === 1 && controls.localSky.ready() ? skyView : null,
        ) ?? 1
      );
    },
    dispose() {
      lens.dispose();
      islands.dispose();
      radar?.setImage(null);
      observations?.dispose();
      shadow?.object.removeFromParent();
      shadow?.dispose();
      dive?.dispose();
      picking.dispose();
    },
  };
}
