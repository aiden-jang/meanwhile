import { useEffect, useRef, useState } from "react";
import { StoryThumbnail } from "../StoryThumbnail";
import type { Visit } from "./library";

export const reefReading = "reading:florida-keys-heat";
export const reefPlace = { lon: -81.4, lat: 24.4, label: "Florida Keys" };

export function FindReefResult({
  primary,
  map,
  choose,
  resume,
}: {
  primary: boolean;
  map: boolean;
  choose: (key: string, next: () => void) => void;
  resume: (visit: Visit, recent: boolean) => void;
}) {
  const pending = useRef<Promise<void>>();
  const [status, setStatus] = useState<"ready" | "loading" | "error">("ready");
  function prepare() {
    return (pending.current ??= Promise.all([
      import("../earth-stories/EarthStory"),
      import("../earth-stories/atlasStories"),
      import("../earth-stories/atlasOcean").then((m) => m.reefArchive()),
    ])
      .then(() => {})
      .catch((error) => {
        pending.current = undefined;
        throw error;
      }));
  }
  useEffect(() => {
    void prepare().catch(() => {});
  }, []);
  async function open(button: HTMLButtonElement) {
    if (status === "loading") return;
    setStatus("loading");
    try {
      await prepare();
    } catch {
      if (button.isConnected) setStatus("error");
      return;
    }
    if (!button.isConnected || !button.closest("dialog")?.open) return;
    choose(reefReading, () =>
      resume(
        { id: "reef", seen: Date.now(), position: { moment: { id: "reef", choice: "2023 archive", map } } },
        false,
      ),
    );
    setStatus("ready");
  }
  return (
    <section className="find-results" aria-label="Recorded observations">
      <h3>Recorded observations</h3>
      <button
        type="button"
        className="find-result find-story-result"
        data-find-result={reefReading}
        data-find-primary={primary || undefined}
        aria-busy={status === "loading" || undefined}
        onClick={(e) => void open(e.currentTarget)}
      >
        <StoryThumbnail id="reef" />
        <span>
          <strong>Heat off the Florida Keys</strong>
          <small aria-live="polite">
            {status === "loading"
              ? "Opening the heat record…"
              : status === "error"
                ? "Couldn’t load the record. Tap to retry."
                : "June–October 2023 · NOAA Coral Reef Watch"}
          </small>
        </span>
        <span aria-hidden="true">→</span>
      </button>
    </section>
  );
}
