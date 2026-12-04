import { StorageRecord } from "./StorageRecord";
import { FireField } from "./FireField";
import type { useStoryClock } from "./useStoryClock";
import { MagneticTrail } from "./MagneticTrail";
import { ReefRecord } from "./ReefRecord";
import type { EarthStoryId } from "./catalogue";
import type { ObservationFrame, ObservationView } from "../observations/types";
import type { EarthStoryData } from "./types";

export function StoryOverlay({
  localSky,
  data,
  frame,
  site,
  chooseSite,
  inspectSites,
}: {
  localSky?: ObservationView["sky"];
  data: EarthStoryData;
  frame: ObservationFrame;
  site: string;
  chooseSite: (id: string) => void;
  inspectSites: boolean;
}): JSX.Element {
  return (
    <>
      {localSky && (
        <div className="tonight-labels comet-labels" data-sky-labels="" aria-hidden="true">
          {localSky.bodies.map(({ name }) => (
            <span key={name} data-body={name}>
              {(name === "NEOWISE" || name === "Apophis") && <i />}
              {name}
            </span>
          ))}
        </div>
      )}
      {data.sites && (
        <div className="story-sites">
          {data.sites
            .filter((p) => p.at <= frame.at)
            .map((p) => (
              <button
                key={p.id}
                type="button"
                data-observation-anchor=""
                data-compact-anchor=""
                data-evidence-source={site === p.id ? "true" : undefined}
                data-lon={p.lon}
                data-lat={p.lat}
                onClick={() => chooseSite(p.id)}
                aria-label={`Inspect ${p.label}`}
                aria-pressed={site === p.id}
                disabled={!inspectSites}
              />
            ))}
        </div>
      )}
    </>
  );
}

export function ReadingSurface({
  id,
  data,
  index,
  frame,
  clock,
  site,
  setSite,
  map,
}: {
  id: EarthStoryId;
  data: EarthStoryData;
  index: number;
  frame: ObservationFrame;
  clock: Pick<ReturnType<typeof useStoryClock>, "pause" | "seek">;
  site: string;
  setSite: (key: string) => void;
  map: boolean;
}) {
  const current = data.frames[index]!;
  if (data.storageRegion && data.series?.[0])
    return (
      <StorageRecord
        region={data.storageRegion}
        samples={data.series[0].samples}
        at={frame.at}
        seek={clock.seek}
      />
    );
  if (id === "north") return <MagneticTrail {...{ data, index, map }} seek={clock.seek} />;
  if (id === "reef") return <ReefRecord data={data} at={frame.at} seek={clock.seek} />;
  if (id === "fire" && current.fireSamples)
    return (
      <FireField
        samples={current.fireSamples}
        at={current.at}
        selected={site}
        select={(key) => {
          clock.pause();
          setSite(key);
        }}
      />
    );
  return null;
}
