import { skyBodies } from "../../../geo/tonight";
import { skyReading, type Evening } from "../evening";
type EventTime = { when: number; body: string; alt: number; meteor: boolean };
export function sightsTonight(night: Evening, now: number) {
  const rows = new Map<string, EventTime>();
  const from = Math.max(night.start, Math.ceil((now + 600000) / 60000) * 60000);
  for (let t = from; t < night.end; t += 900000) {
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
export function calendar(night: Evening, event: EventTime, minutes: number, now: number) {
  const { city, clock } = night,
    { when, body } = event;
  const { title, copy } = skyReading(night, when, body, null, now);
  const summary = escapeText(body + " in " + city.name);
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Meanwhile//Tonight//EN",
    "BEGIN:VEVENT",
    "UID:" +
      when +
      "-" +
      city.zone.replaceAll("/", "-") +
      "-" +
      body.replaceAll(" ", "-") +
      "@meanwhile.aidenjang.com",
    "DTSTAMP:" + stamp(now),
    "DTSTART:" + stamp(when),
    "DTEND:" + stamp(when + 1800000),
    "SUMMARY:" + summary,
    "DESCRIPTION:" + escapeText(clock(when) + " local time · " + city.zone + ". " + title + " " + copy),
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
