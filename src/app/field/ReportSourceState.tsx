import type { FeedRow } from "../feedStatus";
import { layerTime } from "../layerTime";

export function ReportSourceState({
  source,
  hasReports,
  retry,
}: {
  source: FeedRow | undefined;
  hasReports: boolean;
  retry: () => void;
}) {
  if (!source || (source.state !== "pending" && source.state !== "failed")) return null;
  const failed = source.state === "failed";
  return (
    <div className="report-source-state">
      <p role="status">
        {failed ? "GDACS didn’t respond." : "Checking GDACS…"}
        {source.lastCheck !== undefined && hasReports && (
          <>
            {" Reports fetched "}
            <time dateTime={new Date(source.lastCheck).toISOString()}>{layerTime(source.lastCheck)}</time>.
          </>
        )}
      </p>
      {failed && (
        <button type="button" className="layer-solo" onClick={retry}>
          Check again
        </button>
      )}
    </div>
  );
}
