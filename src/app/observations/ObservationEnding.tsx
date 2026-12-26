import type { ReactNode } from "react";
import { ExperienceEnding } from "../journeys/ExperienceEnding";
import { SaveVisit } from "../visitor/VisitShelf";
import { ShareMoment } from "./StorySession";

type EndingProps = {
  showFinding?: boolean;
  autoRevealFinding?: boolean;
  showLocation?: boolean;
  showSave?: boolean;
  sharing?: boolean;
  ending?: boolean;
  children?: ReactNode;
};

export function ObservationEnding({
  sharing = true,
  ending = true,
  showSave = true,
  children,
  ...options
}: EndingProps) {
  return (
    <div className="observation-ending">
      <div className="reading-actions">
        {sharing && <ShareMoment showIcon />}
        {ending && showSave && <SaveVisit showIcon />}
      </div>
      {ending && <ExperienceEnding {...options} showSave={false} />}
      {children}
    </div>
  );
}
