import { StoryLoading } from "./StoryLoading";
import { createViewBundle } from "./useViewBundle";

const useExplorerBundle = createViewBundle(() => import("./ExplorerPanels"));

export function useExplorerPanels(exploring: boolean) {
  const bundle = useExplorerBundle(exploring);
  return { panels: bundle?.view, failed: !!bundle?.error };
}

export function ExplorerStatus({ failed, onHome }: { failed: boolean; onHome: () => void }) {
  if (!failed)
    return (
      <div data-explorer-loading="">
        <StoryLoading>Opening Explore…</StoryLoading>
      </div>
    );
  return (
    <section className="story-unavailable" aria-label="Explore unavailable">
      <p role="alert">Explore couldn’t load.</p>
      <div className="observatory-actions">
        <button type="button" onClick={onHome}>
          Back to home
        </button>
        <button type="button" onClick={() => window.location.reload()}>
          Try again
        </button>
      </div>
    </section>
  );
}
