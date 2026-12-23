import { watchMinute } from "../../../minuteClock";
import { useEffect, useRef, useState, useMemo, useLayoutEffect } from "react";
import { evening, eveningFor, skyReading } from "../evening";
import { loadStars } from "../../../geo/stars";
import { downloadStill } from "../../stillDelivery";
import { byName } from "./links";
import { Top, Paper, dateLabel, Choice } from "./Controls";
import { moonPhase, calendar, sightsTonight, reminders, reminderDetail } from "./schedule";
import { reportAnalytics } from "../../../../analytics/browser";

export function Highlights({
  initial,
  home,
  compare,
  onCity,
}: {
  initial: string;
  home: () => void;
  compare: (name: string) => void;
  onCity?: (name: string) => void;
}) {
  const [chosen, chooseDate] = useState("");
  const [name, cityPick] = useState(initial),
    [selected, pick] = useState(""),
    [modal, open] = useState(false),
    [option, selectEvent] = useState(0),
    [reminder, remind] = useState(30);
  const [at, refresh] = useState(Date.now),
    [notice, say] = useState("");
  // Keep the open download dialog pinned to the time the visitor reviewed.
  useEffect(() => (modal ? undefined : watchMinute(refresh)), [modal]);
  const art = useRef<HTMLCanvasElement>(null),
    city = byName(name);
  const first = useMemo(() => evening(city, at), [city, at]);
  const days = useMemo(
    () => Array.from({ length: 7 }, (_, i) => new Date(Date.parse(first.day) + 86400000 * i)),
    [first],
  );
  const offset = Math.max(
    0,
    days.findIndex((d) => d.toISOString().slice(0, 10) === chosen),
  );
  const night = useMemo(
    () => (offset ? eveningFor(city, at, days[offset].toISOString().slice(0, 10)) : first),
    [city, at, days, offset, first],
  );
  const label = dateLabel(Date.parse(night.day));
  const choices = useMemo(() => sightsTonight(night, at), [night, at]);
  const row = choices.find((item) => item.body === selected) ?? choices[0],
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
  const options = useMemo(() => reminders(night, at, row, choices), [night, at, row, choices]);
  const event = options[option] ?? options[0];
  const time = event?.when ?? 0;
  const leads = [5, 10, 30, 60].filter((m) => time - at > m * 60000);
  const lead = leads.includes(reminder) ? reminder : leads[0];
  const calendarDay = (t: number) =>
    new Date(t).toLocaleDateString("en-GB", {
      timeZone: city.zone,
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  function save() {
    const now = Date.now();
    if (!lead || now >= time - lead * 60000) {
      open(false);
      refresh(now);
      say("That reminder time has passed. Choose an updated time.");
      return;
    }
    try {
      downloadStill(
        new File([calendar(night, event, lead, now)], "meanwhile-tonight.ics", {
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
          Night of {label} ·{" "}
          <Choice
            label="Tonight’s city"
            value={name}
            onPick={(v) => {
              cityPick(v);
              onCity?.(v);
              chooseDate("");
              pick("");
              refresh(Date.now());
              say("");
            }}
          />
        </small>
        <h1>Seven nights.</h1>
        <div className="nightWeek" role="group" aria-label="Choose a night">
          {days.map((d, i) => (
            <button
              key={d.getTime()}
              aria-pressed={offset === i}
              aria-label={"Night of " + dateLabel(d.getTime())}
              onClick={() => {
                chooseDate(d.toISOString().slice(0, 10));
                pick("");
                say("");
              }}
            >
              <span>{d.toLocaleDateString("en-US", { timeZone: "UTC", weekday: "short" })}</span>
              {d.getUTCDate()}
            </button>
          ))}
        </div>
        <div className="events">
          {choices.map((item) => (
            <button
              key={item.body}
              onClick={() => {
                pick(item.body);
                say("");
              }}
              aria-pressed={item === row}
            >
              <span>
                {night.clock(item.when)}
                {dateLabel(item.when, city.zone) !== label && (
                  <small className="tomorrow"> · {dateLabel(item.when, city.zone)}</small>
                )}
              </span>
              <b>{item.body}</b>
              <em aria-hidden="true">{item === row ? "●" : "○"}</em>
            </button>
          ))}
        </div>
        <div aria-live="polite">
          <h2 className="sightTitle">{row ? reading.title : "No more highlights for this night."}</h2>
          <p>
            {phase} · {row ? reading.copy : "No upcoming sights meet the darkness and elevation criteria."}
          </p>
        </div>
        {options.length > 0 && (
          <button
            className="primary"
            onClick={() => {
              selectEvent(0);
              open(true);
            }}
          >
            ＋ Calendar reminder
          </button>
        )}
        <div className="credit">Calculated sky · Weather may affect visibility</div>
        {notice && <p role="status">{notice}</p>}
      </section>
      {modal && event && (
        <Paper title={event.body + " in " + name} close={() => open(false)}>
          {options.length > 1 && (
            <div className="format" role="group" aria-label="Event">
              {options.map((e, i) => (
                <button key={e.body} aria-pressed={event === e} onClick={() => selectEvent(i)}>
                  {e.body}
                </button>
              ))}
            </div>
          )}
          <p>
            {calendarDay(time)} · {night.clock(time)} local time
            <br />
            {reminderDetail(night, event, at)}
          </p>
          <div className="format">
            {leads.map((m) => (
              <button key={m} aria-pressed={lead === m} onClick={() => remind(m)}>
                {m} min
              </button>
            ))}
          </div>
          <p>
            Reminder at {night.clock(time - lead * 60000)} on {calendarDay(time - lead * 60000)} in {name},{" "}
            {lead} minutes before.
          </p>
          <button className="primary" onClick={save}>
            Download .ics
          </button>
        </Paper>
      )}
    </div>
  );
}
