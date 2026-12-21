import { writeStoryMoment } from "../observations/storyMoment";
import { skyStoryMoment, type SkyPosition } from "../tonight/skyMoment";
import type { Evening, SkyReading } from "./evening";
export function skySelection(night: Evening, when: number, target: SkyReading["target"]) {
  const { azimuth, altitude } = target;
  const position: SkyPosition = {
    city: night.city.name,
    at: when,
    nightStart: night.start,
    look: { azimuth, altitude },
    direct: true,
    ...(target.kind === "body" ? { target: target.name, trail: true } : {}),
    ...(target.kind === "meteor" ? { shower: night.day } : {}),
  };
  const story = skyStoryMoment(position.shower ? "meteors" : "sky", position);
  const params = new URLSearchParams();
  writeStoryMoment(params, story);
  return { position, story, hash: params.toString() };
}
