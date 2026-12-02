import { Matrix4 } from "three";
import type { PassageOptics } from "../../globe/presentationMode";
import { ORIGIN } from "./tongaTimeline";
import { honolulu } from "./honolulu";
import { between } from "./passageMotion";
import type { PassageCamera } from "./passageSurface";

export function findPassageFrame(world: PassageCamera, stage: HTMLElement) {
  const projection = new Matrix4();
  const readout = stage.querySelector<HTMLElement>(".passage-reading")!;
  let readingTop = readout.getBoundingClientRect().top;
  const resize = new ResizeObserver(() => {
    readingTop = readout.getBoundingClientRect().top;
  });
  resize.observe(stage);
  resize.observe(readout);
  let entry = 0;
  let corridor = 0;
  let departing = 1;
  const frame: NonNullable<PassageOptics["frame"]> = (camera, canvas) => {
    if (!entry || !departing) return;
    const rect = canvas.getBoundingClientRect();
    const source = world.controls.project(ORIGIN.lon, ORIGIN.lat, 1.006, rect);
    if (!source) return;
    const receiver = world.controls.project(honolulu.lon, honolulu.lat, 1.008, rect);
    const phone = rect.width < 700;
    const centerX = rect.left + rect.width / 2,
      centerY = rect.top + rect.height / 2;
    const targetX = rect.left + rect.width * (phone ? 0.46 : 0.65);
    const bottom = phone
      ? Math.min(readingTop - 45, rect.top + rect.height * 0.6)
      : rect.top + rect.height * 0.71;
    let scale = 1;
    if (receiver && corridor > 0) {
      const dy = Math.abs(source.y - receiver.y);
      const available = bottom - (rect.top + Math.max(86, rect.height * 0.22));
      scale = Math.exp(Math.log(Math.max(0.55, Math.min(2.15, available / Math.max(1, dy)))) * corridor);
    }
    const damp = entry * departing;
    scale = 1 + (scale - 1) * damp;
    const x = centerX + ((phone ? 0 : 0.02) * rect.width + (targetX - centerX) * corridor);
    const y = centerY + (bottom - centerY) * corridor;
    const tx = (2 * (x - centerX - (source.x - centerX) * scale)) / rect.width;
    const ty = (-2 * (y - centerY - (source.y - centerY) * scale)) / rect.height;
    projection.set(scale, 0, 0, tx * damp, 0, scale, 0, ty * damp, 0, 0, 1, 0, 0, 0, 0, 1);
    camera.projectionMatrix.premultiply(projection);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  };
  world.optics.frame = frame;
  return {
    sample(time: number, back: number) {
      entry = between(time, 1.1, 2.33);
      corridor = between(time, 4.85, 7.55);
      departing = 1 - between(back, 0, 1.05);
    },
    detach() {
      resize.disconnect();
      if (world.optics.frame === frame) delete world.optics.frame;
    },
  };
}
