import { horizon, midnightReading, project } from "./sunPath";
import { landscape } from "./landscape";
import { atmosphere, paintLight } from "./light";
export { midnightDates, midnightSite, midnightReading, midnightPosition } from "./sunPath";

export function createMidnight() {
  let cache: ReturnType<typeof landscape> | undefined;
  return {
    draw(ctx: CanvasRenderingContext2D, width: number, height: number, index: number, p: number) {
      const { altitude, azimuth } = midnightReading(index, p);
      const position = project(width, height, azimuth, altitude);
      if (width < 1 || height < 1) return position;
      const ratio = Math.min(2, Math.max(1, ctx.getTransform().a));
      if (!cache || cache.width !== width || cache.height !== height || cache.ratio !== ratio) {
        cache?.dispose();
        cache = landscape(width, height, ratio);
      }
      const line = height * horizon;
      ctx.save();
      atmosphere(ctx, width, height, line, altitude);
      paintLight(ctx, width, height, line, position, altitude, p);
      cache.paint(ctx, altitude);
      ctx.restore();
      return position;
    },
    dispose() {
      cache?.dispose();
      cache = undefined;
    },
  };
}
