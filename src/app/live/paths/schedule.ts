import { slug } from "../../../city/slug";
import { greatestEclipse, localEclipse } from "../../../geo/eclipse2027";
import { skyBodies } from "../../../geo/tonight";
import { skyReading, type Evening } from "../evening";
type EventTime = { when: number; body: string; alt: number; meteor: boolean };
export function sightsTonight(night: Evening, now: number) {
  const rows = new Map<string, EventTime>();
  // A minute tick can retire a sight, but should not shift the entire observation grid.
  for (let t = night.start; t < night.end; t += 900000) {
    if (t < now + 600000) continue;
    const r = skyReading(night, t, "", null, now);
    if (r.sun >= -6) continue;
    for (const b of r.sights) {
      if (b.altitude < 7) continue;
      const prev = rows.get(b.name);
      if (!prev || b.altitude > prev.alt)
        rows.set(b.name, { when: t, body: b.name, alt: b.altitude, meteor: b.kind === "meteor" });
    }
  }
  const rank = (r: EventTime) => (r.meteor || r.body === "Moon" ? 100 : r.alt);
  return [...rows.values()]
    .sort((a, b) => rank(b) - rank(a))
    .slice(0, 3)
    .sort((a, b) => a.when - b.when);
}
export function moonPhase({ city }: Evening, when: number) {
  const lit = skyBodies(city, when)[0].lit!;
  if (lit >= 99) return "Full moon";
  if (lit <= 1) return "New moon";
  const waxing = skyBodies(city, when + 86400000)[0].lit! > lit;
  if (Math.abs(lit - 50) < 2) return waxing ? "First quarter" : "Last quarter";
  return (waxing ? "Waxing " : "Waning ") + (lit > 50 ? "gibbous" : "crescent");
}
const stamp = (at: number) =>
  new Date(at)
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d+Z/, "Z");
function fold(line: string) {
  let bytes = 0,
    out = "";
  const encoder = new TextEncoder();
  for (const ch of line) {
    const length = encoder.encode(ch).length;
    if (bytes + length > 75) {
      out += "\r\n ";
      bytes = 1;
    }
    bytes += length;
    out += ch;
  }
  return out;
}
const escapeText = (s: string) => s.replace(/[,;\\]/g, "\\$&").replace(/\r\n?|\n/g, "\\n");
type Reminder = { body: string; when: number; detail?: string };
export function reminderDetail(night: Evening, event: Reminder, now: number) {
  if (event.detail) return event.detail;
  const { title, copy } = skyReading(night, event.when, event.body, null, now);
  return title + " " + copy;
}
export function calendar(night: Evening, event: Reminder, minutes: number, now: number) {
  const { city, clock } = night,
    { when, body } = event;

  const summary = escapeText(body + " in " + city.name);
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Meanwhile//Tonight//EN",
    "BEGIN:VEVENT",
    "UID:" + when + "-" + slug(city.name) + "-" + body.replaceAll(" ", "-") + "@meanwhile.aidenjang.com",
    "DTSTAMP:" + stamp(now),
    "DTSTART:" + stamp(when),
    "DTEND:" + stamp(when + 1800000),
    "SUMMARY:" + summary,
    "DESCRIPTION:" +
      escapeText(clock(when) + " local time · " + city.zone + ". " + reminderDetail(night, event, now)),
    "LOCATION:" + escapeText(city.name),
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    "DESCRIPTION:" + summary,
    "TRIGGER:-PT" + minutes + "M",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ]
    .map(fold)
    .join("\r\n");
}

export function reminders(night: Evening, now: number, selected: EventTime | undefined, events: EventTime[]) {
  const options: Reminder[] = [];
  if (selected) options.push(selected);
  if (night.sunrise && night.end > now + 300000)
    options.push({
      body: "Sunrise",
      when: night.end,
      detail: "Calculated sunrise. The local horizon can change when the Sun appears.",
    });
  const shower = events.find((e) => e.meteor);
  if (shower && shower !== selected) options.push(shower);
  const eclipse = now < greatestEclipse + 86400000 ? localEclipse(night.city).visible : null;
  if (eclipse && eclipse.peak > now + 300000)
    options.push({
      body: "Solar eclipse",
      when: eclipse.peak,
      detail: "Peak local coverage on 2 August 2027. Use certified eclipse glasses for solar viewing.",
    });
  return options;
}
