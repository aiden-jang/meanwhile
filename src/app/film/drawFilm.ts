import { filmCanvas } from "./filmCanvas";
import { currents, hurricane, lava, lightning, stars, wavefronts, wildfire } from "./filmEarth";
import { aurora, cityLights, eclipse, meteors, orbit, solarLoops, transit } from "./filmSky";
import { sceneProgress } from "./filmTime";

export function drawFilm(
  ctx: CanvasRenderingContext2D,
  id: string,
  phone: boolean,
  progress: number,
  color: string,
): void {
  const view = filmCanvas(ctx, phone, color);
  const p = sceneProgress(progress);
  ctx.clearRect(0, 0, view.width, view.height);
  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  try {
    switch (id) {
      case "aurora":
        return aurora(view, p);
      case "meteor":
        return meteors(view, p);
      case "orbit":
        return orbit(view, p);
      case "shadow":
        return eclipse(view, p);
      case "sun":
        return solarLoops(view, p);
      case "lights":
        return cityLights(view, p);
      case "transit":
        return transit(view, p);
      case "storm":
        return hurricane(view, p);
      case "quake":
        return wavefronts(view, p);
      case "lava":
        return lava(view, p);
      case "strike":
        return lightning(view, p);
      case "fire":
        return wildfire(view, p);
      case "water":
      case "weather":
        return currents(view, p, id === "weather");
      case "ambient":
        return stars(view, p);
      case "time":
        if (Math.round(p * 3) === 1) view.mark(...view.project(529, 518), "Japan", 32, -70);
    }
  } finally {
    ctx.restore();
  }
}
