import { lazy, useLayoutEffect } from "react";
import type { GlobeProps } from "./GlobeProps";
import { prepareLand } from "../geo/prepareLand";
import { GlobeUnavailable } from "./GlobeUnavailable";

function DownloadFailed({ onReady }: GlobeProps) {
  useLayoutEffect(() => {
    onReady(null);
  }, [onReady]);
  // A new document clears failed module imports and picks up any newer asset URLs.
  return <GlobeUnavailable reason="download" onRetry={() => window.location.reload()} />;
}

export const LazyGlobe = lazy(() =>
  // Vite waits for CSS before importing a module. Fetch both together, then mount once.
  Promise.all([import("./Globe"), prepareLand(), import("./globe-styles.css")]).then(
    ([{ Globe }, land]) => ({ default: (props: GlobeProps) => <Globe {...props} land={land} /> }),
    () => ({ default: DownloadFailed }),
  ),
);
