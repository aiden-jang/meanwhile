import { useLayoutEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { createPortal } from "react-dom";
import { useNarrow } from "./useNarrow";

function ProjectionLabel({ map }: { map: boolean }) {
  return (
    <>
      <svg
        width="19"
        height="19"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.55"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {map ? (
          <path d="m2.5 5.5 6-2.5 7 2.5 6-2.5v15.5l-6 2.5-7-2.5-6 2.5zM8.5 3v15.5m7-13V21" />
        ) : (
          <>
            <circle cx="12" cy="12" r="9.5" />
            <ellipse cx="12" cy="12" rx="4.3" ry="9.5" />
            <path d="M2.5 12h19" />
          </>
        )}
      </svg>
      <span>{map ? "Map" : "Globe"}</span>
    </>
  );
}

export function ProjectionSwitch({
  flat,
  setFlat,
  visible,
}: {
  flat: boolean;
  setFlat: Dispatch<SetStateAction<boolean>>;
  visible: boolean;
}) {
  const narrow = useNarrow();
  const [target, setTarget] = useState<HTMLElement | null>(null);
  const restoreFocus = useRef<string>();
  const controls = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const next = narrow ? document.querySelector<HTMLElement>(".canvas-information") : null;
    if (next === target) return;
    const active = document.activeElement;
    if (active && controls.current?.contains(active)) restoreFocus.current = active.id;
    setTarget(next);
  }, [narrow, target]);
  useLayoutEffect(() => {
    if (restoreFocus.current) document.getElementById(restoreFocus.current)?.focus({ preventScroll: true });
    restoreFocus.current = undefined;
  }, [target]);
  const control = (
    <div ref={controls} className="explore-world-controls" hidden={!visible && !target}>
      <div className="projection-switch" role="group" aria-label="Projection" data-flat={flat}>
        <span className="projection-current" aria-current="true">
          <ProjectionLabel map={flat} />
        </span>
        <button
          type="button"
          id="view-projection"
          title={flat ? "Switch to globe" : "Switch to map"}
          onClick={() => setFlat((value) => !value)}
          aria-description={flat ? "Switch to globe" : "Switch to map"}
        >
          <ProjectionLabel map={!flat} />
        </button>
      </div>
    </div>
  );
  return target ? createPortal(control, target) : control;
}
