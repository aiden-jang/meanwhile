export const archiveFrames = [
  { title: "Inside Katrina", art: "earth0" },
  { title: "Tōhoku", art: "ocean" },
  { title: "Kīlauea", art: "earth1" },
  { title: "Tonga", art: "ocean" },
] as const;

export function sceneProgress(value: number) {
  return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
}

function clock(value: number) {
  const ticks = Math.round(value);
  return [Math.floor(ticks / 60), ticks % 60].map((value) => String(value).padStart(2, "0")).join(":");
}
export function filmTime(id: string, progress: number) {
  const p = sceneProgress(progress);
  switch (id) {
    case "aurora":
      return clock((21 * 60 + Math.round(p * 360)) % 1440);
    case "meteor":
      return clock((22 * 60 + Math.round(p * 420)) % 1440);
    case "orbit":
      return clock(p * 360);
    case "shadow":
      return (Math.abs(p - 0.5) < 1 / 480 ? "" : p < 0.5 ? "−" : "+") + clock(Math.abs(p - 0.5) * 240);
    case "sun":
      return clock(p * 60);
    case "lights":
      return Math.round(p * 100) + "%";
    case "transit":
      return Math.round((1 - p) * 400) + " km";
    case "storm":
      return Math.floor(25 + p * 4) + " Aug";
    case "quake":
      return clock(p * 720);
    case "lava":
      return p < 29 / 32 ? 3 + Math.floor(p * 32) + " May" : Math.floor(p * 32) - 28 + " Jun";
    case "strike":
      return (p * 7).toFixed(1) + " s";
    case "fire":
      return clock(720 + 600 * p);
    case "water":
      return "Day " + Math.round(1 + 89 * p);
    case "weather":
      return clock(p * 1440);
    default:
      return "";
  }
}
