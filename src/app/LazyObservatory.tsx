import type { ObservatoryProps } from "./observatoryProps";
import { StoryBoundary, useStoryDownloadError } from "./StoryBoundary";
import { StoryLoading } from "./StoryLoading";
import { createViewBundle } from "./useViewBundle";
export type { ObservatoryProps } from "./observatoryProps";

const useObservatoryBundle = createViewBundle(() => import("./Observatory"));

function ObservatoryView(props: ObservatoryProps) {
  const bundle = useObservatoryBundle();
  useStoryDownloadError(bundle?.error);
  if (!bundle?.view)
    return (
      <div className="observatory-sidebar" data-observatory-loading="">
        <StoryLoading>Opening the observatory…</StoryLoading>
      </div>
    );
  const Observatory = bundle.view.default;
  return <Observatory {...props} />;
}

export function LazyObservatory({ openLive, ...props }: ObservatoryProps & { openLive: () => void }) {
  return (
    <StoryBoundary
      resetKey={props.views.navigation.key}
      onHome={props.views.landing ? openLive : props.onHome}
    >
      <ObservatoryView {...props} />
    </StoryBoundary>
  );
}
