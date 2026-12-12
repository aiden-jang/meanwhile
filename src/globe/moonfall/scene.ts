import {
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  LineSegments,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  type PerspectiveCamera,
  type Object3D,
  RingGeometry,
  Scene,
  SphereGeometry,
  type Material,
  type WebGLRenderer,
} from "three";
import { approachCamera, orbitEnd, radius as RADIUS, surveyAxes } from "./approach";
import { traverses, type loadLunarSurvey } from "../../sources/moonfall/apollo17";
import { roverRoutes } from "./routes";
import { lunarTerrain, lunarTexture } from "./terrain";

import { createValleyCamera, easeLunarMotion as ease } from "./valleyCamera";
import { createStopMarkers } from "./stopMarkers";

const FLIGHT_SECONDS = 6.4;
const ORBIT_END = FLIGHT_SECONDS * orbitEnd;
const VOID = new Color(0x081224);
const INSTRUMENT = new Color(0x08111a);
const PROJECTION_SECONDS = 0.64;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const limit = (t: number) => Math.min(1, Math.max(0, t));

function moonGlobe(image: HTMLImageElement) {
  const moon = new Mesh(
    new SphereGeometry(RADIUS, 96, 64),
    new MeshStandardMaterial({ map: lunarTexture(image) }),
  );
  moon.setRotationFromMatrix(surveyAxes);
  moon.position.set(0, -RADIUS, 0);
  return moon;
}

export type MoonfallView = ReturnType<typeof createMoonfall>;
export type MoonfallProgress = Pick<
  ReturnType<MoonfallView["read"]>,
  "eva" | "meters" | "station" | "mapped"
>;

