import { EarthToday } from "./EarthToday";
import { LocalSky } from "./LocalSky";
import { KeepLive } from "./KeepLive";
import type { LiveProps } from "./liveProps";
import type { LiveShelf } from "./useLiveShelf";

export default function DailyRecap({ live: props, shelf }: { live: LiveProps; shelf: LiveShelf }) {
  if (props.today)
    return (
      <EarthToday
        actions={
          <div className="shared-note">
            {props.frozen && <span>{props.saved ? "Saved" : "Shared"} recap · Original readings</span>}
            <KeepLive entry={props.today.edition} shelf={shelf} label="Save day" />
            {props.frozen && (
              <button type="button" onClick={props.openToday}>
                Today →
              </button>
            )}
          </div>
        }
        {...props.today}
        world={props.app.world}
        visit={props.visit}
        close={props.closeToday}
      >
        <LocalSky
          world={props.app.world}
          preference={props.app.views.skyCity}
          forecast={props.app.aurora.localForecast}
        />
      </EarthToday>
    );
  return null;
}
