import { useMemo, useSyncExternalStore, type CSSProperties } from "react";
import type { TonightView } from "../../geo/tonight";
import type { MoonfallView } from "../../globe/moonfall/scene";
import { orbitEnd } from "../../globe/moonfall/approach";
import { PlaybackButton } from "../PlaybackButton";
import { skyTimeFormats } from "../tonight/SkyEarthReading";
import "./flight.css";

const chapters = [
  {
    label: "Local sky",
    at: 0,
    title: (
      <>
        Approach
        <br />
        the Moon
      </>
    ),
    text: "Follow the Moon from tonight’s sky to the last Apollo landing site.",
  },
  {
    label: "Lunar orbit",
    at: 460,
    title: "Lunar orbit",
    text: "Turn toward the valley on the eastern edge of the Sea of Serenity.",
  },
  {
    label: "Landing site",
    at: 1000,
    title: "Taurus–Littrow",
    text: "Follow the rover tracks across the valley floor.",
  },
];

export function FlightControls({
  sky,
  view,
  wake,
}: {
  sky: TonightView;
  view: MoonfallView;
  wake: () => void;
}) {
  const { progress, paused } = useSyncExternalStore(view.subscribe, view.read);
  const clock = useMemo(() => skyTimeFormats(sky.city.zone).clock, [sky.city.zone]);
  const index = progress < 280 ? 0 : progress < orbitEnd * 1000 ? 1 : 2;
  const chapter = chapters[index]!;
  const label =
    index === 0
      ? sky.city.name + " · " + clock.format(sky.at)
      : index === 1
        ? "Moonfall · Near side"
        : "Apollo 17 · Landing site";
  const seek = (next: number) => {
    view.scrubFlight(next);
    wake();
  };
  return (
    <div
      className="lunar-flight"
      style={
        {
          "--flight-progress": progress / 10 + "%",
          "--survey-blend": 0.72 * Math.max(0, 1 - Math.abs(progress - orbitEnd * 1000) / 86),
        } as CSSProperties
      }
    >
      <div className="cinema-hero">
        <div className="cinema-kicker">{label}</div>
        <h3 className="cinema-title">{chapter.title}</h3>
        <p>{chapter.text}</p>
      </div>
      <button
        type="button"
        className="flight-skip"
        aria-label="Explore the terrain · Skip descent"
        onClick={() => seek(1000)}
      >
        Explore the terrain
        <svg
          width="19"
          height="19"
          viewBox="0 0 24 24"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
        >
          <path d="M6 18 18 6M7 6h11v11" />
        </svg>
      </button>
      <div className="flight-playback" role="group" aria-label="Moonfall approach">
        <div className="flight-caption">
          <span>Moonfall</span>
          <span>{sky.city.name} → Apollo 17</span>
        </div>
        <div className="flight-track">
          <PlaybackButton
            playing={!paused}
            aria-label={paused ? "Play approach" : "Pause approach"}
            onClick={() => {
              view.toggleFlight();
              wake();
            }}
          />
          <input
            type="range"
            aria-label="Approach progress"
            aria-valuetext={chapter.label + ", " + Math.round(progress / 10) + "%"}
            min="0"
            max="1000"
            value={progress}
            onInput={(event) => seek(event.currentTarget.valueAsNumber)}
          />
        </div>
        <div className="flight-chapters">
          {chapters.map(({ label, at }, i) => (
            <button
              type="button"
              key={label}
              aria-current={i === index ? "step" : undefined}
              onClick={() => seek(at)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
