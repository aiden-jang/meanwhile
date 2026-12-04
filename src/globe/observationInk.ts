import { BufferAttribute, BufferGeometry, Color, DoubleSide, Mesh, ShaderMaterial, Vector2 } from "three";
import type { GeoPoint, ObservationPath } from "../app/observations/types";
import { toVec3 } from "../geo/sphere";
import { MORPH_GLSL } from "./morph";
import { wrapSegment } from "./observationSegment";

// Widen the already-projected segment in CSS pixels so the pen keeps its weight while Earth unfolds.
export function createObservationInk(morph: { value: number }, opacity: { value: number }) {
  const viewport = new Vector2(1, 1);
  const material = new ShaderMaterial({
    uniforms: { uMorph: morph, opacity, viewport: { value: viewport } },
    vertexShader: /* glsl */ `
      ${MORPH_GLSL}
      attribute vec3 aOther;
      attribute vec2 aOtherLonLat;
      attribute vec3 aCorner;
      attribute vec3 color;
      uniform vec2 viewport;
      varying vec3 tint;
      varying vec2 pen;
      varying float span;
      varying float radius;
      void main() {
        vec4 here = projectionMatrix * modelViewMatrix * vec4(fmProject(position),1.);
        vec4 there = projectionMatrix * modelViewMatrix * vec4(fmProjectAt(aOther,aOtherLonLat),1.);
        float end = aCorner.x, side = aCorner.y;
        radius = aCorner.z * .5;
        float pad = radius + .55;
        vec2 projected = (there.xy / there.w - here.xy / here.w) * viewport * .5;
        span = length(projected);
        vec2 dir = projected / max(span,.0001);
        vec2 normal = vec2(-dir.y, dir.x) * (1. - 2. * end);
        here.xy += (-dir + normal * side) * (2. * pad / viewport) * here.w;
        gl_Position = here;
        pen = vec2(mix(-pad,span + pad,end),side*pad);
        tint = color;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float opacity;
      varying vec3 tint;
      varying vec2 pen;
      varying float span;
      varying float radius;
      void main() {
        float cap = max(max(-pen.x,pen.x-span),0.);
        float distance = length(vec2(cap,pen.y));
        float coverage = 1. - smoothstep(radius - .45, radius + .45, distance);
        gl_FragColor = vec4(tint,opacity*coverage);
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    forceSinglePass: true,
  });
  const mesh = new Mesh(new BufferGeometry(), material);
  mesh.frustumCulled = mesh.visible = false;
  mesh.renderOrder = 5.5;
  mesh.onBeforeRender = (renderer) => {
    renderer.getSize(viewport);
  };
  return {
    mesh,
    set(lines: readonly ObservationPath[] | undefined) {
      if (!lines?.some((line) => line.widthPx !== undefined)) {
        if (mesh.visible) {
          mesh.geometry.dispose();
          mesh.geometry = new BufferGeometry();
          mesh.visible = false;
        }
        return;
      }
      mesh.visible = true;
      const positions: number[] = [],
        coordinates: number[] = [],
        others: number[] = [],
        otherCoordinates: number[] = [];
      const colors: number[] = [],
        corners: number[] = [],
        indices: number[] = [];
      const shade = new Color();
      for (const { points, color, widthPx } of lines) {
        if (widthPx === undefined) continue;
        shade.setHex(color ?? 0xffffff);
        const vertex = (p: GeoPoint, q: GeoPoint, end: number, side: number) => {
          positions.push(...toVec3(p.lon, p.lat, 1 + (p.lift ?? 0.012)));
          coordinates.push(p.lon, p.lat);
          others.push(...toVec3(q.lon, q.lat, 1 + (q.lift ?? 0.012)));
          otherCoordinates.push(q.lon, q.lat);
          corners.push(end, side, widthPx);
          colors.push(shade.r, shade.g, shade.b);
        };
        for (let i = 1; i < points.length; i++)
          wrapSegment(points[i - 1]!, points[i]!, (a, b) => {
            const index = positions.length / 3;
            vertex(a, b, 0, 1);
            vertex(a, b, 0, -1);
            vertex(b, a, 1, 1);
            vertex(b, a, 1, -1);
            indices.push(index, index + 1, index + 2, index + 2, index + 1, index + 3);
          });
      }
      const attr = (values: number[], size: number) => new BufferAttribute(new Float32Array(values), size);
      const geometry = new BufferGeometry()
        .setAttribute("position", attr(positions, 3))
        .setAttribute("aLonLat", attr(coordinates, 2))
        .setAttribute("aOther", attr(others, 3))
        .setAttribute("aOtherLonLat", attr(otherCoordinates, 2))
        .setAttribute("aCorner", attr(corners, 3))
        .setAttribute("color", attr(colors, 3))
        .setIndex(indices);
      mesh.geometry.dispose();
      mesh.geometry = geometry;
    },
    dispose() {
      mesh.geometry.dispose();
      material.dispose();
    },
  };
}
