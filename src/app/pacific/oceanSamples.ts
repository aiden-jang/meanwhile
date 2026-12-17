import { argoStation, compileArgoProfile } from "../../sources/argo";
import recorded from "../float/recorded.json";
import { firstFloatProfile } from "../float/firstProfile";
import { nearestSample } from "../float/floatPlayback";
import { alohaReading, castTrace, clamp, deepestPressure, depthAtPressure, formatReading } from "./aloha";
import { underwaterStart } from "./pacificMoment";

function recording() {
  const row = recorded.find((item) => argoStation(item.station)?.id === firstFloatProfile.id);
  const station = row && argoStation(row.station);
  const profile = station && compileArgoProfile(station, row.measurements);
  if (!profile) throw new Error("Missing North Atlantic recording");
  return profile;
}
export const argo = recording();
export const pacificBottom = depthAtPressure(deepestPressure);
export const atlanticBottom = argo.samples[0].depth;

const atlanticTrace = argo.samples.map((s) => [s.temperature, s.depth]);
export function oceanSample(position: number, atlantic: boolean) {
  if (!atlantic) return alohaReading(position);
  const meters = atlanticBottom * clamp((position - underwaterStart) / (1000 - underwaterStart)) ** 1.42;
  const sample = argo.samples[nearestSample(argo.samples, meters)];
  return {
    meters: sample.depth,
    depth: formatReading.format(Math.round(sample.depth)),
    reading: [sample.pressure, sample.temperature],
  };
}
export function positionAt(meters: number, atlantic: boolean) {
  if (!atlantic) {
    let lo = underwaterStart,
      hi = 1000;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >>> 1;
      if (alohaReading(mid).meters < meters) lo = mid;
      else hi = mid;
    }
    return meters - alohaReading(lo).meters < alohaReading(hi).meters - meters ? lo : hi;
  }
  const fraction = clamp(meters / atlanticBottom) ** (1 / 1.42);
  return underwaterStart + Math.round(100 * (1000 - underwaterStart) * fraction) / 100;
}
export function otherOcean(position: number, atlantic: boolean) {
  const { meters } = oceanSample(position, atlantic);
  const target = meters > atlanticBottom ? 1000 : atlantic ? meters : Math.round(meters / 10) * 10;
  return positionAt(target, !atlantic);
}
export function comparison(meters: number) {
  const pacific = alohaReading(positionAt(meters, false)).reading[1];
  const atlantic = argo.samples[nearestSample(argo.samples, meters)].temperature;
  return { pacific, atlantic, gap: Math.abs(pacific - atlantic).toFixed(2) };
}
export const marks = [castTrace, atlanticTrace];
