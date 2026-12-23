import { lazy, Suspense } from "react";
import type { ObservatoryProps } from "./observatoryProps";
import { StoryBoundary } from "./StoryBoundary";
import { StoryLoading } from "./StoryLoading";
export type { ObservatoryProps } from "./observatoryProps";

const Observatory = lazy(() => import("./Observatory"));

export function LazyObservatory({ openLive, ...props }: ObservatoryProps & { openLive: () => void }) {
  return (
    <StoryBoundary
      resetKey={props.views.navigation.key}
      onHome={props.views.landing ? openLive : props.onHome}
    >
      <Suspense
        fallback={
          <div className="observatory-sidebar">
            <StoryLoading>Opening the observatory…</StoryLoading>
          </div>
        }
      >
        <Observatory {...props} />
      </Suspense>
    </StoryBoundary>
  );
}
