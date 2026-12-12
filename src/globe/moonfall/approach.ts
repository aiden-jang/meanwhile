import { Matrix4, PerspectiveCamera, Vector3 } from "three";
import { DEG } from "../../geo/sphere";
import { easeLunarMotion as ease } from "./valleyCamera";

export const orbitEnd = 0.81;
export const radius = 1737.4;
const phi = 20.19 * DEG;
const lambda = 30.77 * DEG;
const up = new Vector3(Math.cos(phi) * Math.cos(lambda), Math.sin(phi), -Math.cos(phi) * Math.sin(lambda));
const east = new Vector3(-Math.sin(lambda), 0, -Math.cos(lambda));
const south = new Vector3().crossVectors(east, up);

// The survey's origin is the landing site. Its +X axis points east and +Z south.
export const surveyAxes = new Matrix4().makeBasis(east, up, south).invert();
const nearSide = new Vector3(1, 0, 0).applyMatrix4(surveyAxes);
const north = new Vector3(0, 1, 0).applyMatrix4(surveyAxes);
const zenith = new Vector3(0, 1, 0);
const mapNorth = new Vector3(0, 0, -1);
const center = new Vector3(0, -radius, 0);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export function approachCamera() {
  const camera = new PerspectiveCamera(38, 1, 0.5, 80_000);
  const shift = new Matrix4();
  return (aspect: number, progress: number) => {
    const turn = ease(Math.min(progress / 0.64, 1));
    const close = ease(Math.max(0, (progress - 0.5) / (orbitEnd - 0.5)));
    const portrait = aspect < 1;
    const opening = ease(Math.min(progress / 0.18, 1));
    const start = portrait ? Math.min(0.18, 0.36 * aspect) : Math.min(0.28, 0.18 * aspect);
    const size = mix(
      start,
      portrait ? Math.min(0.31, 0.57 * aspect) : Math.min(0.52, 0.36 * aspect),
      opening,
    );
    const diameter = size * (1 + 0.56 * turn + 3.15 * close);
    // Project a sphere's tangent, rather than the equator, so it stays circular at close range.
    const distance = radius * Math.hypot(1, 1 / (diameter * Math.tan((camera.fov * DEG) / 2)));
    camera.position.copy(nearSide).lerp(zenith, turn).normalize().multiplyScalar(distance).add(center);
    camera.up.copy(north).lerp(mapNorth, turn).normalize();
    camera.lookAt(center);
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    const x = portrait ? 0 : mix(0.28, 0.36, opening) * (1 - close);
    const y = mix(0.2, portrait ? 0.17 : 0.09, opening) * (1 - close);
    camera.projectionMatrix.premultiply(shift.makeTranslation(x, y, 0));
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    return camera;
  };
}
