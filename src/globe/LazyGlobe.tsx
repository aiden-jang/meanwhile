import { lazy, useLayoutEffect } from "react";
import type { GlobeProps } from "./GlobeProps";
import { GlobeUnavailable } from "./GlobeUnavailable";

function DownloadFailed({ onReady }: GlobeProps) {
  useLayoutEffect(() => {
    onReady(null);
  }, [onReady]);
  // A new document clears failed module imports and picks up any newer asset URLs.
  return <GlobeUnavailable reason="download" onRetry={() => window.location.reload()} />;
}

export const LazyGlobe = lazy(() =>
  import("./Globe").then(
    ({ Globe }) => ({ default: Globe }),
    () => ({ default: DownloadFailed }),
  ),
);
