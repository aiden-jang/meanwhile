import { useEffect, useRef, useState, type CSSProperties } from "react";
import { postcardFormats } from "../../film/postcardImage";
import { downloadStill } from "../../stillDelivery";
import { CityArt } from "./CityArt";
import type { CityName } from "./cityLight";
import { cityTime, cues, cueIndex, day, dusk, swing } from "./cityTime";
import { animatedPostcard } from "./animatedPostcard";
import "./card.css";
import "./city.css";

const symbols = {
  play: "M8 5L19 12L8 19Z",
  pause: "M7 5H10V19H7ZM14 5H17V19H14Z",
  download: "M12 3V15M6 10L12 16L18 10M4 16V21H20V16",
  swap: "M3 8H20L15 3M21 16H4L9 21",
};
function Mark({ kind }: { kind: keyof typeof symbols }) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill={kind === "play" || kind === "pause" ? "currentColor" : "none"}
      aria-hidden="true"
    >
      <path d={symbols[kind]} />
    </svg>
  );
}

function Clock({ city, minute }: { city: CityName; minute: number }) {
  const { hour, time, label, name } = cityTime(city, minute);
  return (
    <div className="worlds-half" data-town={city}>
      <CityArt city={city} hour={hour} />
      <div className="worlds-log">
        <strong>{name}</strong>
        <div>
          <time>{time}</time>
          <span>{label}</span>
        </div>
      </div>
    </div>
  );
}

function useCityClock(paused: boolean, postcard: boolean) {
  const [playing, setPlaying] = useState(() => !matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [minute, setMinute] = useState<number>(dusk);
  const elapsed = useRef(0);
  const active = playing && !paused;
  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const stop = () => setPlaying(false);
    motion.addEventListener("change", stop);
    return () => motion.removeEventListener("change", stop);
  }, []);
  useEffect(() => {
    if (!active) return;
    let last = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const dt = Math.min(500, now - last) / 1000;
      last = now;
      if (document.hidden) return;
      elapsed.current += dt;
      if (postcard) {
        setMinute(dusk + Math.round(Math.sin(elapsed.current * 0.17) * swing));
      } else {
        const step = dt * (elapsed.current < 10 ? 2 : 9);
        setMinute((value) => (value + step) % day);
      }
    }, 200);
    return () => window.clearInterval(timer);
  }, [active, postcard]);
  function seek(to: number) {
    setPlaying(false);
    setMinute(to);
  }
  return { active, minute: Math.floor(minute), toggle: () => setPlaying(!playing), seek };
}

type CityProps = { phone: boolean; paused: boolean; postcard: boolean };
export function City({ phone, paused, postcard }: CityProps) {
  const { minute, active, seek, toggle } = useCityClock(paused, postcard);
  const [reverse, swap] = useState(false);
  const [crop, setCrop] = useState(0);
  const [error, setError] = useState(false);
  const cities: CityName[] = reverse ? ["tokyo", "ny"] : ["ny", "tokyo"];
  const scenes = (
    <div className="worlds-scenes">
      {cities.map((city) => (
        <Clock key={city} city={city} minute={minute} />
      ))}
    </div>
  );
  const play = (
    <button type="button" className="worlds-play" aria-label={active ? "Pause" : "Play"} onClick={toggle}>
      <Mark kind={active ? "pause" : "play"} />
    </button>
  );
  function save() {
    try {
      downloadStill(animatedPostcard(postcardFormats[crop], minute));
      setError(false);
    } catch {
      setError(true);
    }
  }
  return (
    <div
      className={
        "worlds-root " +
        (phone ? "worlds-phone " : "") +
        (postcard ? "worlds-post" : "worlds-live") +
        (active ? "" : " worlds-stopped")
      }
    >
      {postcard ? (
        <>
          <div className="worlds-holder">
            <div className="worlds-print" data-ratio={crop}>
              {scenes}
              <div className="worlds-seal">
                meanwhile.<span>One moment &nbsp; / &nbsp; 13 hours apart</span>
              </div>
            </div>
          </div>
          <div className="worlds-letter">
            <div className="worlds-kicker">New York &nbsp; / &nbsp; Tokyo</div>
            <h2>Living postcards</h2>
            <p>Send a sunset and a sunrise in the same frame.</p>
            <div className="worlds-ratios" role="group" aria-label="Postcard aspect ratio">
              {postcardFormats.map((format, index) => (
                <button
                  type="button"
                  key={format}
                  aria-label={"Postcard format " + format}
                  aria-pressed={crop === index}
                  onClick={() => setCrop(index)}
                >
                  {format}
                </button>
              ))}
            </div>
            <div className="worlds-send">
              {play}
              <button type="button" className="worlds-save" onClick={save}>
                <Mark kind="download" />
                {error ? "Try again" : "Save postcard"}
              </button>
            </div>
            {error ? (
              <small role="alert">The download could not start.</small>
            ) : (
              <small>Animated HTML &nbsp; · &nbsp; Opens offline</small>
            )}
          </div>
        </>
      ) : (
        <>
          {scenes}
          <div className="worlds-split" />
          <button
            type="button"
            className="worlds-swap"
            aria-label="Swap city positions"
            aria-pressed={reverse}
            onClick={() => swap(!reverse)}
          >
            <Mark kind="swap" />
          </button>
          <div className="worlds-transport">
            {play}
            <div className="worlds-bar">
              <div className="worlds-cues">
                {cues.map(([value, label], index) => (
                  <button
                    type="button"
                    key={label}
                    aria-pressed={cueIndex(minute) === index}
                    onClick={() => seek(value)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div
                className="worlds-seek"
                style={{ "--worlds-at": (minute / (day - 1)) * 100 + "%" } as CSSProperties}
              >
                <input
                  aria-label="Local time in New York"
                  aria-valuetext={cityTime("ny", minute).time + " in New York"}
                  type="range"
                  min={0}
                  max={day - 1}
                  step={1}
                  value={minute}
                  onInput={(event) => seek(event.currentTarget.valueAsNumber)}
                />
              </div>
              <div className="worlds-stamp">
                <span>New York time</span>
                <span>13 hours apart</span>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
