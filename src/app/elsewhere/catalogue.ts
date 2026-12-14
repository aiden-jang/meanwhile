import type { ElsewhereId } from "../film/filmIds";

interface Scene {
  title: string;
  art: string;
  color: string;
  note: string;
}

export const elsewhere: Record<ElsewhereId, Scene> = {
  two: {
    title: "Two worlds",
    art: "sky3",
    color: "#ffd39e",
    note: "Move the clock through September 24 in New York. Tokyo is 13 hours ahead on this date. The two skylines show the same moment, with illustrated light and shadows.",
  },
  daylight: {
    title: "24 hours on Earth",
    art: "day",
    color: "#ffce90",
    note: "Follow an idealized March equinox in UTC. The line marks the boundary between the sunlit and dark sides of Earth. The model leaves out weather and twilight.",
  },
  flight: {
    title: "New York to Tokyo",
    art: "ocean",
    color: "#abf7f0",
    note: "This simulated flight follows the shortest route on a sphere. The distance is an estimate. Actual flights can take different routes depending on winds and airspace.",
  },
  mine: {
    title: "My Earth",
    art: "sky0",
    color: "#ffd09d",
    note: "Choose a city to see the local time based on your device clock. Keep your favorites on this device. The skylines and northern lights are illustrations.",
  },
  recap: {
    title: "Since you left",
    art: "earth2",
    color: "#9cf7d0",
    note: "See estimated sunrises and sunsets since your last recorded visit. If no events are available, a sample night shows three illustrated moments.",
  },
  listen: {
    title: "Atmospheric audio",
    art: "sky1",
    color: "#c4d5ff",
    note: "Choose wind, rain or ocean and press play. Your device generates the stereo sound as you listen. Start with the volume low.",
  },
  orbiting: {
    title: "Planetary screensaver",
    art: "polar",
    color: "#ffd39e",
    note: "Watch a rotating model of Earth beside a UTC clock. Rotation is sped up. Hide the controls for a clear view, then tap or press Escape to bring them back.",
  },
  post: {
    title: "Living postcards",
    art: "night",
    color: "#ffd39e",
    note: "Pick a crop and save both illustrated skylines in one animated HTML file. Open it in a browser to play it offline. No upload is required.",
  },
};
