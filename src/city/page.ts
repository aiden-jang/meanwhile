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
function update() {
  const now = Date.now(),
    { sunrise, noon, sunset, minutes } = sunlight(city, now);
  const times = [sunrise, noon, sunset];
  const label = (t: number) => clock.format(Math.round(t / 60000) * 60000);
  document.querySelector("small")!.textContent = date.format(now) + " · " + clock.format(now);
  const next = [sunrise, sunset].filter((t): t is number => t !== null && t > now).sort((a, b) => a - b)[0];
  const event = next ? (next === sunrise ? "Sunrise" : "Sunset") + " at " + label(next) + ". " : "";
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
  document.querySelector<HTMLElement>(".strip")!.hidden = false;
}
async function illustrate() {
  const now = Date.now(),
    hour = lightHour(city, now);
  const layer = document.querySelector(".illustration")!;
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
    layer.replaceChildren(img);
  } else {
    const canvas = document.createElement("canvas");
    landscape(canvas, city, now, hour);
    layer.replaceChildren(canvas);
  }
}
function refresh() {
  update();
  void illustrate().catch(() => {});
}
refresh();
setInterval(() => {
  if (!document.hidden) refresh();
}, 60000);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) refresh();
});
