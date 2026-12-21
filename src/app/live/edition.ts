import { distanceKm } from "../../geo/sphere";
import { solarHour, sunElevation } from "../../geo/sun";
import type { SkyCity } from "../../geo/nightWindow";
import { wrapLon } from "../permalink";
import { skyCities } from "../tonight/cities";
import type { LiveMoment } from "./moment";

const hour = 3_600_000;
const day = 24 * hour;

interface DayStory {
  name: string;
  lon: number;
  lat: number;
  at: number;
  tag: string;
  row: string;
  title: string;
  body: string;
  source: string;
  note: string;
}

export interface Edition {
  at: number;
  stories: DayStory[];
  overview: { lon: number; lat: number };
}

function local(city: SkyCity, at: number) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: city.zone,
    hour: "numeric",
    minute: "2-digit",
  }).format(at);
}

function transit(city: SkyCity, start: number) {
  let at = start + 12 * hour;
  for (let i = 0; i < 3; i++) at += (12 - solarHour(city.lon, at)) * hour;
  return Math.round(at);
}

function noon(city: SkyCity, start: number): DayStory {
  const at = transit(city, start);
  const height = sunElevation(city.lon, city.lat, at);
  const below = height < -0.833;
  const angle = Math.abs(height).toFixed(1) + "° " + (height < 0 ? "below" : "above");
  return {
    ...city,
    at,
    tag: height.toFixed(1).replace("-", "−") + "°",
    title: below ? "Noon without\nsunrise." : "The Sun at\nits highest.",
    row: below ? "No sunrise in " + city.name : "Solar noon in " + city.name,
    body: below
      ? `Even at its highest point, the Sun stays ${angle} the horizon. ${city.name} gets twilight in the middle of its polar night.`
      : `In ${city.name}, the Sun reaches its highest point at ${local(city, at)} local time. At solar noon it sits ${angle} the horizon.`,
    source: "Solar position · Calculated",
    note: `Solar noon is when the Sun crosses the local meridian. Here that happens at about ${local(city, at)} on the local clock. Elevations are measured from a level horizon.`,
  };
}

// Only cities with a sunrise and sunset every day are used for these crossings.
function edge(city: SkyCity, start: number, rising: boolean): DayStory {
  function crossing(midday: number, direction: number) {
    let light = midday,
      dark = midday + direction * 12 * hour;
    while (Math.abs(light - dark) > 1000) {
      const mid = (light + dark) / 2;
      if (sunElevation(city.lon, city.lat, mid) >= -0.833) light = mid;
      else dark = mid;
    }
    return Math.round((light + dark) / 2);
  }
  let midday = transit(city, start);
  const event = crossing(midday, rising ? -1 : 1);
  if (event < start || event >= start + day) midday = transit(city, start + (event < start ? day : -day));
  const rise = crossing(midday, -1),
    set = crossing(midday, 1);
  const at = rising ? rise : set;
  const minutes = Math.round((set - rise) / 60000);
  const rest = minutes % 60;
  const length =
    Math.floor(minutes / 60) +
    " hours" +
    (rest ? " and " + rest + (rest === 1 ? " minute" : " minutes") : "");
  const long = minutes >= 14 * 60;
  const clock = local(city, at);
  return {
    ...city,
    at,
    tag: clock,
    row: rising ? "Sunrise in " + city.name : (long ? "A long day in " : "Sunset in ") + city.name,
    title: rising ? "First light." : long ? "A late\nsunset." : "The day\nfades.",
    body: rising
      ? `The Sun rises over ${city.name} at ${clock} local time. From sunrise to sunset, the city gets ${length} of daylight.`
      : `In ${city.name}, the Sun sets at ${clock} local time after ${length} of daylight.`,
    source: (rising ? "Sunrise" : "Sunset") + " · Calculated",
    note: `Estimated sunrise is ${local(city, rise)} and sunset is ${local(city, set)}. These local times assume a level horizon. Terrain and the atmosphere can shift them.`,
  };
}

function report({ stops: [point], snapshot, at }: LiveMoment): DayStory {
  const { name, lon, lat, tag, description: body, source, note } = point;
  const elevation = sunElevation(lon, lat, at);
  const phase =
    elevation >= 0
      ? "in daylight"
      : elevation < -18
        ? "at night"
        : solarHour(lon, at) < 12
          ? "at dawn"
          : "at dusk";
  const row =
    snapshot.kind === "storm"
      ? "A tropical cyclone"
      : snapshot.kind === "aurora"
        ? "Aurora forecast"
        : "A quake " + phase;
  return { name, lon, lat, at, tag, body, source, note, row, title: row + "." };
}

const regions = [
  ["Tromsø", "Cape Town", "Nairobi"],
  ["Tokyo", "Sydney", "Singapore"],
  ["New York", "Buenos Aires", "Mexico City"],
  ["Anchorage", "Auckland", "Honolulu"],
  ["Reykjavík", "São Paulo", "London"],
  ["Delhi", "Singapore", "Nairobi"],
  ["Seoul", "Auckland", "Tokyo"],
].map((names) => names.map((name) => skyCities.find((city) => city.name === name)!));

function center(points: { lon: number; lat: number }[]) {
  const first = points[0].lon;
  const lons = points.map((p) => wrapLon(p.lon - first)),
    lats = points.map((p) => p.lat);
  return {
    lon: wrapLon(first + (Math.min(...lons) + Math.max(...lons)) / 2),
    lat: (Math.min(...lats) + Math.max(...lats)) / 2,
  };
}

export function earthToday(now: number, choices: readonly LiveMoment[]): Edition {
  const start = Math.floor(now / day) * day;
  const current = choices.filter((m) => m.at >= start && m.at <= now && m.snapshot.kind !== "solar");
  const lead = current.find((m) => m.snapshot.kind !== "aurora") ?? current[0];
  const event = lead ? report(lead) : null;
  let group = regions[Math.floor(now / day) % regions.length];
  if (event) {
    let best = Infinity;
    for (const pair of regions) {
      const points = [event, pair[0], pair[1]];
      const view = center(points);
      const radius = Math.max(...points.map((p) => distanceKm(p.lon, p.lat, view.lon, view.lat)));
      const nearest = Math.min(...points.slice(1).map((p) => distanceKm(p.lon, p.lat, event.lon, event.lat)));
      const score = radius + Math.max(0, 3000 - nearest) * 2;
      if (score < best) {
        best = score;
        group = pair;
      }
    }
  }
  const [north, south, east] = group;
  const stories = [event ?? edge(east, start, true), noon(north, start), edge(south, start, false)].sort(
    (a, b) => a.at - b.at,
  );
  return { at: now, stories, overview: center(stories) };
}
