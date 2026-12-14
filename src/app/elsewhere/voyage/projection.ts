import { sceneProgress } from "../../film/filmTime";

type Direction = [number, number, number];
type Point = [number, number];

const radians = Math.PI / 180;
export const center = 600;
export const radius = 544;

// Each plate has a fixed camera. Positive y points down and positive z faces the observer.
function camera(longitude: number, latitude: number) {
  const pitch = latitude * radians;
  return (lon: number, lat: number): Direction => {
    const yaw = (lon - longitude) * radians,
      angle = lat * radians;
    const ahead = Math.cos(yaw) * Math.cos(angle);
    return [
      Math.sin(yaw) * Math.cos(angle),
      Math.sin(pitch) * ahead - Math.cos(pitch) * Math.sin(angle),
      Math.cos(pitch) * ahead + Math.sin(pitch) * Math.sin(angle),
    ];
  };
}

const atlantic = camera(-47, 30);
const arctic = camera(-154, 68);
const newYork: Point = [-74.006, 40.713];
const origin = arctic(...newYork),
  destination = arctic(139.69, 35.68);
const angle = Math.acos(origin.reduce((value, point, index) => value + point * destination[index], 0));
const distanceKm = angle * 6371;
function project([x, y]: Direction): Point {
  return [center + radius * x, center + radius * y];
}

export const atlanticCities = {
  newYork: project(atlantic(...newYork)),
  london: project(atlantic(-0.125, 51.51)),
};
export function route(fraction: number, lifted = true): Point {
  const p = sceneProgress(fraction);
  const a = Math.sin((1 - p) * angle) / Math.sin(angle),
    b = Math.sin(p * angle) / Math.sin(angle);
  // Only the aircraft arc is exaggerated. The dotted path is the surface projection.
  const lift = lifted ? 132 * Math.sin(Math.PI * p) : 0;
  return [
    center + radius * (a * origin[0] + b * destination[0]),
    center + radius * (a * origin[1] + b * destination[1]) - lift,
  ];
}
export function remaining(fraction: number) {
  return Math.round(distanceKm * (1 - sceneProgress(fraction)));
}

export function equinox(fraction: number) {
  const [sx, sy, sz] = atlantic(180 - 360 * sceneProgress(fraction), 0);
  const tilt = Math.atan2(sy, sx);
  const cosine = Math.cos(tilt),
    sine = Math.sin(tilt);
  // The terminator is the visible half of the great circle perpendicular to the Sun.
  function boundary(position: number): Point {
    const t = Math.PI * (position - 0.5);
    const x = -sz * radius * Math.cos(t),
      y = radius * Math.sin(t);
    return [center + cosine * x - sine * y, center + sine * x + cosine * y];
  }
  return { tilt, illumination: Math.hypot(sx, sy), boundary };
}

function clock(minutes: number) {
  const padded = (v: number) => String(v).padStart(2, "0");
  return padded(Math.floor(minutes / 60)) + ":" + padded(minutes % 60);
}
export function clocks(fraction: number) {
  const minutes = Math.round(1440 * sceneProgress(fraction));
  return { utc: clock(minutes), newYork: clock((minutes + 1200) % 1440), london: clock(minutes % 1440) };
}
