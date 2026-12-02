import { castTrace, formatReading } from "../pacific/aloha";
import { useStoryNavigation } from "../journeys/StoryNavigation";
import { pacificId, stationCastTrigger } from "../pacific/pacificMoment";
import "./station-cast-link.css";

const deepest = castTrace[castTrace.length - 1]![1]!;
const floorDepth = formatReading.format(Math.round(deepest / 10) * 10);
const surfaceTemperature = castTrace[0]![0]!.toFixed(1);
const floorTemperature = castTrace.at(-1)![0]!.toFixed(1);
const points = castTrace.map(([temperature, depth]) => {
  const x = 6 + (temperature! / 28) * 74;
  const y = 6 + (depth! / deepest) * 54;
  return [x, y];
});
const trace = points.map((p) => p.map((v) => v.toFixed(2)).join(",")).join(" ");

export function StationCastLink() {
  const navigation = useStoryNavigation();
  if (!navigation) return null;
  return (
    <button
      type="button"
      id={stationCastTrigger}
      className="station-cast-link"
      data-station-profile=""
      disabled={!!navigation.unavailable(pacificId)}
      onClick={() => navigation.open(pacificId, stationCastTrigger)}
    >
      <svg viewBox="0 0 88 66" aria-hidden="true" className="station-cast-trace">
        <path d="M4 6H83M4 33H83M4 60H83" fill="none" stroke="currentColor" strokeOpacity=".19" />
        <polyline points={trace} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
        <circle cx={points[0]![0]} cy={points[0]![1]} r="2.5" fill="currentColor" />
        <circle cx={points.at(-1)![0]} cy={points.at(-1)![1]} r="2" fill="currentColor" />
      </svg>
      <span className="station-cast-copy">
        <strong>Descend the water column</strong>
        <span>
          {surfaceTemperature} °C at the surface
          <br />
          {floorTemperature} °C at {floorDepth} m
        </span>
        <small>Recorded cast · 19 Dec 2024</small>
      </span>
      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" className="station-cast-arrow">
        <path d="M3 8h9m-4-4 4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    </button>
  );
}
