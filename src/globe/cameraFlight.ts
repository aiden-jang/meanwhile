import { spanDeg } from "../geo/sphere";
import { LAT_LIMIT } from "./framing";

export interface CameraPose {
  lon: number;
  lat: number;
  zoom: number;
}
export interface CameraTarget extends CameraPose {
  arc?: { span: number; pull: number; fromZoom: number };
  intro?: { elapsed: number; from: CameraPose };
  crossing?: { elapsed: number; from: CameraPose };
  event?: {
    elapsed: number;
    from: CameraPose;
    duration: number;
    turn: number;
    overview: number;
    reach: number;
  };
}
const INTRO_SECONDS = 2.2;
const clamp = (n: number): number => Math.max(0, Math.min(1, n));

export function cameraDestination(from: CameraPose, to: CameraPose, route: boolean | "event"): CameraTarget {
  const span = spanDeg(from.lon, from.lat, to.lon, to.lat);
  if (route === "event") {
    const delta = to.lon - from.lon;
    const turn = delta - 360 * Math.round(delta / 360);
    const distance = Math.max(span, Math.abs(turn) * 0.5);
    const duration =
      0.32 + 0.85 * Math.sqrt(clamp(distance / 145)) + 0.1 * clamp(Math.abs(Math.log2(to.zoom / from.zoom)));
    const reach = clamp((distance - 15) / 75);
    const overview = Math.min(from.zoom, to.zoom, Math.max(0.9, 75 / Math.max(1, distance)));
    return { ...to, event: { elapsed: 0, from, duration, turn, overview, reach } };
  }
  if (route && span >= 24) return { ...to, crossing: { elapsed: 0, from } };
  const pull = 0.45 * clamp((span - 25) / (110 - 25));
  return pull > 0 ? { ...to, arc: { span, pull, fromZoom: from.zoom } } : to;
}

// The widest view straddles the fastest part of a long turn. Local selections zoom directly.
export function eventPose(to: CameraTarget, dt: number, clampZoom: (z: number) => number): CameraPose {
  const event = to.event!;
  const { from, duration, turn, overview, reach } = event;
  event.elapsed = Math.min(duration, event.elapsed + dt);
  const t = event.elapsed / duration;
  if (t >= 1) return { lon: to.lon, lat: to.lat, zoom: to.zoom };
  const ease = (n: number) => n * n * (3 - 2 * n);
  const along = ease(t);
  const out = ease(clamp(t / (1 - 0.5 * reach)));
  const into = ease(clamp((t - 0.4 * reach) / (1 - 0.4 * reach)));
  return {
    lon: from.lon + turn * along,
    lat: from.lat + (to.lat - from.lat) * along,
    zoom: clampZoom(overview * (from.zoom / overview) ** (1 - out) * (to.zoom / overview) ** into),
  };
}

export function entranceFrom(to: CameraPose): CameraPose {
  return {
    lon: to.lon - 68,
    lat: Math.max(-LAT_LIMIT, Math.min(LAT_LIMIT, to.lat - 18)),
    zoom: Math.min(3, Math.max(to.zoom, to.zoom * 2.1)),
  };
}

export function entrancePose(to: CameraTarget, dt: number): CameraPose {
  const intro = to.intro!;
  intro.elapsed = Math.min(INTRO_SECONDS, intro.elapsed + dt);
  const t = intro.elapsed / INTRO_SECONDS;
  const ease = t * t * (3 - 2 * t);
  return {
    lon: intro.from.lon + (to.lon - intro.from.lon) * ease,
    lat: intro.from.lat + (to.lat - intro.from.lat) * ease,
    zoom: intro.from.zoom + (to.zoom - intro.from.zoom) * ease,
  };
}

const CROSSING_SECONDS = 1.9;

