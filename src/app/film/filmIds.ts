export const filmIds = [
  "aurora",
  "meteor",
  "orbit",
  "shadow",
  "sun",
  "lights",
  "discover",
  "transit",
  "storm",
  "quake",
  "lava",
  "strike",
  "fire",
  "water",
  "weather",
  "time",
  "ambient",
  "share",
] as const;
export type FilmId = (typeof filmIds)[number];
export function isFilm(id: string | null): id is FilmId {
  return filmIds.some((key) => key === id);
}
const byStory: ReadonlyMap<string, FilmId> = new Map<string, FilmId>([
  ["aurora", "aurora"],
  ["meteors", "meteor"],
  ["orbit", "orbit"],
  ["shadow", "shadow"],
  ["sun", "sun"],
  ["lights", "lights"],
  ["sky", "transit"],
  ["katrina", "storm"],
  ["rupture", "quake"],
  ["kilauea", "lava"],
  ["megaflash", "strike"],
  ["fire", "fire"],
  ["drifter", "water"],
  ["atmospheric-river", "weather"],
]);
export function filmForStory(story: string | null | undefined): FilmId {
  return (story && byStory.get(story)) || "discover";
}
