import { useRef, useMemo } from "react";
import { sunElevation } from "../../geo/sun";
import type { SkyCity } from "../../geo/tonight";
import { skyCities } from "../tonight/cities";
import { day, daylightChange, nearby } from "./replayWindow";
import type { LiveProps } from "./liveProps";

const clock = (c: SkyCity, t: number) =>
  new Date(t).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: c.zone });
export function DailyBrief({
  live,
  city,
  pick,
  places,
  previous,
  partial,
  selected,
}: {
  live: LiveProps;
  city: SkyCity;
  pick: (city: SkyCity) => void;
  places: SkyCity[];
  previous: number;
  partial: boolean;
  selected: (name: string) => boolean;
}) {
  const start = useRef<{ x: number; y: number } | null>(null);
  const now = live.app.discoveries.now;
  const since = Math.max(previous, now - day);
  const minutes = Math.floor((now - since) / 60000);
  const title = !previous
    ? "Your places"
    : now - previous > day
      ? "Last 24 hours"
      : "Since your visit · " +
        (minutes < 1 ? "just now" : minutes < 60 ? minutes + "m ago" : Math.floor(minutes / 60) + "h ago");
  return (
    <div className="brief">
      <div>
        {title}
        <label>
          Change city ▾
          <select
            aria-label="Choose city"
            value={city.name}
            onChange={(e) => pick(skyCities.find((c) => c.name === e.currentTarget.value)!)}
          >
            {skyCities.map((c) => (
              <option key={c.name} value={c.name}>
                {selected(c.name) ? "★ " : ""}
                {c.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <section
        aria-label="City updates"
        onTouchStart={(e) => {
          const t = e.touches[0];
          start.current = e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null;
        }}
        onTouchEnd={(e) => {
          const t = e.changedTouches[0],
            s = start.current;
          start.current = null;
          if (s && Math.abs(t.clientX - s.x) >= 60 && Math.abs(t.clientY - s.y) < 40)
            pick(places[(places.indexOf(city) + (t.clientX < s.x ? 1 : -1) + places.length) % places.length]);
        }}
      >
        {places.map((c) => (
          <Update
            key={c.name}
            live={live}
            city={c}
            current={city === c}
            select={() => pick(c)}
            from={previous ? since : 0}
            partial={partial}
          />
        ))}
      </section>
    </div>
  );
}

function Update({
  live,
  city,
  current,
  select,
  from,
  partial,
}: {
  live: LiveProps;
  city: SkyCity;
  current: boolean;
  select: () => void;
  from: number;
  partial: boolean;
}) {
  const { snapshot, store } = live,
    now = live.app.discoveries.now;
  const result = useMemo(() => {
    const report = from && !snapshot.archive ? nearby(store, city, from, now)[0] : null;
    if (report) return report.value + " · " + clock(city, report.at!);
    const light = daylightChange(city, from || now);
    if (light.at && (!from || light.at <= now)) return light.event + " at " + clock(city, light.at);
    if (!from) return sunElevation(city.lon, city.lat, now) > 0 ? "Polar day" : "Polar night";
    return partial ? "Partial coverage" : "No quake reports";
  }, [city, from, now, snapshot, store, partial]);
  return (
    <button aria-pressed={current} onClick={select}>
      <i aria-hidden="true" data-day={sunElevation(city.lon, city.lat, now) >= -0.833} />
      <b>{city.name}</b>
      <small>{clock(city, now)}</small>
      <span>{result}</span>
      <em aria-hidden="true">→</em>
    </button>
  );
}