export function crossingPose(to: CameraTarget, dt: number): CameraPose {
  const crossing = to.crossing!;
  crossing.elapsed = Math.min(CROSSING_SECONDS, crossing.elapsed + dt);
  const t = crossing.elapsed / CROSSING_SECONDS;
  if (t >= 1) return { lon: to.lon, lat: to.lat, zoom: to.zoom };
  const smooth = (n: number) => n * n * (3 - 2 * n);
  const along = smooth(clamp((t - 0.14) / 0.72));
  const from = crossing.from;
  let turn = to.lon - from.lon;
  turn -= Math.round(turn / 360) * 360;
  const overview = Math.min(0.85, from.zoom, to.zoom);
  const zoom =
    t < 0.38
      ? from.zoom + (overview - from.zoom) * smooth(t / 0.38)
      : overview + (to.zoom - overview) * smooth(clamp((t - 0.59) / 0.41));
  return {
    lon: from.lon + turn * along,
    lat: from.lat + (to.lat - from.lat) * along,
    zoom,
  };
}

export function crossingDone(to: CameraTarget): boolean {
  return !!to.crossing && to.crossing.elapsed >= CROSSING_SECONDS;
}

export function cameraRigTarget(to: CameraTarget | null, at: CameraPose): { bank: number; lift: number } {
  if (to?.intro) {
    const t = clamp(to.intro.elapsed / INTRO_SECONDS);
    const fade = 1 - t * t * (3 - 2 * t);
    return { bank: fade ? -0.15 * fade : 0, lift: 0.9 * fade ** 1.5 };
  }
  if (to?.event) {
    const { turn, elapsed, duration, reach } = to.event;
    const bank = Math.max(-1, Math.min(1, turn / 90)) * 0.065 * reach;
    return { bank: bank * Math.sin((Math.PI * elapsed) / duration) ** 2, lift: 0 };
  }
  if (!to?.arc) return { bank: 0, lift: 0 };
  const progress = clamp(1 - spanDeg(at.lon, at.lat, to.lon, to.lat) / to.arc.span);
  let turn = to.lon - at.lon;
  turn -= Math.round(turn / 360) * 360;
  return { bank: Math.sign(turn) * Math.sin(Math.PI * progress) * 0.085, lift: 0 };
}

export function entranceDone(to: CameraTarget): boolean {
  return !!to.intro && to.intro.elapsed >= INTRO_SECONDS;
}

// Exact critical damping keeps the same path when frame intervals vary during a flight.
export function advanceCameraSpring(
  at: CameraPose,
  velocity: CameraPose,
  to: CameraTarget,
  dt: number,
  clampZoom: (z: number) => number,
): boolean {
  const rate = 10;
  const decay = Math.exp(-rate * dt);
  const travel = 1 - (1 + rate * dt) * decay;
  const drift = dt * decay;
  const pull = rate * rate * drift;
  const retain = (1 - rate * dt) * decay;
  const destination = to.lon - 360 * Math.round((to.lon - at.lon) / 360);
  const lonGap = destination - at.lon;
  const latGap = to.lat - at.lat;
  at.lon += lonGap * travel + velocity.lon * drift;
  at.lat += latGap * travel + velocity.lat * drift;
  velocity.lon = lonGap * pull + velocity.lon * retain;
  velocity.lat = latGap * pull + velocity.lat * retain;
  if (to.arc) {
    const { span, pull, fromZoom } = to.arc;
    const progress = clamp(1 - spanDeg(at.lon, at.lat, to.lon, to.lat) / span);
    at.zoom = clampZoom(
      (fromZoom + (to.zoom - fromZoom) * progress) / (1 + pull * Math.sin(Math.PI * progress)),
    );
    velocity.zoom = 0;
  } else {
    const zoomGap = to.zoom - at.zoom;
    at.zoom += zoomGap * travel + velocity.zoom * drift;
    velocity.zoom = zoomGap * pull + velocity.zoom * retain;
  }
  // At close range a fixed angular tolerance would snap the surface several pixels on arrival.
  const tolerance = 0.05 / Math.max(1, to.zoom * to.zoom);
  if (
    Math.abs(destination - at.lon) >= tolerance ||
    Math.abs(to.lat - at.lat) >= tolerance ||
    (!to.arc && Math.abs(to.zoom - at.zoom) >= 0.001) ||
    Math.abs(velocity.lon) >= 0.5 ||
    Math.abs(velocity.lat) >= 0.5
  )
    return true;
  at.lon = to.lon;
  at.lat = to.lat;
  at.zoom = to.zoom;
  velocity.lon = velocity.lat = velocity.zoom = 0;
  return false;
}