export function createMoonfall(data: Awaited<ReturnType<typeof loadLunarSurvey>>, reduced: boolean) {
  const scene = new Scene();
  const approach = approachCamera();
  const previousColor = new Color();
  const surveyCamera = createValleyCamera();
  const placeStops = createStopMarkers();
  const space = new Group();
  const surface = new Group();
  const ambient = new HemisphereLight(0xd9dbed, 0x777785, 1.14);
  const light = new DirectionalLight(0xffeedc, 1.75);

  const terrain = lunarTerrain(data.elevations, data.terrain);
  const routes = roverRoutes(terrain.at);
  const site = new Mesh(
    new RingGeometry(25, 33, 48).rotateX(-Math.PI / 2),
    new MeshBasicMaterial({ color: 0xeed0a7 }),
  );
  site.position.y = 2;
  space.add(moonGlobe(data.moon), site);
  surface.add(terrain.object, routes.root);
  scene.add(space, surface, ambient, light);

  let flight = reduced ? FLIGHT_SECONDS : 0;
  let flying = !reduced;
  let paused = false;
  let skipMotion = reduced;
  let mapped = false;
  let projection = 0;
  let eva = 0;
  let distance = 0;
  let station: number | null = null;
  let playing = false;
  let disposed = false;
  let current = {
    phase: "",
    progress: 0,
    paused,
    flying,
    eva,
    meters: -1,
    station: null as number | null,
    playing,
    mapped,
    turning: false,
  };
  const listeners = new Set<() => void>();

  function update() {
    const phase = mapped
      ? "Taurus–Littrow landing map"
      : flight >= FLIGHT_SECONDS
        ? "Taurus–Littrow Valley"
        : flight >= ORBIT_END
          ? "Valley descent"
          : "Lunar approach";
    const progress = Math.round((flight / FLIGHT_SECONDS) * 1000);
    const meters = Math.round(distance * 1000);
    const turning = projection !== Number(mapped);
    if (
      current.phase === phase &&
      current.progress === progress &&
      current.paused === paused &&
      current.flying === flying &&
      current.eva === eva &&
      current.meters === meters &&
      current.station === station &&
      current.playing === playing &&
      current.mapped === mapped &&
      current.turning === turning
    )
      return;
    current = { phase, progress, paused, flying, eva, meters, station, playing, mapped, turning };
    for (const listener of listeners) listener();
  }
  update();

  function finishFlight() {
    flight = FLIGHT_SECONDS;
    flying = false;
    paused = false;
  }

  const headerCrop = new Matrix4();

  function frame(aspect: number) {
    const orbit = flight < ORBIT_END;
    space.visible = orbit;
    surface.visible = !orbit;
    if (orbit) {
      const t = flight / FLIGHT_SECONDS;
      const close = ease(limit((t - 0.5) / (orbitEnd - 0.5)));
      site.visible = t > 0.32;
      site.scale.setScalar(lerp(1, 0.14, close));
      light.position.set(-420, 1000, lerp(615, 140, close));
      ambient.intensity = 0.48;
      light.intensity = 3.65;
      scene.background = null;
      return approach(aspect, t);
    }
    const overhead = ease(projection);
    const relief = lerp(1, 0.02, overhead);
    surface.scale.y = relief;
    routes.set(eva, distance, station);
    light.position.set(-9 * (1 - overhead), lerp(3, 9, overhead), -4 * (1 - overhead));
    light.intensity = lerp(3.23, 0.83, overhead);
    ambient.intensity = lerp(1.2, 2.03, overhead);
    scene.background = INSTRUMENT;
    const t = limit((flight - ORBIT_END) / (FLIGHT_SECONDS - ORBIT_END));
    return surveyCamera(
      aspect,
      overhead,
      relief,
      t,
      station === null ? undefined : routes.stops(eva)[station],
      eva,
    );
  }

  return {
    read: () => current,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    step(dt: number, reduceMotion: boolean) {
      if (disposed) return false;
      skipMotion = reduceMotion;
      if (reduceMotion && flight < FLIGHT_SECONDS) {
        finishFlight();
        update();
      }
      if (flying && !paused) {
        flight = Math.min(FLIGHT_SECONDS, flight + dt);
        if (flight >= FLIGHT_SECONDS) finishFlight();
        update();
      }
      const projectionTarget = Number(mapped);
      if (projection !== projectionTarget) {
        const increment = dt / PROJECTION_SECONDS;
        projection = reduceMotion
          ? projectionTarget
          : mapped
            ? Math.min(1, projection + increment)
            : Math.max(0, projection - increment);
        update();
      }
      if (playing) {
        const { km } = traverses[eva]!;
        distance = Math.min(km, distance + (dt / 12) * km);
        playing = distance < km;
        update();
      }
      return (flying && !paused) || playing || current.turning;
    },
    render(renderer: WebGLRenderer, earthCamera: PerspectiveCamera, stars: Object3D, figures: Object3D) {
      if (disposed) return false;
      const view = frame(earthCamera.aspect);
      const crop = earthCamera.view;
      if (crop?.enabled && crop.height > crop.fullHeight) {
        // Keep the lunar survey in its original frame when the canvas extends under the header.
        const scale = crop.fullHeight / crop.height;
        view.projectionMatrix.premultiply(headerCrop.makeScale(1, scale, 1).setPosition(0, scale - 1, 0));
        view.projectionMatrixInverse.copy(view.projectionMatrix).invert();
      }
      if (space.visible) {
        // Reuse the sky at the departure time and clear only its depth before changing scale.
        const auto = renderer.autoClear;
        const alpha = renderer.getClearAlpha();
        renderer.getClearColor(previousColor);
        try {
          renderer.setClearColor(VOID, 1);
          renderer.autoClear = false;
          renderer.clear();
          renderer.render(stars, earthCamera);
          renderer.render(figures, earthCamera);
          renderer.clearDepth();
          renderer.render(scene, view);
        } finally {
          renderer.autoClear = auto;
          renderer.setClearColor(previousColor, alpha);
        }
      } else renderer.render(scene, view);
      if (!flying) placeStops(renderer.domElement, view, surface.matrixWorld, routes.stops(eva));
      return true;
    },
    project(next: boolean, instant = skipMotion) {
      finishFlight();
      mapped = next;
      if (instant) projection = Number(next);
      update();
    },
    select(index: number) {
      finishFlight();
      eva = index;
      distance = 0;
      station = null;
      playing = false;
      update();
    },
    seek(meters: number) {
      finishFlight();
      station = null;
      const { km } = traverses[eva]!;
      distance = meters >= Math.round(km * 1000) ? km : Math.max(0, meters / 1000);
      playing = false;
      update();
    },
    stopAt(index: number) {
      finishFlight();
      station = index;
      distance = traverses[eva]!.stations[index]!.distance;
      playing = false;
      update();
    },
    toggleRoute() {
      finishFlight();
      station = null;
      if (!playing && distance >= traverses[eva]!.km) distance = 0;
      playing = !playing;
      update();
    },
    toggleFlight() {
      if (!flying) return;
      paused = !paused;
      update();
    },
    scrubFlight(progress: number) {
      if (!flying) return;
      paused = true;
      flight = limit(progress / 1000) * FLIGHT_SECONDS;
      if (flight >= FLIGHT_SECONDS) finishFlight();
      update();
    },
    skip() {
      finishFlight();
      update();
    },
    replay() {
      mapped = false;
      projection = 0;
      flight = 0;
      flying = true;
      paused = false;
      playing = false;
      update();
    },
    dispose() {
      disposed = true;
      listeners.clear();
      const geometries = new Set<{ dispose(): void }>();
      const materials = new Set<Material>();
      scene.traverse((object) => {
        if (!(object instanceof Mesh || object instanceof LineSegments)) return;
        geometries.add(object.geometry);
        for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
          materials.add(material);
          if (material instanceof MeshStandardMaterial) material.map?.dispose();
        }
      });
      for (const resource of [...geometries, ...materials]) resource.dispose();
    },
  };
}
