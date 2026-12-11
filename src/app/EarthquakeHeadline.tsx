export function EarthquakeHeadline({
  time,
  loading,
  count,
  coverage,
  moment,
  replaying,
}: {
  time: string;
  loading: string | null;
  count: number;
  coverage: string;
  moment: string | null;
  replaying: boolean;
}): JSX.Element {
  return (
    <div className="q-stat" data-rail="headline">
      <p className={time.startsWith("Archive") ? "view-mode q-coverage" : "view-mode sr-only"}>
        <span className="sr-only">Earthquakes · View time </span>
        {time}
      </p>
      {loading ? (
        <p className="q-coverage" role="status">
          {loading}
        </p>
      ) : (
        <>
          <div className="q-stat-line">
            <strong className="q-count" data-event-count>
              {count.toLocaleString("en-GB")}
            </strong>
            <span className="q-count-unit">{count === 1 ? "earthquake" : "earthquakes"}</span>
          </div>
          <p className="q-coverage">
            {moment ? `${replaying ? "Replaying" : "Paused"} · ${moment}` : coverage}
          </p>
        </>
      )}
    </div>
  );
}
