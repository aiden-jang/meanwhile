import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { coverStyle } from "../../film/Artwork";
import { startAtmosphere, type Ambience } from "./atmosphere";
import "./sound.css";

const scenes = [
  {
    name: "Wind",
    title: "High country",
    text: "Soft gusts drift over the ridgeline.",
    art: "sky1",
    color: "#c4d5ff",
  },
  {
    name: "Rain",
    title: "Night rain",
    text: "A light shower in the distance.",
    art: "earth2",
    color: "#dbbcff",
  },
  {
    name: "Ocean",
    title: "Open water",
    text: "Slow waves roll from left to right.",
    art: "earth0",
    color: "#a3e5f2",
  },
] as const;

function wave() {
  let seed = 812;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  return Array.from({ length: 145 }, (_, index) => ({
    animationDelay: -random() * 2 + "s",
    height: Math.round((0.12 + 0.86 * random()) * (77 + 20 * Math.cos(0.14 * index))) + "%",
  }));
}
const bars = wave();

function useAtmosphere(paused: boolean) {
  const [sound, setSound] = useState<Ambience>("Wind");
  const [volume, setVolume] = useState(32);
  const [status, setStatus] = useState<"idle" | "playing" | "error">("idle");
  const active = useRef<ReturnType<typeof startAtmosphere> | null>(null);

  function stop() {
    active.current?.close();
    active.current = null;
    setStatus("idle");
  }
  useLayoutEffect(() => {
    const hide = () => {
      if (document.hidden) stop();
    };
    if (paused) stop();
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", stop);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("pagehide", stop);
      active.current?.close();
      active.current = null;
    };
  }, [paused]);

  function toggle() {
    if (active.current) return stop();
    if (paused || document.hidden) return;
    try {
      const session = startAtmosphere(sound, volume);
      active.current = session;
      setStatus("playing");
      void session.ready.catch(() => {
        if (active.current !== session) return;
        active.current = null;
        setStatus("error");
      });
    } catch {
      setStatus("error");
    }
  }
  function select(name: Ambience) {
    setSound(name);
    active.current?.select(name);
  }
  function adjust(value: number) {
    setVolume(value);
    active.current?.setVolume(value);
  }
  return { sound, volume, status, toggle, select, adjust };
}

export function Sound({ phone, paused }: { phone: boolean; paused: boolean }) {
  const { sound, volume, status, toggle, select, adjust } = useAtmosphere(paused);
  const scene = scenes.find((item) => item.name === sound)!;
  const playing = status === "playing";
  return (
    <section
      className="soundscape"
      aria-label="Soundscapes"
      style={{ "--sound-color": scene.color } as CSSProperties}
    >
      <div className="soundscape-art" aria-hidden="true">
        <div style={coverStyle(scene.art)} />
      </div>
      <div className="soundscape-copy">
        <div className="soundscape-label">Spatial audio &nbsp; / &nbsp; {scene.name}</div>
        <h2>{scene.title}</h2>
        <p role="status">
          {status === "error" ? "Audio unavailable. Try a browser with Web Audio enabled." : scene.text}
        </p>
        <div className="soundscape-choices" role="group" aria-label="Choose a sound">
          {scenes.map(({ name }) => (
            <button key={name} type="button" aria-pressed={sound === name} onClick={() => select(name)}>
              {name}
            </button>
          ))}
        </div>
      </div>
      <div className="soundscape-mixer">
        <button
          className="soundscape-toggle"
          type="button"
          aria-label={playing ? "Pause sound" : "Play sound"}
          onClick={toggle}
        >
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            width="1em"
            height="1em"
            fill="currentColor"
            stroke="currentColor"
            strokeLinejoin="round"
            strokeWidth="1.7"
          >
            <path d={playing ? "M6 4h4v16H6zm8 0h4v16h-4z" : "M8 5L19 12L8 19Z"} />
          </svg>
        </button>
        <div className="soundscape-wave" aria-hidden="true" data-playing={playing ? "yes" : "no"}>
          {bars.slice(0, phone ? 50 : bars.length).map((style, index) => (
            <i key={index} style={style} />
          ))}
        </div>
        <div className="soundscape-level">
          <svg
            width="25"
            height="24"
            viewBox="0 0 24 24"
            stroke="currentColor"
            fill="none"
            strokeWidth="1.7"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M3 9h4l6-5v16l-6-5H3ZM16 8q4 4 0 8M19 5q7 7 0 14" />
          </svg>
          <input
            type="range"
            aria-label="Volume"
            min={0}
            max={100}
            value={volume}
            aria-valuetext={volume + "%"}
            onInput={(event) => adjust(+event.currentTarget.value)}
          />
          <output aria-hidden="true">{volume}%</output>
        </div>
      </div>
    </section>
  );
}
