import { useEffect, useState } from "react";
import { loadShadowChase, preparedShadowChase } from "../shadow/loadShadowChase";
import type { Visit } from "./library";

export const luxorReading = "reading:luxor-eclipse";

export function FindLuxorResult({
  primary,
  map,
  choose,
  resume,
}: {
  primary: boolean;
  map: boolean;
  choose: (result: string, next: () => void) => void;
  resume: (visit: Visit, recent: boolean) => void;
}) {
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  useEffect(() => {
    void loadShadowChase().catch(() => {});
  }, []);
  async function open(button: HTMLButtonElement) {
    if (status === "loading") return;
    if (!preparedShadowChase()) {
      setStatus("loading");
      try {
        await loadShadowChase();
      } catch {
        if (button.isConnected) setStatus("error");
        return;
      }
    }
    if (!button.isConnected || !button.closest("dialog")?.open) return;
    choose(luxorReading, () =>
      resume(
        {
          id: "shadow",
          seen: Date.now(),
          position: { moment: { id: "shadow", chapter: "luxor-track", city: "Luxor", map } },
        },
        false,
      ),
    );
  }
  return (
    <section className="find-results" aria-label="Predictions">
      <h3>Predictions</h3>
      <button
        type="button"
        className="find-result"
        data-find-result={luxorReading}
        data-find-primary={primary || undefined}
        aria-busy={status === "loading" || undefined}
        onClick={(event) => void open(event.currentTarget)}
      >
        <span>
          <strong>Total eclipse over Luxor</strong>
          <small aria-live="polite">
            {status === "error"
              ? "Couldn’t load the eclipse. Tap to retry."
              : status === "loading"
                ? "Opening eclipse…"
                : "Egypt · 2 August 2027 · Shadow Chase"}
          </small>
        </span>
        <span aria-hidden="true">→</span>
      </button>
    </section>
  );
}
