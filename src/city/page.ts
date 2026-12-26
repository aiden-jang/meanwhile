import { watchMinute } from "../minuteClock";
import "./page.css";
import { skyCities } from "../app/tonight/cities";
import { landscape, lightHour } from "../app/live/paths/landscape";
import { slug } from "./slug";
import { sunlight } from "./light";

const city = skyCities.find((c) => slug(c.name) === location.pathname.split("/")[2])!;
const clock = new Intl.DateTimeFormat("en-US", { timeZone: city.zone, hour: "numeric", minute: "2-digit" });
const date = new Intl.DateTimeFormat("en-GB", {
  timeZone: city.zone,
  weekday: "long",
  day: "numeric",
  month: "long",
});
const menu = document.querySelector("details")!;
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && menu.open) {
    menu.open = false;
    menu.querySelector("summary")!.focus();
  }
});
document.addEventListener("click", (e) => {
  if (!menu.contains(e.target as Node)) menu.open = false;
});
let day: ReturnType<typeof sunlight> | undefined;
function update(now: number) {
  if (!day || now < day.start || now >= day.end) day = sunlight(city, now);
  const { sunrise, noon, sunset, minutes, changes, start, end } = day;
  const times = [sunrise, noon, sunset];
  const label = (t: number) => clock.format(Math.round(t / 60000) * 60000);
  document.querySelector("small")!.textContent = date.format(now) + " · " + clock.format(now);
  const next = changes.find((change) => change.at > now);
  const sunsets = changes.filter((change) => change.event === "Sunset");
  const event =
    sunsets.length === 2
      ? "Sunsets at " + label(sunsets[0].at) + " and " + label(sunsets[1].at) + ". "
      : next
        ? next.event + " at " + label(next.at) + ". "
        : "";
  const duration = (n: number, unit: string) => n + " " + unit + (n === 1 ? "" : "s");
  document.querySelector("p")!.textContent =
    event +
    "Today brings " +
    duration(Math.floor(minutes / 60), "hour") +
    " and " +
    duration(minutes % 60, "minute") +
    " of daylight.";
  document.querySelectorAll("time").forEach((el, i) => {
    const t = times[i];
    el.textContent = t === null ? "—" : label(t);
    if (t !== null) el.dateTime = new Date(t).toISOString();
    else el.removeAttribute("datetime");
  });
  const bar = document.querySelector<HTMLElement>(".daylight")!;
  const position = (t: number) => ((t - start) * 100) / (end - start) + "%";
  bar.style.setProperty("--hour-width", (3600000 * 100) / (end - start) + "%");
  bar.querySelector("i")!.style.left = position(now);
  const edges = [start, ...changes.map((change) => change.at), end];
  const startsLit = changes.length ? changes[0].event === "Sunset" : minutes > 0;
  const bands = edges.slice(1).map((t, i) => {
    const color = (i % 2 === 0) === startsLit ? "var(--sunlit)" : "var(--shade)";
    return color + " " + position(edges[i]) + " " + position(t);
  });
  bar.style.background =
    bands.length === 1
      ? startsLit
        ? "var(--sunlit)"
        : "var(--shade)"
      : "linear-gradient(to right, " + bands.join(", ") + ")";
  document.querySelector<HTMLElement>(".strip")!.hidden = false;
}
async function illustrate(now: number) {
  const hour = lightHour(city, now);
  if (city.name === "New York" || city.name === "Tokyo") {
    const { skyline } = await import("../app/elsewhere/city/skyline");
    const img = new Image();
    img.alt = "";
    img.src =
      "data:image/svg+xml;charset=utf-8," +
      encodeURIComponent(
        skyline(city.name === "Tokyo" ? "tokyo" : "ny", hour, "city").replace(
          'width="100%" height="100%"',
          'width="1100" height="1100"',
        ),
      );
    await img.decode();
    return img;
  }
  return backdrop(now);
}
function backdrop(now: number) {
  const canvas = document.createElement("canvas");
  landscape(canvas, city, now, lightHour(city, now));
  return canvas;
}

const layer = document.querySelector(".illustration")!;
let frame: number | undefined;
watchMinute((now) => {
  update(now);
  const bucket = Math.floor(now / 300_000);
  if (frame === bucket) return;
  frame = bucket;
  void illustrate(now)
    .catch(() => backdrop(now))
    .then((art) => {
      if (frame === bucket) layer.replaceChildren(art);
    })
    .catch(() => {
      if (frame === bucket) frame = undefined;
    });
});
