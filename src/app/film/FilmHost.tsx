import { lazy, Suspense, useLayoutEffect, useRef, useState } from "react";
import { useStoryNavigation } from "../journeys/StoryNavigation";
import { holdReadingLocation } from "../viewLocation";
import { useFilm, selectFilm } from "./filmLocation";
import type { CinemaId } from "./filmIds";
import { StoryBoundary } from "../StoryBoundary";

export type CinemaPanel = "index" | "notes" | "quiet" | null;
const Theatre = lazy(() => import("./Theatre"));
export function FilmHost() {
  const id = useFilm();
  return id ? <FilmDialog id={id} /> : null;
}

function FilmDialog({ id }: { id: CinemaId }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [origin] = useState<string>(() => history.state?.filmOrigin || "");
  const closing = useRef(false);
  const navigation = useStoryNavigation();
  const [panel, setPanel] = useState<CinemaPanel>(null);
  useLayoutEffect(() => {
    const release = holdReadingLocation();
    const node = dialog.current!;
    node.showModal();
    return () => {
      node.close();
      release();
      document.getElementById(origin)?.focus({ preventScroll: true });
    };
  }, [origin]);
  function exit(story?: string) {
    if (closing.current) return;
    closing.current = true;
    const follow = () => {
      if (story && navigation?.active !== story) navigation?.open(story, origin || "watch-landing");
    };
    if (origin && history.state?.filmOrigin === origin) {
      if (story) window.addEventListener("popstate", follow, { once: true });
      history.back();
    } else {
      selectFilm(null);
      follow();
    }
  }
  return (
    <dialog
      ref={dialog}
      className="film-dialog"
      aria-label="Meanwhile Cinema"
      onCancel={(event) => {
        event.preventDefault();
        if (panel) setPanel(null);
        else exit();
      }}
      onKeyDown={(event) => event.stopPropagation()}
    >
      <StoryBoundary resetKey={id} onHome={() => exit()}>
        <Suspense
          fallback={
            <button type="button" className="film-loading" onClick={() => exit()}>
              Opening Cinema… · Close
            </button>
          }
        >
          <Theatre key={id} id={id} panel={panel} setPanel={setPanel} exit={exit} />
        </Suspense>
      </StoryBoundary>
    </dialog>
  );
}
