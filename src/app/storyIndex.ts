import { namedReading, type NamedReading } from "./discovery/namedReadings";
import { storyPlace } from "./discovery/places";
import { observations } from "./observations/catalogue";
import { earthStories } from "./earth-stories/catalogue";
import { pacificId, pacificTitle } from "./pacific/pacificMoment";
import type { EarthScene } from "./useObservatory";

export interface SearchStory {
  id: string;
  title: string;
  summary: string;
  scene: EarthScene;
  /** Some stories use the scene from the link instead of their catalogue grouping. */
  openInScene?: true;
  keywords: string;
  site?: NamedReading;
  location?: string;
  topics?: readonly EarthScene[];
}
export const searchStories: readonly SearchStory[] = [
  ...Object.entries(observations).map(([id, value]) => ({
    id,
    title: value.title,
    summary: value.summary,
    scene: (id === "orbit" ? "night" : id === "deep" ? "depth" : "live") as EarthScene,
    ...(id === "orbit" && { openInScene: true as const }),
    keywords: `${value.group} ${value.source} ${id === "epic" ? "DSCOVR lunar Moon crossing transit July 2015" : id === "deep" ? "plate reconstruction Pangaea" : id === "rain" ? "IMERG precipitation storm January 2023" : ""}`,
  })),
  ...Object.entries(earthStories).map(([id, value]) => ({
    id,
    ...value,
    openInScene: true as const,
    keywords: `${value.location} ${value.source} ${"keywords" in value ? value.keywords : ""}`,
  })),
  {
    id: "rupture",
    title: "Rupture Reveal",
    summary: "Explore Tōhoku’s fault and recorded shaking.",
    scene: "depth",
    openInScene: true,
    location: "Tōhoku, Japan · 2011",
    keywords: "Tohoku Japan earthquake 2011",
  },
  {
    id: "katrina",
    title: "Eye of the Storm",
    summary: "Follow Hurricane Katrina from the Gulf to landfall.",
    scene: "live",
    location: "Hurricane Katrina · Gulf of Mexico",
    keywords: "Katrina hurricane hurricanes Gulf of Mexico 2005 NOAA",
  },
  {
    id: "tonga",
    title: "Tonga’s shockwave",
    summary: "See the eruption and its measured atmospheric pressure wave.",
    scene: "live",
    location: "Hunga Tonga · Pacific Ocean",
    keywords: "Tonga 2022 Hunga volcano",
  },
  {
    id: "megaflash",
    title: "Megaflash",
    summary: "Follow satellite detections across five states.",
    scene: "live",
    keywords: "lightning GOES 2017",
  },
  {
    id: "kilauea",
    title: "Kīlauea",
    summary: "Follow lava from Fissure 8 to Kapoho Bay.",
    scene: "live",
    keywords: "Hawaii 2018 volcano coast",
  },
  {
    id: "lights",
    title: "Lights Return",
    summary: "Compare Puerto Rico’s lights after Hurricane Maria.",
    scene: "night",
    openInScene: true,
    keywords: "Black Marble NASA 2017",
  },
  {
    id: "shadow",
    title: "Shadow Chase",
    summary: "Follow the 2027 eclipse and see it from your city.",
    scene: "night",
    openInScene: true,
    keywords: "eclipse sun 2027",
  },
  {
    id: "sky",
    title: "Tonight’s Sky",
    summary: "Find the Moon and planets above your city.",
    scene: "night",
    openInScene: true,
    keywords: "astronomy planets stargazing",
  },
  {
    id: "moonfall",
    title: "Moonfall",
    summary: "Descend to Apollo 17 and follow the rover route.",
    scene: "night",
    openInScene: true,
    keywords: "moon landing lunar Apollo astronaut NASA 1972",
  },
  {
    id: "meteors",
    title: "Meteor Nights",
    summary: "Find dark windows for meteor showers.",
    scene: "night",
    openInScene: true,
    keywords: "shooting stars Perseids Geminids",
  },
  {
    id: "aurora",
    title: "Aurora Overflight",
    summary: "Fly through NOAA’s current aurora forecast.",
    scene: "night",
    openInScene: true,
    keywords: "northern southern lights polar oval live",
  },
  {
    id: "sun",
    title: "Sun Watch",
    summary: "Inspect current solar wind and X-rays.",
    scene: "night",
    openInScene: true,
    keywords: "NOAA solar live",
  },
  {
    id: "radar",
    title: "Storm Radar",
    summary: "Scrub recent radar from around the world on the globe.",
    scene: "live",
    openInScene: true,
    keywords: "rain weather live",
  },
  {
    id: pacificId,
    title: pacificTitle,
    summary: "Cross the waterline and follow measured temperature to the seafloor.",
    scene: "depth",
    location: "Station ALOHA · North Pacific",
    keywords: "ocean station aloha hawaii waterline temperature depth 2024",
  },
  {
    id: "float",
    title: "Float Dive",
    summary: "Rise with an Argo float through temperature and salinity layers.",
    scene: "live",
    topics: ["depth"],
    keywords: "ocean water underwater diving submarine temperature depth",
  },
];
const byId = new Map(searchStories.map((story) => [story.id, story]));

export function storyById(id: string | null | undefined): SearchStory | undefined {
  return id ? byId.get(id) : undefined;
}

export const normalizeStoryQuery = (query: string) =>
  query
    .normalize("NFD")
    .replace(/[\p{M}'’]/gu, "")
    .toLowerCase()
    .replaceAll("ø", "o")
    .trim();

export const inStoryTopic = (story: SearchStory, topic: EarthScene | null) =>
  story.id !== "radar" && (!topic || story.scene === topic || Boolean(story.topics?.includes(topic)));
export function findStories(query: string, scene: EarthScene | null = null): readonly SearchStory[] {
  const terms = normalizeStoryQuery(query).split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  const reading = namedReading(terms);
  return searchStories.flatMap((story) => {
    if (!inStoryTopic(story, scene)) return [];
    const site = reading?.story === story.id ? reading : undefined;
    const label = storyPlace(story.id)?.label ?? "";
    const text = normalizeStoryQuery(
      `${story.title} ${story.summary} ${story.keywords} ${label} ${site?.label ?? ""} ${site?.choice ?? ""}`,
    );
    return terms.every((term) => text.includes(term)) ? [site ? { ...story, site } : story] : [];
  });
}
