import { useEffect, useState } from "react";
import { loadFlashStage, preparedFlashStage } from "./loadFlashStage";
import { leaveFlashPrint } from "./flashPrintPins";
import { bounds, lines, trace } from "./flashTimeline";
import { seconds, windowAtStep } from "./flashReadings";
import type { VisitEvidence } from "../visitor/visitEvidence";
import infrared from "./infrared.webp";
import "./saved-flash.css";

// Project the published trace and the infrared scan into the same small geographic frame.
const x = (lon: number) => (lon + 103.7) * 22;
const y = (lat: number) => (40.3 - lat) * 26.5;
const xy = (lon: number, lat: number) => `${x(lon).toFixed(1)} ${y(lat).toFixed(1)}`;
const boundaries = lines
  .map((line) => line.map(([lon, lat], i) => (i ? "L" : "M") + xy(lon!, lat!)).join(""))
  .join("");
const points = trace.map(([, lon, lat]) => `M${xy(lon, lat)}h.1`);
const wholeTrace = points.join("");
const cities = [
  ["Dallas", -96.797, 32.777],
  ["Kansas City", -94.579, 39.1],
] as const;

export function SavedFlashPrint({
  step,
  evidence,
  id,
  onOpen,
  disabled,
}: {
  step: number;
  evidence: VisitEvidence;
  id: string;
  onOpen: () => void;
  disabled: boolean;
}) {
  const [opening, setOpening] = useState<"idle" | "waiting" | "error">("idle");
  useEffect(() => {
    void loadFlashStage().catch(() => {});
  }, []);
  async function openPrint(button: HTMLButtonElement) {
    if (opening === "waiting") return;
    if (!preparedFlashStage()) {
      setOpening("waiting");
      try {
        await loadFlashStage();
      } catch {
        if (button.isConnected) setOpening("error");
        return;
      }
      if (!button.isConnected) return;
    }
    leaveFlashPrint(button, step);
    onOpen();
  }
  const sample = windowAtStep(step);
  const selected = points
    .filter((_, i) => trace[i]![0] >= sample.start && trace[i]![0] < sample.end)
    .join("");
  return (
    <article className="saved-flash-print" aria-label="Megaflash saved evidence">
      <button
        id={id}
        type="button"
        onClick={(event) => void openPrint(event.currentTarget)}
        aria-busy={opening === "waiting"}
        aria-disabled={opening === "waiting" || undefined}
        disabled={disabled}
        aria-label="Reopen this moment"
        aria-describedby={`${id}-time`}
      >
        <span className="saved-flash-impression">
          <svg viewBox="0 0 320 245" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
            <image
              href={infrared}
              x={x(bounds[0]!)}
              y={y(bounds[3]!)}
              width={x(bounds[2]!) - x(bounds[0]!)}
              height={y(bounds[1]!) - y(bounds[3]!)}
              preserveAspectRatio="none"
              opacity=".64"
            />
            <path d={boundaries} fill="none" stroke="#d7c4db" strokeOpacity=".5" strokeWidth=".65" />
            <path
              d={wholeTrace}
              fill="none"
              stroke="#d6cde4"
              strokeWidth="1.08"
              strokeOpacity=".46"
              strokeLinecap="round"
            />
            <path d={selected} fill="none" stroke="#2c2437" strokeWidth="4.6" strokeLinecap="round" />
            <path
              className="saved-flash-active"
              d={selected}
              fill="none"
              stroke="#f5e0ff"
              strokeWidth="2.75"
              strokeLinecap="round"
            />
            {cities.map(([name, lon, lat]) => (
              <g key={name} transform={`translate(${x(lon)}, ${y(lat)})`}>
                <circle data-print-city={name} r="1.8" stroke="#ede5f2" fill="#15202b" />
                <text x={name === "Dallas" ? -6 : 6} y="3" textAnchor={name === "Dallas" ? "end" : "start"}>
                  {name}
                </text>
              </g>
            ))}
          </svg>
          <span>
            GOES-16 <i>/</i> GLM
          </span>
        </span>
        <span className="saved-flash-name">
          Megaflash <span aria-hidden="true">↗</span>
        </span>
        <span className="saved-flash-location">Southern Plains · 22 October 2017</span>
        <span className="saved-flash-measure" id={`${id}-time`}>
          <strong>
            {seconds(sample.start)}–{seconds(sample.end)} <small>s</small>
          </strong>
          <span>{sample.count} trace samples</span>
        </span>
      </button>
      {opening !== "idle" && (
        <p role="status" className="saved-flash-status">
          {opening === "waiting"
            ? "Preparing the optical study…"
            : "The study couldn’t load. Select the print to try again."}
        </p>
      )}
      <a href={evidence.url} target="_blank" rel="noreferrer">
        {evidence.source}
      </a>
    </article>
  );
}
