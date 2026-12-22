import { searchStories, storyById } from "../storyIndex";
import { meteorCalendar } from "../tonight/meteorCalendar";
import { day } from "./replayWindow";

export function recommendations(now: number, tab: number, history: readonly string[]) {
  const date = Math.floor(now / day);
  const week = Math.floor((date + 3) / 7);
  const visited = new Set(history);
  const interests = new Set(history.slice(0, 5).map((id) => storyById(id)?.scene));
  const offset = (tab === 1 ? week * 4 : date) % searchStories.length;
  const ordered = [...searchStories.slice(offset), ...searchStories.slice(0, offset)];
  const shower = meteorCalendar.find((m) => Date.parse(m.day) >= date * day);
  const caption =
    shower &&
    shower.name +
      " · " +
      new Date(shower.day).toLocaleDateString("en-GB", { timeZone: "UTC", day: "numeric", month: "short" });
  const related = ordered.filter((s) => interests.has(s.scene) && !visited.has(s.id));
  const first =
    tab === 2
      ? related
      : tab === 0 && shower && Date.parse(shower.day) === date * day
        ? [storyById("meteors")!]
        : [];
  const result = [...new Set([...first, ...ordered])].slice(0, 4);
  if (tab === 0 && shower && !result.some((s) => s.id === "meteors")) result[2] = storyById("meteors")!;
  return result.map((s) => ({
    story: s,
    detail:
      s.id === "meteors" && caption
        ? caption
        : tab === 2 && related.includes(s)
          ? "From recent visits"
          : tab === 1
            ? "This week"
            : (s.location ?? (s.scene === "night" ? "Sky" : s.scene === "depth" ? "Ocean" : "Earth")),
  }));
}
