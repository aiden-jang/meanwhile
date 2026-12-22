import { useRef, useState, useMemo, useLayoutEffect } from "react";
import { evening, skyReading } from "../evening";
import { loadStars } from "../../../geo/stars";
import { downloadStill } from "../../stillDelivery";
import { byName } from "./links";
import { Top, Paper, dateLabel, Choice } from "./Controls";
import { moonPhase, calendar, sightsTonight } from "./schedule";
import { reportAnalytics } from "../../../../analytics/browser";

export function Highlights({
  initial,
  home,
  compare,
}: {
  initial: string;
  home: () => void;
  compare: (name: string) => void;
}) {
  const [name, cityPick] = useState(initial),
    [selected, pick] = useState(0),
    [modal, open] = useState(false),
    [reminder, remind] = useState(30);
  const [at, refresh] = useState(Date.now),
    [notice, say] = useState("");
  const art = useRef<HTMLCanvasElement>(null),
    city = byName(name);
  const night = useMemo(() => evening(city, at), [city, at]);
  const choices = useMemo(() => sightsTonight(night, at), [night, at]);
  const row = choices[selected] ?? choices[0],
    when = row?.when ?? night.initial;
  const reading = useMemo(() => skyReading(night, when, row?.body ?? "", null, at), [night, when, row, at]);
  const phase = moonPhase(night, when);
  useLayoutEffect(() => {
    let gone = false;
    const canvas = art.current!;
    let observer: ResizeObserver | undefined;
    Promise.all([import("../paintSky"), loadStars()])
      .then(([{ paintSky }, stars]) => {
        if (gone) return;
        observer = new ResizeObserver(() => paintSky(canvas, city, when, reading, stars, []));
        observer.observe(canvas);
      })
      .catch(() => {
        if (!gone) say("Sky artwork unavailable. Local times are still available.");
      });
    return () => {
      gone = true;
      observer?.disconnect();
    };
  }, [city, when, reading]);
  const leads = [5, 10, 30, 60].filter((m) => when - at > m * 60000);
  const lead = leads.includes(reminder) ? reminder : leads[0];
  function save() {
    const now = Date.now();
    if (now >= when - lead * 60000) {
      open(false);
      refresh(now);
      say("That reminder time has passed. Choose an updated time.");
      return;
    }
    try {
      downloadStill(
        new File([calendar(night, row, lead, now)], "meanwhile-tonight.ics", {
          type: "text/calendar;charset=utf-8",
        }),
      );
      reportAnalytics({ name: "reminder_created" });
      say("Open the .ics file to add this reminder.");
    } catch {
      say("Calendar download unavailable.");
    }
    open(false);
  }
  return (
    <div className="highlights">
      <canvas aria-hidden="true" ref={art} />
      <Top home={home} label="Compare cities" action={() => compare(name)} />
      <section>
        <small>
          {dateLabel(when, city.zone)} ·{" "}
          <Choice
            label="Tonight’s city"
            value={name}
            onPick={(v) => {
              cityPick(v);
              pick(0);
              refresh(Date.now());
              say("");
            }}
          />
        </small>
        <h1>Tonight.</h1>
        <div className="events">
          {choices.map((item, i) => (
            <button
              key={item.body}
              onClick={() => {
                pick(i);
                say("");
              }}
              aria-pressed={item === row}
            >
              <span>{night.clock(item.when)}</span>
              <b>{item.body}</b>
              <em aria-hidden="true">{item === row ? "●" : "○"}</em>
            </button>
          ))}
        </div>
        <div aria-live="polite">
          <h3>{row ? reading.title : "No more highlights tonight."}</h3>
          <p>
            {phase} · {row ? reading.copy : "No upcoming sights meet the darkness and elevation criteria."}
          </p>
        </div>
        {row && (
          <button className="primary" onClick={() => open(true)}>
            ＋ Calendar reminder
          </button>
        )}
        <div className="credit">Calculated sky · Weather may affect visibility</div>
        {notice && <p role="status">{notice}</p>}
      </section>
      {modal && row && (
        <Paper title={row.body + " in " + name} close={() => open(false)}>
          <p>
            {dateLabel(when, city.zone)} · {night.clock(when)} local time
            <br />
            {reading.title} {reading.copy}
          </p>
          <div className="format">
            {leads.map((m) => (
              <button key={m} aria-pressed={lead === m} onClick={() => remind(m)}>
                {m} min
              </button>
            ))}
          </div>
          <p>
            Reminder at {night.clock(when - lead * 60000)} in {name}, {lead} minutes before.
          </p>
          <button className="primary" onClick={save}>
            Download .ics
          </button>
        </Paper>
      )}
    </div>
  );
}
