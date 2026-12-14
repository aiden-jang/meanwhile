import { localNightOn } from "../../../geo/nightWindow";
import { daylight, sunElevation } from "../../../geo/sun";
import { skyCities } from "../../tonight/cities";

function place(name: string, bit: number, art: "ny" | "tokyo" | "sky0", color: string, shore: string) {
  const city = skyCities.find((entry) => entry.name === name)!;
  const clock = new Intl.DateTimeFormat(art === "sky0" ? "en-GB" : "en-US", {
    timeZone: city.zone,
    hourCycle: "h23",
    hour: "2-digit",
    minute: "2-digit",
    timeZoneName: "short",
    day: "numeric",
    month: "short",
  });
  return { ...city, bit, art, color, shore, clock };
}

export const places = [
  place("New York", 1, "ny", "#ffd09d", "the Hudson"),
  place("Tokyo", 2, "tokyo", "#ffbea3", "Tokyo Bay"),
  place("Tromsø", 4, "sky0", "#a2efca", "the fjord"),
];

type Place = (typeof places)[number];

export function validPins(value: number): number {
  return Number.isInteger(value) && value >= 0 && value <= 7 ? value : 0;
}

export function localTime(city: Place, at: number) {
  const parts = Object.fromEntries(city.clock.formatToParts(at).map(({ type, value }) => [type, value]));
  const { day, month, hour, minute, timeZoneName } = parts;
  return {
    hour: Number(hour) + Number(minute) / 60,
    time: hour + ":" + minute,
    date: day + " " + month.slice(0, 3),
    zone: city.art === "tokyo" ? "JST" : timeZoneName,
  };
}

function coordinate(value: number, positive: string, negative: string) {
  const minutes = Math.round(Math.abs(value) * 60);
  return (
    Math.floor(minutes / 60) +
    "° " +
    String(minutes % 60).padStart(2, "0") +
    "′ " +
    (value < 0 ? negative : positive)
  );
}

export function placeDetails(city: Place, at: number) {
  const elevation = sunElevation(city.lon, city.lat, at);
  const phase = daylight(elevation);
  const rising = sunElevation(city.lon, city.lat, at + 60_000) > elevation;
  const light = phase === "dark" ? "Night" : phase === "daylight" ? "Daylight" : rising ? "Dawn" : "Dusk";
  const degrees = Math.round(Math.abs(elevation));
  return {
    coordinates: coordinate(city.lat, "N", "S") + "  ·  " + coordinate(city.lon, "E", "W"),
    caption:
      light +
      " over " +
      city.shore +
      ". The Sun is " +
      (degrees ? degrees + "° " + (elevation > 0 ? "above" : "below") : "on") +
      " the horizon.",
  };
}

export type Moment = {
  art: Place["art"] | "earth2";
  hour: number;
  city: string;
  time: string;
  label: string;
  event: string;
  headline: string;
  caption: string;
  color: string;
};

const sample: Moment[] = [
  {
    art: "sky0",
    hour: 23 + 50 / 60,
    city: "Tromsø",
    time: "23:50",
    event: "Aurora",
    label: "Sample night · Tromsø · 23:50",
    headline: "The sky\nturned green",
    caption: "A band of light appeared over Tromsø as the city slipped into night.",
    color: "#9cf7d0",
  },
  {
    art: "earth2",
    hour: 5 + 20 / 60,
    city: "Tasman Sea",
    time: "05:20",
    event: "Lightning",
    label: "Sample night · Tasman Sea · 05:20",
    headline: "A flash\nover the sea",
    caption: "Lightning lit the edge of a storm off the coast of Australia.",
    color: "#ccbafa",
  },
  {
    art: "tokyo",
    hour: 6 + 50 / 60,
    city: "Tokyo",
    time: "06:50",
    event: "Dawn",
    label: "Sample night · Tokyo · 06:50",
    headline: "Tokyo\nwoke up",
    caption: "The first trains crossed the river as sunlight reached the bay.",
    color: "#ffd3a9",
  },
];

export function recapMoments(previous: number | undefined, now: number, pins: number): Moment[] {
  if (!previous || previous >= now || !Number.isFinite(previous)) return sample;
  const events: { at: number; city: Place; event: "Sunrise" | "Sunset" }[] = [];
  for (const city of places) {
    if (pins && !(pins & city.bit)) continue;
    // Use local calendar days so a clock change cannot skip or repeat a night.
    const civil = new Intl.DateTimeFormat("en", {
      timeZone: city.zone,
      year: "numeric",
      month: "numeric",
      day: "numeric",
    });
    const { year, month, day } = Object.fromEntries(
      civil.formatToParts(now).map(({ type, value }) => [type, Number(value)]),
    );
    const localNoon = Date.UTC(year, month - 1, day, 12);
    for (let offset = 0; offset < 4; offset++) {
      const date = new Date(localNoon - offset * 86_400_000).toISOString().slice(0, 10);
      const night = localNightOn(city, date);
      if (night.sunset && night.start > previous && night.start <= now)
        events.push({ at: night.start, event: "Sunset", city });
      if (night.sunrise && night.end > previous && night.end <= now)
        events.push({ at: night.end, event: "Sunrise", city });
      if (night.start <= previous) break;
    }
  }
  if (!events.length) return sample;
  return events
    .sort((a, b) => a.at - b.at)
    .slice(-3)
    .map(({ at, city, event }) => {
      const { date, time, zone } = localTime(city, at);
      return {
        art: city.art,
        city: city.name,
        event,
        time,
        // Paint the horizon at the event. The skyline palette models equinox light year-round.
        hour: event === "Sunrise" ? 6.3 : 17.9,
        label: "Calculated · " + date + " · " + time + " " + zone,
        headline: event + " in\n" + city.name,
        caption: (event === "Sunrise" ? "The day began over " : "Evening settled over ") + city.shore + ".",
        color: city.color,
      };
    });
}
