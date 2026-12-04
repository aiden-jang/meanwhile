import { useMemo } from "react";
import { refreshAnnotations } from "../../globe/annotationInput";
import type { CameraState } from "../../globe/controls";
import type { DriftLeg, ObservationFrame, ObservationView } from "./types";

const arriveAtTrack = () => {};

export function useDrifterTrack(frames: readonly ObservationFrame[], seek: (at: number) => void) {
  return useMemo<Pick<ObservationView, "pickMarks" | "showPlateBoundaries" | "arrive"> | undefined>(() => {
    if (!frames.length) return undefined;
    const fixes = frames.flatMap(({ at, marks }) => (marks?.[0] ? [{ ...marks[0], at }] : []));
    return {
      pickMarks: {
        points: fixes,
        select: (index) => {
          const fix = fixes[index];
          if (fix) seek(fix.at);
        },
      },
      showPlateBoundaries: false,
      arrive: arriveAtTrack,
    };
  }, [frames, seek]);
}

export function DrifterTrack({
  overview,
  leg,
  nextLeg,
  seek,
  fix,
  pause,
}: {
  overview: CameraState;
  leg: DriftLeg | undefined;
  nextLeg: DriftLeg | undefined;
  seek: (time: number) => void;
  fix: CameraState | undefined;
  pause: () => void;
}) {
  const focus = (pose: CameraState) => {
    pause();
    refreshAnnotations(pose);
  };
  return (
    <div className="observatory-actions" role="group" aria-label="Drifter framing">
      <button type="button" onClick={() => focus(overview)}>
        Show the full track
      </button>
      {fix && (
        <button type="button" onClick={() => focus(fix)}>
          Focus this fix
        </button>
      )}
      {nextLeg && (
        <button type="button" onClick={() => seek(nextLeg.points[0]!.at)}>
          Next recorded leg · {nextLeg.location}
        </button>
      )}
      {!!leg?.precedingGapDays && (
        <small className="observation-note">{leg.precedingGapDays}-day gap before this leg</small>
      )}
    </div>
  );
}
