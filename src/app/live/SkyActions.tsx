import { ShareActions } from "./MomentActions";
import { useRef } from "react";
import { useStoryNavigation } from "../journeys/StoryNavigation";
import { skySelection } from "./skySelection";
import type { Evening, SkyReading } from "./evening";

export function SkyActions({
  night,
  when,
  target,
}: {
  night: Evening;
  when: number;
  target: SkyReading["target"];
}) {
  const nav = useStoryNavigation();
  const popup = useRef<HTMLDialogElement>(null);
  const { position, story, hash } = skySelection(night, when, target);
  const url = new URL("/#" + hash, location.origin).href;
  const title = night.city.name + " · " + night.clock(when) + " · " + target.name;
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
      <button type="button" aria-haspopup="dialog" onClick={() => popup.current?.showModal()}>
        Share sky ↗
      </button>
      <button type="button" disabled={!!nav?.unavailable(story.id)} onClick={open}>
        Open After Dark →
      </button>
      <dialog
        className="moment-panel"
        ref={popup}
        aria-labelledby="sky-share-heading"
        onClick={(e) => {
          if (e.currentTarget === e.target) popup.current?.close();
        }}
      >
        <div>
          <button
            type="button"
            className="live-close"
            aria-label="Close"
            onClick={() => popup.current?.close()}
          >
            ×
          </button>
          <h2 id="sky-share-heading">Share sky.</h2>
          <p>{title}</p>
          <p>
            Open the same city, time and direction in After Dark.{" "}
            {target.kind === "aurora" ? "Aurora forecasts update separately." : ""}
          </p>
          <ShareActions key={hash} payload={{ url, title, text: title }} success="Sky shared." />
        </div>
      </dialog>
    </div>
  );
}
