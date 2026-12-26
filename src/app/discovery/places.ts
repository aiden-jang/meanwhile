import { alohaStation, pacificId } from "../pacific/pacificMoment";
import { chileTsunami } from "../journeys/coastRoute";
import { skyCities } from "../tonight/cities";
import type { HorizonStoryId } from "../earth-stories/catalogue";

export interface StoryPlace {
  lon: number;
  lat: number;
  label: string;
}

const tromso = skyCities.find(({ name }) => name === "Tromsø")!;
export const northernSky = { lon: tromso.lon, lat: tromso.lat, label: "Tromsø, Norway" };
export const southernSky = { lon: -68.31, lat: -54.79, label: "Ushuaia, Argentina" };

export function horizonPlace(id: HorizonStoryId, choice?: string) {
  return id === "trails" && choice === "south" ? southernSky : northernSky;
}

// Regional anchors match the story framing; they are locators, never observations.
export const storyPlaces: Record<string, StoryPlace> = {
  midnight: northernSky,
  [pacificId]: { ...alohaStation, label: alohaStation.name },
  rupture: { lon: 142.37, lat: 38.3, label: "Tōhoku, Japan" },
  katrina: { lon: -89.6, lat: 29.3, label: "Gulf of Mexico · Louisiana" },
  drifter: { lon: -87.064, lat: 28.872, label: "Gulf of Mexico" },
  tonga: { lon: -175.4, lat: -20.55, label: "Hunga Tonga" },
  megaflash: { lon: -96, lat: 33, label: "Southern United States" },
  tsunami: chileTsunami,
  kilauea: { lon: -154.9, lat: 19.5, label: "Kīlauea · Kapoho Bay" },
  lights: { lon: -66.45, lat: 18.2, label: "Puerto Rico" },
  seafloor: { lon: 144.6, lat: 13.5, label: "Mariana Trench" },
  glacier: { lon: -49.55, lat: 69.15, label: "Jakobshavn, Greenland" },
  iceberg: { lon: -40.5, lat: -56.4, label: "Scotia Sea" },
  rain: { lon: -126, lat: 42, label: "Pacific coast" },
  "atmospheric-river": { lon: -143, lat: 38, label: "North Pacific" },
  bloom: { lon: -23, lat: 52, label: "North Atlantic" },
  aral: { lon: 59.5, lat: 45, label: "Aral Sea" },
  reef: { lon: -77, lat: 24, label: "Caribbean reefs" },
  dust: { lon: -47, lat: 22, label: "Tropical Atlantic" },
  ice: { lon: -35, lat: 76, label: "Arctic Ocean" },
  ozone: { lon: 15, lat: -76, label: "Antarctica" },
  fire: { lon: -120.9, lat: 40.25, label: "Northern California" },
  fault: { lon: -117.57, lat: 35.78, label: "Ridgecrest, California" },
  north: { lon: -90, lat: 77, label: "Canadian Arctic" },
};

export function storyPlaceId(id: string): string {
  return id.replace(/^(?:open-(?:(?:story|featured)-)?|search-story-|overview-story-)/, "");
}

export function storyPlace(id: string): StoryPlace | undefined {
  return storyPlaces[storyPlaceId(id)];
}

export function storyArrivalPlace(
  id: string,
  preview: StoryPlace | undefined,
  findResult: string | undefined,
) {
  const destination = storyPlace(id);
  if (preview && preview.lon === destination?.lon && preview.lat === destination.lat) return preview;
  return findResult === `story:${id}` ? destination : undefined;
}
