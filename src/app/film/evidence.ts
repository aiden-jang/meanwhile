interface Evidence {
  story: string;
  label: string;
  note: string;
}

const scenes: Record<string, Evidence> = {
  aurora: {
    story: "aurora",
    label: "See the aurora forecast",
    note: "The ribbons illustrate a night over the Arctic. NOAA’s OVATION forecast gives the modeled chance of aurora at a selected point and time.",
  },
  meteor: {
    story: "meteors",
    label: "Find dark hours",
    note: "The streaks show how meteors appear to radiate from Gemini. Meteor Nights calculates when the sky above your city is dark and moonless.",
  },
  orbit: {
    story: "orbit",
    label: "Find an ISS pass",
    note: "The line shows an example pass. Orbital Pass uses CelesTrak orbital data to predict when and where the station crosses your sky.",
  },
  shadow: {
    story: "shadow",
    label: "See the eclipse path",
    note: "This sequence compresses the eclipse phases. Follow NASA’s predicted path for 2 August 2027 and check the view from your city.",
  },
  sun: {
    story: "sun",
    label: "Check solar activity",
    note: "The arcs illustrate activity over a NASA solar image from 10 September 2025. Sun Watch shows dated solar wind and GOES X-ray measurements.",
  },
  lights: {
    story: "lights",
    label: "Compare satellite views",
    note: "The divider changes the brightness of one illustration. NASA Black Marble images show Puerto Rico before and after Hurricane Maria.",
  },
  transit: {
    story: "sky",
    label: "Explore tonight’s sky",
    note: "The mountain horizon is illustrative. Tonight’s Sky calculates the direction and altitude of the Moon and planets above your city.",
  },
  storm: {
    story: "katrina",
    label: "Follow Katrina’s track",
    note: "The storm and track are illustrations. NOAA’s 2005 record gives Katrina’s position, wind speed and pressure as it crossed the Gulf.",
  },
  quake: {
    story: "rupture",
    label: "Explore Tōhoku",
    note: "The rings illustrate different wave speeds. Compare recorded arrivals at seismic stations and explore the USGS fault model.",
  },
  lava: {
    story: "kilauea",
    label: "See lava flow maps",
    note: "The crater and flow profile are illustrations. Dated USGS maps trace lava from Fissure 8 to Kapoho Bay in 2018.",
  },
  strike: {
    story: "megaflash",
    label: "Inspect lightning pulses",
    note: "The flash and pulse trace are illustrations. GOES-16 recorded optical detections across five states during the 2017 megaflash.",
  },
  fire: {
    story: "fire",
    label: "See heat detections",
    note: "The contours are illustrative. NASA FIRMS shows heat detections from 2021 in the northern Sierra, which cannot establish a fire perimeter.",
  },
  water: {
    story: "drifter",
    label: "Follow a recorded buoy",
    note: "The lines illustrate ocean currents. Follow recorded buoy positions from NOAA’s Global Drifter Program.",
  },
  weather: {
    story: "atmospheric-river",
    label: "See vapor forecasts",
    note: "The ribbons illustrate moisture in motion. NOAA’s GFS model forecasts the direction and strength of water vapor transport over the North Pacific.",
  },
};

const archive: Evidence[] = [
  {
    ...scenes.storm,
    note: "This storm portrait is an illustration. Track Katrina’s wind and pressure in NOAA’s 2005 record.",
  },
  {
    ...scenes.quake,
    note: "The globe locates the 2011 earthquake off Japan. Compare its recorded arrival times at seismic stations.",
  },
  {
    ...scenes.lava,
    note: "This crater is an illustration. Dated USGS maps show where lava reached the coast in 2018.",
  },
  {
    story: "tonga",
    label: "Explore Tonga’s wave",
    note: "The globe illustrates the region. Compare satellite scans of the 2022 eruption with pressure readings from stations around the world.",
  },
];

export function filmEvidence(id: string, progress: number): Evidence | undefined {
  if (id !== "time") return Object.hasOwn(scenes, id) ? scenes[id] : undefined;
  const position = Math.min(1, Math.max(0, progress));
  return archive[Math.round(position * (archive.length - 1))];
}
