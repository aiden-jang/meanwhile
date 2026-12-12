import { lunarTraverses } from "../../sources/moonfall/traverses";
import { useLayoutEffect, useSyncExternalStore } from "react";
import { refreshAnnotations } from "../../globe/annotationInput";
import type { MoonfallView } from "../../globe/moonfall/scene";

export function MoonfallReadout({ view, wake }: { view: MoonfallView; wake: () => void }): JSX.Element {
  const { phase, flying, eva, station, turning } = useSyncExternalStore(view.subscribe, view.read);
  const stops = lunarTraverses[eva]!.stations;
  useLayoutEffect(() => refreshAnnotations(), [view, eva, flying]);
  return (
    <div className="observatory-stage" data-stage="moonfall" role="group" aria-label="Lunar view">
      <span className="sr-only">{phase}</span>
      {!flying && (
        <div
          className="moonfall-stops"
          role="group"
          aria-label="Stops on the traverse"
          data-turning={turning || undefined}
        >
          {stops.map((name, index) => (
            <button
              key={name}
              type="button"
              aria-label={`Inspect ${name}`}
              title={name}
              aria-pressed={index === station}
              onClick={() => {
                view.stopAt(index);
                wake();
              }}
            >
              <span aria-hidden="true">{name}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
