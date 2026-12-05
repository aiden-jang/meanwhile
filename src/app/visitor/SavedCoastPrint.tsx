import strip from "../../sources/observations/rain-coast/transect.png";
import { rainArchiveTimes } from "../observations/rainCoastRecord";
import { savedCoastScan } from "./savedCoastScan";
import "./saved-coast-print.css";

type CoastScan = NonNullable<ReturnType<typeof savedCoastScan>>;

export function SavedCoastPrint({
  scan,
  id,
  reopen,
  disabled,
}: {
  scan: CoastScan;
  id: string;
  reopen: () => void;
  disabled: boolean;
}) {
  return (
    <article aria-label="Rainbelt saved evidence" className="saved-coast-print">
      <button
        type="button"
        id={id}
        disabled={disabled}
        onClick={reopen}
        aria-label={`Reopen San Francisco rain at ${scan.time}`}
      >
        <span className="coast-print-date">Rainbelt · 5 Jan 2023</span>
        <strong>San Francisco</strong>
        <span className="coast-print-section" aria-hidden="true">
          <img src={strip} alt="" />
          <i style={{ top: `${(100 * (scan.index + 0.5)) / rainArchiveTimes.length}%` }} />
        </span>
        <span className="coast-print-measure">
          <b>{scan.time}</b>
          <span>{scan.reading}</span>
        </span>
        <span className="coast-print-foot">
          <span>NASA GPM IMERG</span>
          <span>Reopen scan ↗</span>
        </span>
      </button>
    </article>
  );
}
