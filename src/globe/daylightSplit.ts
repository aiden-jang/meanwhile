import { Vector4, type Vector3, type WebGLRenderer, type Scene, type Camera } from "three";
import { subsolarPoint } from "../geo/sun";
import { toVec3 } from "../geo/sphere";

let split: { at: number; x: number } | null = null;
export function setDaylightSplit(value: typeof split) {
  split = value;
}
export function pointSun(sun: Vector3, at: number) {
  const { lon, lat } = subsolarPoint(at);
  sun.set(...toVec3(lon, lat, 1));
}

export function drawDaylight(renderer: WebGLRenderer, scene: Scene, camera: Camera, sun: Vector3) {
  if (!split) return renderer.render(scene, camera);
  const canvas = renderer.domElement,
    box = canvas.getBoundingClientRect();
  const clip = renderer.getScissor(new Vector4()),
    enabled = renderer.getScissorTest();
  const bounds = enabled ? clip : new Vector4(0, 0, canvas.clientWidth, canvas.clientHeight);
  const { x, y, z: w, w: h } = bounds;
  const cut = Math.max(
    x,
    Math.min(x + w, Math.round(((split.x - box.left) * canvas.clientWidth) / box.width)),
  );
  const original = sun.clone();
  // Both passes share one camera. Limit each clear to its own visible pixels.
  renderer.setScissorTest(true);
  try {
    if (cut > x) {
      renderer.setScissor(x, y, cut - x, h);
      pointSun(sun, split.at);
      renderer.render(scene, camera);
    }
    if (cut < x + w) {
      sun.copy(original);
      renderer.setScissor(cut, y, x + w - cut, h);
      renderer.render(scene, camera);
    }
  } finally {
    sun.copy(original);
    renderer.setScissor(clip);
    renderer.setScissorTest(enabled);
  }
}
