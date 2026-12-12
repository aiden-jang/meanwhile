import { useMemo, type ReactNode, type RefObject } from "react";
import type { TonightView } from "../../geo/tonight";
import { StoryBar } from "../cinema/StoryBar";
import { ExperienceEnding } from "../journeys/ExperienceEnding";
import "./sky-watch.css";

export function SkyWatch({
  current,
  back,
  city,
  picker,
  moonfall,
  timeline,
  label,
  close,
  children,
}: {
  current: TonightView;
  back: RefObject<HTMLButtonElement>;
  city: ReactNode;
  picker: ReactNode;
  moonfall: ReactNode;
  timeline: ReactNode;
  label: string;
  close: () => void;
  children: ReactNode;
}) {
  const date = useMemo(
    () =>
      new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: current.city.zone,
      }),
    [current.city.zone],
  );
  const body = current.bodies.find(({ name }) => name === current.targetName) ?? current.bodies[0]!;
  return (
    <div className="sky-cinema sky-watch">
      <StoryBar
        title="After Dark"
        back={<button type="button" ref={back} aria-label={label} onClick={close} />}
        info={
          <div className="sky-guide">
            {picker}
            {children}
            <ExperienceEnding id="sky" showSave={false} autoRevealFinding={false} />
          </div>
        }
      />
      <div className="cinema-hero">
        <div className="cinema-kicker">
          {city} · {date.format(current.at)}
        </div>
        <h2 className="cinema-title" id="local-sky-title">
          Tonight’s Sky
        </h2>
      </div>
      <div className="sky-reading">
        <p className="cinema-kicker">
          {body.name}
          {body.lit !== null && <span> · {body.lit}% illuminated</span>}
        </p>
        <p className="sky-altitude">
          {Math.round(Math.abs(body.altitude))}° {body.altitude > 0 ? "above" : "below"} the horizon
        </p>
        {moonfall}
      </div>
      <div className="sky-clock" role="group" aria-label="Tonight’s Sky time">
        {timeline}
      </div>
    </div>
  );
}
