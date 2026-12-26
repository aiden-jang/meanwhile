import { loadStars, type StarTable } from "../../../geo/stars";
import { mountainPlate, nightPlate, plate } from "./landscape";
import { catalogueTracks, type Track, type TrailSite } from "./projection";
import { exposure, shades } from "./exposure";
export { trailDuration, trailSites } from "./projection";

function tips(ctx: CanvasRenderingContext2D, tracks: Track[], brightness: number) {
  const vivid = brightness >= 0.7;
  const size = 0.55 + brightness * 0.81;
  ctx.beginPath();
  for (const { x, y } of tracks) {
    ctx.moveTo(x + size, y);
    ctx.arc(x, y, size, 0, 2 * Math.PI);
  }
  if (vivid) {
    ctx.lineWidth = 8;
    ctx.globalAlpha = 0.035;
    ctx.stroke();
    ctx.lineWidth = 3.2;
    ctx.globalAlpha = 0.08;
    ctx.stroke();
  }
  ctx.globalAlpha = Math.min(1, 0.51 + brightness * 0.77);
  ctx.fill();
}

function prepare(site: TrailSite, width: number, height: number, density: number, stars: StarTable) {
  const starsInFrame = catalogueTracks(site, width, height, stars);
  const { camera, groups, reference } = starsInFrame;
  const sky = nightPlate(width, height, site);
  const ridge = mountainPlate(width, height, site, density);
  const scale = Math.min(1, Math.max(0.7, Math.min(width, height) / 620));
  const r = camera.extent;
  const pinpoints = plate(2 * r, 2 * r, Math.min(900 / r, Math.max(density, 1.5)));
  pinpoints.translate(r, r);
  pinpoints.globalCompositeOperation = "lighter";
  groups.forEach((tracks, i) => {
    if (!tracks.length) return;
    pinpoints.strokeStyle = pinpoints.fillStyle = "#" + shades[i % 3]!.toString(16);
    tips(pinpoints, tracks, (Math.floor(i / 3) / 7) * scale);
  });
  // Keep the brush and the light buffer bounded, even on high-DPI monitors.
  const field = plate(width, height, Math.min(1.5, density, Math.sqrt(1_250_000 / (width * height))));
  const pixels = field.createImageData(field.canvas.width, field.canvas.height);
  const expose = exposure(pixels, starsInFrame, scale);
  let previous = 0;
  return {
    site,
    width,
    height,
    density,
    paint(ctx: CanvasRenderingContext2D, elapsed: number, single: boolean) {
      const turn = camera.turn(elapsed);
      if (!single && previous !== turn) {
        expose(turn);
        field.putImageData(pixels, 0, 0);
        previous = turn;
      }
      ctx.drawImage(sky, 0, 0, width, height);
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      if (!single && turn !== 0) ctx.drawImage(field.canvas, 0, 0, width, height);
      ctx.translate(camera.x, camera.y);
      ctx.globalAlpha = single ? 1 : 0.85;
      ctx.rotate(turn);
      ctx.drawImage(pinpoints.canvas, -r, -r, 2 * r, 2 * r);
      ctx.restore();
      ctx.drawImage(ridge.image, 0, ridge.top, width, height - ridge.top);
      const angle = reference.angle + turn;
      return {
        x: camera.x + Math.cos(angle) * reference.radius,
        y: camera.y + Math.sin(angle) * reference.radius,
      };
    },
    release() {
      sky.width = ridge.image.width = field.canvas.width = pinpoints.canvas.width = 0;
    },
  };
}

export async function createTrailRenderer() {
  const stars = await loadStars();
  let view: ReturnType<typeof prepare> | undefined;
  function dispose() {
    view?.release();
    view = undefined;
  }
  return {
    draw(
      ctx: CanvasRenderingContext2D,
      width: number,
      height: number,
      site: TrailSite,
      elapsedMs: number,
      single = false,
    ) {
      if (width <= 0 || height <= 0) return { x: 0, y: 0 };
      const density = Math.max(1, Math.min(2, ctx.getTransform().a));
      if (
        !view ||
        view.width !== width ||
        view.height !== height ||
        view.site !== site ||
        view.density !== density
      ) {
        dispose();
        view = prepare(site, width, height, density, stars);
      }
      return view.paint(ctx, elapsedMs, single);
    },
    dispose,
  };
}
