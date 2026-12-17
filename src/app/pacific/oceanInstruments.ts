import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

function batch(group: T.Group) {
  const batches = new Map<number, T.BufferGeometry[]>();
  for (const part of group.children) {
    if (!(part instanceof T.Mesh)) continue;
    const mesh = part as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>;
    mesh.updateMatrix();
    const color = mesh.material.color.getHex();
    const same = batches.get(color) ?? [];
    same.push(mesh.geometry.applyMatrix4(mesh.matrix));
    batches.set(color, same);
    mesh.material.dispose();
  }
  group.clear();
  for (const [color, parts] of batches) {
    group.add(
      new T.Mesh(
        mergeGeometries(parts),
        new T.MeshStandardMaterial({ color, roughness: 0.39, metalness: 0.32 }),
      ),
    );
    for (const part of parts) part.dispose();
  }
}
export function oceanInstruments(scene: T.Scene) {
  const sensor = new T.Group(),
    argo = new T.Group();
  scene.add(sensor, argo);
  const metal = 0xa2b1b7,
    brass = 0xd9aa67,
    ink = 0x17212d;
  function tube(obj: T.Group, x: number, y: number, z: number, r: number, h: number, color: number, r2 = r) {
    const mesh = new T.Mesh(
      new T.CylinderGeometry(r, r2, h, 16),
      new T.MeshStandardMaterial({ color, roughness: 0.39 }),
    );
    mesh.position.set(x, y, z);
    obj.add(mesh);
    return mesh;
  }
  function ring(obj: T.Group, r: number, y: number, thick: number, color: number) {
    const m = new T.Mesh(
      new T.TorusGeometry(r, thick, 8, 40),
      new T.MeshStandardMaterial({ color, metalness: 0.54, roughness: 0.28 }),
    );
    m.position.y = y;
    m.rotation.x = Math.PI / 2;
    obj.add(m);
    return m;
  }
  for (const y of [-0.77, 0.74]) ring(sensor, 0.78, y, 0.025, metal);
  ring(sensor, 0.67, -0.3, 0.017, brass);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6,
      x = Math.sin(a),
      z = Math.cos(a);
    tube(sensor, 0.54 * x, 0, 0.54 * z, 0.123, 1.12, i === 2 ? 0xe69828 : ink);
    for (const s of [-1, 1]) {
      tube(sensor, 0.54 * x, 0.55 * s, 0.54 * z, 0.135, 0.065, metal);
      tube(sensor, 0.54 * x, 0.63 * s, 0.54 * z, 0.04, 0.12, brass);
    }
    if (i % 2 === 0) {
      tube(sensor, 0.78 * x, -0.015, 0.78 * z, 0.019, 1.53, metal);
      const arm = tube(sensor, 0.38 * x, 0.81, 0.38 * z, 0.015, 0.8, metal);
      arm.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(x, -0.2, z).normalize());
    }
  }
  tube(sensor, 0, 0, 0, 0.19, 1.59, ink);
  tube(sensor, 0, 0.84, 0, 0.07, 0.21, brass);
  tube(sensor, 0, 5.9, 0, 0.007, 10, 0xb2a993);
  tube(argo, 0, 0, 0, 0.206, 1.25, 0xff9c2d);
  tube(argo, 0, 0.61, 0, 0.212, 0.16, ink);
  tube(argo, 0, -0.64, 0, 0.212, 0.13, ink);
  tube(argo, 0, -0.77, 0, 0.193, 0.18, metal, 0.12);
  tube(argo, 0, 0.74, 0, 0.132, 0.12, brass);
  tube(argo, 0, 1.03, 0, 0.019, 0.52, metal);
  tube(argo, 0.11, 0.89, 0, 0.029, 0.32, ink);
  tube(argo, 0, 1.32, 0, 0.035, 0.085, 0xeaffe8);
  for (const y of [-0.31, -0.21, 0.5]) ring(argo, 0.207, y, 0.013, ink);
  scene.add(new T.HemisphereLight(0xd5fbff, 0x6797b0, 1.12));
  for (const [x, y, z, color, power] of [
    [4, 3, 1, 0xffd5a5, 3.7],
    [-3, 1, 2, 0x8cd8ff, 2.1],
    [1, 4, -3, 0x9aeaff, 4],
  ]) {
    const l = new T.DirectionalLight(color, power);
    l.position.set(x, y, z);
    scene.add(l);
  }

  batch(sensor);
  batch(argo);
  return [sensor, argo] as const;
}
