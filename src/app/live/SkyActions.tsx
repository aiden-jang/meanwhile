import { Studio } from "./Studio";
import { Sheet } from "./EarthControls";
import { useState } from "react";
import { useStoryNavigation } from "../journeys/StoryNavigation";
import { skySelection } from "./skySelection";
import type { Evening, SkyReading } from "./evening";

export function SkyActions({ night, when, reading }: { night: Evening; when: number; reading: SkyReading }) {
  const nav = useStoryNavigation();
  const [share, setShare] = useState(false);
  const { position, story } = skySelection(night, when, reading.target);
  function open() {
    if (position.shower)
      nav?.resume(
        { id: "meteors", seen: Date.now(), position: { sky: position, moment: story } },
        "live-more",
      );
    else nav?.openSkyAt(position, "live-more");
  }
  return (
    <div className="sky-actions">
      <button type="button" aria-haspopup="dialog" onClick={() => setShare(true)}>
        Share sky ↗
      </button>
      <button type="button" disabled={!!nav?.unavailable(story.id)} onClick={open}>
        Open After Dark →
      </button>
      {share && (
        <Sheet title="Share sky." close={() => setShare(false)} studio>
          <Studio sky={{ night, when, reading }} />
        </Sheet>
      )}
    </div>
  );
}
