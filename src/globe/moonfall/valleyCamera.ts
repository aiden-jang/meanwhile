import { Matrix4, OrthographicCamera, PerspectiveCamera, Vector3 } from "three";
import { DEG } from "../../geo/sphere";
import { landing, traverses } from "../../sources/moonfall/apollo17";

const frames = traverses.map(({ stations }) => {
  const points = [landing, ...stations.map((stop) => stop.point)];
  const xs = points.map(([x]) => x);
  const zs = points.map(([, z]) => z);
  return {
    x: (Math.min(...xs) + Math.max(...xs)) / 2,
    z: (Math.min(...zs) + Math.max(...zs)) / 2,
    width: Math.max(3, Math.max(...xs) - Math.min(...xs)),
    height: Math.max(2.4, Math.max(...zs) - Math.min(...zs)),
  };
});

export function easeLunarMotion(t: number) {
  return t * t * (3 - 2 * t);
}

export function createValleyCamera() {
  const camera = new PerspectiveCamera(26, 1, 0.025, 120);
  const map = new OrthographicCamera(-1, 1, 1, -1, camera.near, camera.far);
  const target = new Vector3();
  const shift = new Matrix4();

  return (aspect: number, overhead: number, relief: number, descent: number, stop?: Vector3, eva = 0) => {
    const { x: centerX, z: centerZ, width, height } = frames[eva]!;
    const side = easeLunarMotion(Math.max(0, Math.min(1, (aspect - 0.72) / 0.45)));
    const wide = easeLunarMotion(Math.max(0, Math.min(1, (aspect - 1.65) / 0.52)));
    const halfHeight = Math.max(
      height * (1.12 + 0.21 * side + 0.35 * wide),
      (width * (0.7 + 0.26 * side)) / aspect,
    );
    const halfWidth = halfHeight * aspect;
    const dip = Math.sin(Math.PI * descent);
    const tilt = (39 + 16 * dip) * DEG * (1 - overhead);
    const radius = (halfHeight / Math.tan((camera.fov * DEG) / 2)) * (1 - 0.28 * dip);
    target.set(stop?.x ?? centerX, (stop?.y ?? 0.3) * relief, stop?.z ?? centerZ);
    camera.position.set(0, Math.cos(tilt) * radius, Math.sin(tilt) * radius).add(target);
    camera.up.set(0, Math.sin(tilt), -Math.cos(tilt));
    camera.lookAt(target);
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    map.left = -halfWidth;
    map.right = halfWidth;
    map.top = halfHeight;
    map.bottom = -halfHeight;
    map.updateProjectionMatrix();
    // Both matrices have clip-space W=1 at the pivot after normalization. The
    // stop keeps one screen position as foreshortening and elevation recede.
    const perspective = camera.projectionMatrix.elements;
    const plan = map.projectionMatrix.elements;
    for (let i = 0; i < perspective.length; i++) {
      perspective[i] = (perspective[i]! / radius) * (1 - overhead) + plan[i]! * overhead;
    }
    camera.projectionMatrix.premultiply(
      shift.makeTranslation(
        0.055 + 0.295 * side + (0.96 * (target.x - centerX)) / halfWidth,
        (0.72 * (centerZ - target.z)) / halfHeight + 0.035 - 0.1 * side + 0.34 * wide,
        0,
      ),
    );
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    return camera;
  };
}
