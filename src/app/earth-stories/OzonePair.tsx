import type { StoryFrame } from "./types";

export function OzonePair({
  frame,
  comparing,
  toggle,
  status,
  retry,
}: {
  frame: Pick<StoryFrame, "ozoneAreas" | "pairedImage">;
  comparing: boolean;
  toggle: () => void;
  status: string;
  retry: () => void;
}) {
  return (
    <div className="ozone-comparison">
      <button type="button" className="ozone-action" aria-pressed={comparing} onClick={toggle}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
          <circle cx="12" cy="12" r="8.8" />
          <path d="M12 3.2v17.6m0-16.9a8.1 8.1 0 0 1 0 16.2Z" fill="currentColor" stroke="none" />
        </svg>
        {comparing ? "Close season comparison" : "Compare 2006 and 2019"}
      </button>
      {comparing && (
        <>
          <p>Ozone-hole area · million km²</p>
          <dl>
            {frame.ozoneAreas?.map(({ year, area }) => (
              <div key={year}>
                <dt>{year}</dt>
                <dd>{area === null ? "No estimate" : area.toFixed(2)}</dd>
              </div>
            ))}
          </dl>
          <p>
            {status === "loading" ? (
              "Loading the matching scan…"
            ) : status === "failed" ? (
              <>
                Matching scan unavailable.{" "}
                <button type="button" onClick={retry}>
                  Retry
                </button>
              </>
            ) : !frame.pairedImage ? (
              "Matching scan unavailable."
            ) : (
              "Drag the meridian. Gaps mark missing satellite coverage."
            )}
          </p>
        </>
      )}
    </div>
  );
}
