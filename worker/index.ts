import { livePreview } from "./livePreview";
import { handleAnalytics, type AnalyticsBindings } from "../analytics/worker";
import { relayObservation } from "./observations";
import { approximateLocation } from "./location";
interface Env extends AnalyticsBindings {
  ASSETS: { fetch(request: Request): Promise<Response> };
}
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname.startsWith("/share/live/") || pathname.startsWith("/share/day/")) {
      const preview = await livePreview(request, env.ASSETS);
      if (preview) return preview;
    }
    if (pathname === "/api/location") return approximateLocation(request);
    if (pathname === "/api/analytics") return handleAnalytics(request, env);
    if (pathname.startsWith("/api/observations/"))
      return relayObservation(request, (caches as CacheStorage & { default: Cache }).default);
    return env.ASSETS.fetch(request);
  },
};
