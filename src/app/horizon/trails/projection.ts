import { DEG } from "../../../geo/sphere";
import { gmstDeg, type StarTable } from "../../../geo/stars";

export const trailDuration = 4 * 3_600_000;
export const trailSites = {
  north: {
    city: "Tromsø",
    country: "Norway",
    lat: 69.6492,
    lon: 18.9553,
    zone: "Europe/Oslo",
    start: Date.UTC(2026, 11, 9, 21),
    star: "Polaris",
    direction: "counterclockwise",
  },
  south: {
    city: "Ushuaia",
    country: "Argentina",
    lat: -54.79,
    lon: -68.31,
    zone: "America/Argentina/Ushuaia",
    start: Date.UTC(2026, 5, 15, 1),
    star: "Sigma Octantis",
    direction: "clockwise",
  },
} as const;
export type TrailSite = keyof typeof trailSites;

export function poleCamera(site: TrailSite, width: number, height: number) {
  const place = trailSites[site];
  const sign = Math.sign(place.lat);
  const x = width / 2;
  const y = height * 0.392;
  const tilt = Math.abs(place.lat) * DEG;
  const low = height * 0.86 - y;
  // Stereographic projection puts each constant declination on a circular track.
  // Fit the lower corners just above the geometric horizon, behind the drawn ridge.
  const scale = (low * Math.cos(tilt) + Math.hypot(low, x * Math.sin(tilt))) / Math.sin(tilt);
  const sidereal = gmstDeg(place.start);
  return {
    x,
    y,
    scale,
    extent: Math.hypot(x, low) + 6,
    angle: (ra: number) => -Math.PI / 2 - sign * (sidereal + place.lon - ra) * DEG,
    radius: (dec: number) => scale * Math.tan(((90 - sign * dec) * DEG) / 2),
    turn(elapsed: number) {
      const at = place.start + Math.min(trailDuration, Math.max(0, elapsed));
      const angle = (gmstDeg(at) - sidereal + 360) % 360;
      return -sign * angle * DEG;
    },
  };
}

export type Track = { radius: number; angle: number; x: number; y: number };

export function catalogueTracks(site: TrailSite, width: number, height: number, stars: StarTable) {
  const camera = poleCamera(site, width, height);
  const groups = Array.from({ length: 24 }, () => [] as Track[]);
  const sweep = camera.turn(trailDuration);
  const c = Math.cos(sweep),
    s = Math.sin(sweep);
  let reference: Track | undefined;
  for (let i = 0; i < stars.length; i += 3) {
    const ra = stars[i]!;
    const dec = stars[i + 1]!;
    const mag = stars[i + 2]!;
    const radius = camera.radius(dec);
    if (radius > camera.extent) continue;
    const angle = camera.angle(ra);
    const x = radius * Math.cos(angle);
    const y = radius * Math.sin(angle);
    const endX = x * c - y * s,
      endY = y * c + x * s;
    // A four-hour arc is shorter than a semicircle. If both ends clear one edge,
    // the whole track stays offscreen, even when the exposure is scrubbed backwards.
    if (
      Math.min(x, endX) > camera.x + 6 ||
      Math.max(x, endX) < -camera.x - 6 ||
      Math.min(y, endY) > height - camera.y + 6 ||
      Math.max(y, endY) < -camera.y - 6
    )
      continue;
    const track = { radius, angle, x, y };
    if (
      (site === "north" && ra === 37.95 && dec === 89.26) ||
      (site === "south" && ra === 317.19 && dec === -88.96)
    )
      reference = track;
    // The catalogue has visual magnitude but no colour index. Tints are illustrative.
    const hue = Math.round(ra * 100) % 10;
    const level = Math.min(7, Math.max(0, Math.floor((6 - mag) * 2)));
    groups[level * 3 + (hue < 6 ? 0 : hue < 8 ? 1 : 2)]!.push(track);
  }
  if (!reference) throw new Error("Reference star missing from the sky catalogue");
  return { camera, groups, reference };
}
