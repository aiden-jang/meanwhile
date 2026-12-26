import { PlaybackIcon } from "../../PlaybackIcon";
import { SaveView } from "./SaveView";
import type { HistoryView } from "./kept";
import { CompareLight } from "./CompareLight";
import { useEffect, useMemo, useState } from "react";
import { reportAnalytics } from "../../../../analytics/browser";
import { sunElevation } from "../../../geo/sun";
import { dayRange } from "../../../sources/archive";
import { StoryThumbnail } from "../../StoryThumbnail";
import { EarthPin } from "../EarthControls";
import type { LiveProps } from "../LiveLanding";
import { ShareActions } from "../MomentActions";
import { day } from "../replayWindow";
import { editionDate, utc } from "../moment";
import { useReducedMotion } from "../useLiveTour";
import { Top, Paper, dateLabel } from "./Controls";
import { weekPath, type Week } from "./links";
import { coverage, sources, featuredQuake, weekStops, report, useArchive } from "./history";

type Props = { home: () => void; live: LiveProps };
const midnight = () => Math.floor(Date.now() / day) * day;
const iso = (time: number) => new Date(time).toISOString().slice(0, 10);
const dates = [
  {
    day: "2024-04-08",
    title: "Total eclipse",
    site: "Dallas",
    lon: -96.8,
    lat: 32.78,
    minute: 1122,
    art: "eclipse",
    note: "The Moon’s shadow crossed North America. The globe shows daylight over Texas, without the eclipse shadow.",
    source: "NASA · Eclipse path",
  },
  {
    day: "2022-01-15",
    title: "Tonga eruption",
    site: "Hunga Tonga",
    lon: -175.39,
    lat: -20.54,
    minute: 255,
    art: "tonga",
    note: "A pressure wave traveled around Earth from this point in the South Pacific.",
    source: "Tonga · Pressure wave replay",
  },
  {
    day: "2011-03-11",
    title: "Tōhoku quake",
    site: "Honshu",
    lon: 142.37,
    lat: 38.3,
    minute: 346,
    art: "fault",
    note: "The earthquake began off the east coast of Japan.",
    source: "USGS · Recorded earthquake",
  },
];
export function Archive({
  live,
  home,
  week,
  initial,
}: Props & { initial: HistoryView | undefined; week: () => void }) {
  const [compare, showCompare] = useState(initial?.split != null);
  const [date, choose] = useState(initial ? iso(initial.at) : dates[0].day),
    [min, seek] = useState(
      initial
        ? new Date(initial.at).getUTCHours() * 60 + new Date(initial.at).getUTCMinutes()
        : dates[0].minute,
    ),
    [details, open] = useState(false);
  const item = dates.find((a) => a.day === date);
  const from = Date.parse(date),
    time = from + min * 60000;
  const { current, reload } = useArchive(compare ? null : from, from + day, 4);
  const reading = useMemo(() => current && featuredQuake(current, 4), [current]);
  const event = useMemo(() => reading && report(reading), [reading]);
  const aim = item ?? event ?? live.app.views.skyCity.city;
  const site = item?.site ?? event?.site ?? live.app.views.skyCity.name;
  const sun = Math.round(sunElevation(aim.lon, aim.lat, time));
  const max = iso(midnight() - day);
  function pick(d: string) {
    if (!dayRange(d) || d > max || d < "1900-01-01") return;
    choose(d);
    seek(dates.find((r) => r.day === d)?.minute ?? 720);
    reportAnalytics({ name: "history_selected" });
  }
  const code = current ? coverage(current) : "";
  const title = item?.title ?? event?.title ?? "Sunlight only";
  const recorded = item ? from + item.minute * 60000 : event?.when;
  const empty = !current
    ? "Checking USGS and EMSC…"
    : code === "??"
      ? "Archive unavailable."
      : code === "++"
        ? "No M4+ earthquakes reported."
        : "No matches in the available reports.";
  if (compare)
    return (
      <CompareLight
        live={live}
        initial={initial}
        time={time}
        pick={pick}
        site={site}
        aim={aim}
        close={() => showCompare(false)}
        home={home}
      />
    );
  return (
    <div className="geo archive">
      <Top home={home} label="Earth this week" action={week}>
        <SaveView
          label="historical moment"
          view={{ page: "archive", history: { at: time, split: null, reference: 0 } }}
        />
      </Top>
      <EarthPin
        live={live}
        aim={aim}
        at={time}
        label={item?.site ?? event?.title ?? site}
        open={() => open(true)}
      />
      <section>
        <small>Archive / UTC</small>
        <h1>Time machine.</h1>
        <div className="archiveDate">
          <input
            className="date"
            type="date"
            aria-label="Choose a date"
            value={date}
            min="1900-01-01"
            max={max}
            onChange={(e) => pick(e.currentTarget.value)}
          />
          <button className="edge" onClick={() => showCompare(true)}>
            Then vs. now →
          </button>
        </div>
        <div className="histories">
          {dates.map((a) => (
            <button
              key={a.day}
              onClick={() => pick(a.day)}
              aria-pressed={a === item}
              aria-label={a.day.slice(0, 4) + " · " + a.title}
            >
              <span>{a.day.slice(0, 4)}</span>
              {a.title}
            </button>
          ))}
        </div>
        <button className="story" onClick={() => open(true)}>
          {item && <StoryThumbnail id={item.art} />}
          <span>
            <b>{title} ↗</b>
            <span aria-live="polite">
              {recorded !== undefined ? "Recorded event · " + utc(recorded) : empty}
            </span>
          </span>
        </button>
      </section>
      <div className="track timeRail">
        <div>
          <span>
            {site} · Sun {Math.abs(sun)}° {sun >= 0 ? "above" : "below"} horizon
          </span>
          <b>{utc(time)}</b>
        </div>
        <input
          type="range"
          min="0"
          max="1439"
          style={{ backgroundSize: (min / 1439) * 100 + "% 2px, 100% 2px, 100% 8px" }}
          value={min}
          aria-label="Historical sunlight"
          aria-valuetext={utc(time)}
          onInput={(e) => seek(e.currentTarget.valueAsNumber)}
        />
      </div>
      {details && (
        <Paper title={title} close={() => open(false)}>
          {item && (
            <>
              <small>{item.source}</small>
              <p>{item.note}</p>
            </>
          )}
          <small>{editionDate(from)} · M4+ earthquakes</small>
          <p>{event ? event.source + " · " + utc(event.when) + " · " + event.note : empty}</p>
          {code && <p>{sources(code)}</p>}
          {code.includes("?") && (
            <button className="edge" onClick={reload}>
              Retry archive
            </button>
          )}
          {recorded !== undefined && (
            <button
              className="primary"
              onClick={() => {
                seek(Math.floor((recorded - from) / 60000));
                open(false);
              }}
            >
              Jump to event time
            </button>
          )}
        </Paper>
      )}
    </div>
  );
}
export function Recap({ home, live, shared }: Props & { shared: Week | null }) {
  const [end] = useState(() => shared?.end ?? midnight());
  const { current, reload } = useArchive(shared ? null : end - 7 * day, end, 5);
  const edition = useMemo(
    () =>
      shared ??
      (current ? { end, quake: featuredQuake(current, 5), stop: 0, coverage: coverage(current) } : null),
    [current, shared, end],
  );
  if (!edition)
    return (
      <div className="geo">
        <Top home={home} label="Back to Live" action={home} />
        <section>
          <h1>Earth this week.</h1>
          <p role="status">Checking seven days of reports…</p>
        </section>
      </div>
    );
  return <WeekPlayer home={home} live={live} edition={edition} retry={shared ? null : reload} />;
}
function WeekPlayer({ live, home, edition, retry }: Props & { edition: Week; retry: (() => void) | null }) {
  const weekly = useMemo(() => weekStops(edition), [edition]);
  const [k, set] = useState(edition.stop),
    [playing, play] = useState(false),
    [detail, open] = useState("");
  const reduced = useReducedMotion();
  const item = weekly[k];
  const show = (v: string) => {
    play(false);
    open(v);
  };
  function pick(i: number) {
    play(false);
    set(i);
  }
  useEffect(() => {
    if (!playing) return;
    if (reduced) {
      play(false);
      return;
    }
    const stop = () => {
      if (document.hidden) play(false);
    };
    document.addEventListener("visibilitychange", stop);
    const timer = setTimeout(() => {
      if (k === 2) {
        play(false);
        reportAnalytics({ name: "week_completed" });
      } else set(k + 1);
    }, 6000);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", stop);
    };
  }, [k, playing, reduced]);
  const url = location.origin + weekPath({ ...edition, stop: k });
  const range = dateLabel(edition.end - 7 * day) + " – " + editionDate(edition.end - day);
  return (
    <div className="geo">
      <Top home={home} label="Share week ↗" action={() => show("share")}>
        <SaveView
          label="week"
          pause={() => play(false)}
          view={{ page: "week", week: { ...edition, stop: k } }}
        />
      </Top>
      <EarthPin live={live} aim={item} at={item.when} label={item.title} open={() => show("source")} />
      <section>
        <small>
          {range} · UTC{retry ? "" : " · Shared recap"}
        </small>
        <h1>Earth this week.</h1>
        <p aria-live="polite">{item.summary}</p>
        <div className="row">
          <button
            className="primary"
            onClick={() => {
              if (reduced) {
                if (k === 2) reportAnalytics({ name: "week_completed" });
                pick((k + 1) % 3);
                return;
              }
              if (!playing && k === 2) set(0);
              play(!playing);
            }}
          >
            {!reduced && <PlaybackIcon playing={playing} ended={k === 2} />}
            {reduced
              ? k === 2
                ? "Back to start"
                : "Next stop"
              : playing
                ? "Pause"
                : k === 2
                  ? "Replay"
                  : "Play week"}
          </button>
          <button className="textAction" onClick={() => show("source")}>
            Source & time ↗
          </button>
        </div>
      </section>
      <div className="chapters">
        {weekly.map((v, i) => (
          <button key={i} aria-pressed={k === i} onClick={() => pick(i)}>
            <span>{dateLabel(v.when)}</span>
            <strong>{v.title}</strong>
            <i
              key={playing && i === k ? "running" : "stop"}
              className={playing && i === k ? "progress" : ""}
            />
          </button>
        ))}
      </div>
      {detail && (
        <Paper title={detail === "share" ? "Earth this week" : item.title} close={() => open("")}>
          {detail === "share" ? (
            <>
              <p>
                {range} · Opens at {item.title}
              </p>
              {weekly.map((o, i) => (
                <button
                  key={i}
                  className="entry"
                  onClick={() => {
                    pick(i);
                    open("");
                  }}
                >
                  {dateLabel(o.when)} · {o.title} ↗
                </button>
              ))}
              <ShareActions payload={{ title: "Earth this week", text: range, url }} success="Week shared." />
            </>
          ) : (
            <>
              <small>{item.source}</small>
              <p>
                {editionDate(item.when)} · {utc(item.when)}
                <br />
                {item.note}
              </p>
              <p>
                M5+ archive · {sources(edition.coverage)}.{" "}
                {!edition.quake &&
                  (edition.coverage === "++"
                    ? "No qualifying earthquake reports."
                    : "Showing calculated skies with incomplete coverage.")}
              </p>
              {retry && edition.coverage.includes("?") && (
                <button className="edge" onClick={retry}>
                  Retry archive
                </button>
              )}
              <button className="primary" onClick={() => open("")}>
                Return to week
              </button>
            </>
          )}
        </Paper>
      )}
    </div>
  );
}
