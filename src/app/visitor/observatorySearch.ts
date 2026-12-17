import type { HazardReport } from "./hazardReport";
import { savedCoastScan } from "./savedCoastScan";
import { journeys } from "../journeys/catalogue";
import { savedVisitKey, type Library, type Visit } from "./library";
import { visitNote } from "./VisitShelf";
import { mapLayerNames, type MapLayer } from "../layerVisibility";
import { findStories, normalizeStoryQuery, storyById } from "../storyIndex";
import { layerTime } from "../layerTime";
import { alohaReading } from "../pacific/aloha";
import { alohaStation, pacificId, readPacificPosition, underwaterStart } from "../pacific/pacificMoment";
import { skyCities } from "../tonight/cities";

export type ReportTarget = { kind: "report"; report: HazardReport; saved: boolean; collection?: boolean };

export type ExploreTarget =
  | ReportTarget
  | { kind: "place"; name: string; lon: number; lat: number }
  | { kind: "layer"; id: MapLayer; name: string };

export const findHeadings = {
  layer: "layer-inspector-title",
  place: "place-title",
  report: "hazard-report-title",
} as const;

export const findEntrances = [
  { id: "live", name: "Earth", detail: "Live layers", terms: ["earth", "live layers"] },
  {
    id: "depth",
    name: "Below the Surface",
    detail: "Quake depths · Fiji and Tonga",
    terms: ["below the surface", "quake depths", "fiji"],
  },
  { id: "night", name: "After Dark", detail: "Tonight’s Sky", terms: ["after dark", "local sky"] },
] as const;

const layers = (Object.keys(mapLayerNames) as MapLayer[]).map((id) => ({
  kind: "layer" as const,
  id,
  name: mapLayerNames[id],
}));

function stationSampleKey(visit: Visit) {
  if (savedCoastScan(visit)) return savedVisitKey(visit);
  const moment = visit.position.moment;
  if (visit.id === "katrina" && moment?.chapter === "compare" && moment.at !== undefined)
    return `katrina/${moment.at}`;
  if ((visit.id === "tonga" || visit.id === pacificId) && moment?.choice && moment.at !== undefined)
    return `${visit.id}/${moment.choice}/${moment.at}/${moment.chapter ?? ""}`;
}

export function findObservatory(query: string, library?: Library) {
  const terms = normalizeStoryQuery(query).split(/\s+/).filter(Boolean);
  const matches = (text: string) => {
    const normal = normalizeStoryQuery(text);
    return terms.length > 0 && terms.every((term) => normal.includes(term));
  };
  const stories = findStories(query);
  const matchesVisit = (visit: Visit) => {
    const story = storyById(visit.id);
    const { moment } = visit.position;
    const time = moment?.at ?? visit.observation?.at ?? visit.position.river?.at ?? visit.position.radar?.at;
    const fields = [visit.id, story?.title, visitNote(visit), visit.note, visit.observation?.note];
    if (time !== undefined) fields.push(layerTime(time), new Date(time).toISOString().slice(0, 10));
    if (visit.id === "tonga" && moment?.choice) fields.push(moment.choice);
    if (visit.id === pacificId && moment) {
      const { position, atlantic } = readPacificPosition(moment);
      if (atlantic) fields.push("Float Dive", "Argo 6901932", "North Atlantic");
      else if (position >= underwaterStart) {
        const { reading } = alohaReading(position);
        fields.push("North Pacific", "Hawaii Ocean Time-series", `${reading[0]} dbar`);
      }
    }
    const text = fields.filter(Boolean).join(" ");
    return matches(`${text} ${text.replace(/(\d),(?=\d{3}\b)/g, "$1")}`);
  };
  const saved = library?.saved.filter(matchesVisit) ?? [];
  const kept = new Set(saved.map(stationSampleKey).filter((key) => key !== undefined));
  const recent = library?.recent ?? [];
  return {
    reefRecord:
      (terms.some(
        (term) => term.length >= 3 && ["florida", "keys", "caribbean"].some((word) => word.startsWith(term)),
      ) ||
        (terms.includes("reef") && terms.includes("2023"))) &&
      matches("Florida Keys Caribbean reef heat stress 2023 summer"),
    luxorEclipse:
      (terms.includes("2027") ||
        terms.some(
          (term) => term.length >= 2 && ["luxor", "egypt", "nile"].some((key) => key.startsWith(term)),
        )) &&
      matches("Luxor Egypt Nile total solar eclipse totality Shadow Chase 2 August 2027"),
    entrances: findEntrances.filter(({ terms: aliases }) =>
      aliases.some((alias) => alias === terms.join(" ")),
    ),
    places: [...skyCities, alohaStation]
      .filter(({ name }) => matches(normalizeStoryQuery(name)))
      .map(({ name, lon, lat }) => ({ kind: "place" as const, name, lon, lat })),
    stories,
    journeys: journeys.filter(({ title, summary }) => matches(`${title} ${summary}`)),
    saved,
    recent: terms.length
      ? recent.filter((visit) => matchesVisit(visit) && !kept.has(stationSampleKey(visit) ?? ""))
      : recent.slice(0, 3),
    layers: layers.filter(({ id, name }) => matches(normalizeStoryQuery(`${name} ${id}`))),
  };
}
