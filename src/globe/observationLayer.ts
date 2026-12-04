import { wrapSegment } from "./observationSegment";
import { createObservationInk } from "./observationInk";
import { createSurfaceWind } from "./surfaceWind";
import { projectSurvey } from "./surveyProjection";
import { newObservationPlace, sameObservationSurface } from "./observationTransition";
import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  Group,
  LineSegments,
  Points,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  Texture,
  Vector3,
  type PerspectiveCamera,
  type Scene,
  type WebGLRenderer,
} from "three";
import type { GeoPoint, ObservationFrame, ObservationView } from "../app/observations/types";
import { DEG, toVec3 } from "../geo/sphere";
import { MORPH_GLSL } from "./morph";
import { createObservationRaster } from "./observationRasterMaterial";
import { positionSurveyLens, SURVEY_RASTER_RADIUS } from "./surveyLens";
import type { Controls } from "./controlsTypes";
import { createObservationCurtain } from "./observationCurtain";
import { createObservationTerrain } from "./observationTerrain";
import { createObservationFault } from "./observationFault";
import { createObservationMoon } from "./observationMoon";

const INK = 0x8adbd8;
const PALE = 0xe6f1fa;
const FULL = [-180, -90, 180, 90] as const;

function rows() {
  const position: number[] = [];
  const coordinates: number[] = [];
  const colors: number[] = [];
  const sizes: number[] = [];
  const times: number[] = [];
  const color = new Color();
  return {
    push(point: GeoPoint, rgb: number, size = 0, elapsed = 0) {
      position.push(...toVec3(point.lon, point.lat, 1 + (point.lift ?? 0.012)));
      coordinates.push(point.lon, point.lat);
      color.setHex(rgb);
      colors.push(color.r, color.g, color.b);
      sizes.push(size);
      times.push(elapsed);
    },
    geometry() {
      return new BufferGeometry()
        .setAttribute("position", new BufferAttribute(new Float32Array(position), 3))
        .setAttribute("aLonLat", new BufferAttribute(new Float32Array(coordinates), 2))
        .setAttribute("color", new BufferAttribute(new Float32Array(colors), 3))
        .setAttribute("aSize", new BufferAttribute(new Float32Array(sizes), 1))
        .setAttribute("aElapsed", new BufferAttribute(new Float32Array(times), 1));
    },
  };
}

type Raster = NonNullable<ObservationFrame["raster"]>;

export function rasterGeometry(bounds: NonNullable<Raster["bounds"]>, corners?: Raster["corners"]) {
  const [west, south, east, north] = bounds;
  const geometry = new SphereGeometry(
    SURVEY_RASTER_RADIUS,
    64,
    42,
    (west + 90) * DEG,
    (east - west) * DEG,
    (90 - north) * DEG,
    (north - south) * DEG,
  );
  const uv = geometry.attributes.uv!;
  const vertices = geometry.attributes.position!;
  const coordinates = new Float32Array(uv.count * 2);
  for (let i = 0; i < uv.count; i++) {
    const u = Math.min(1, Math.max(0, uv.getX(i)));
    const v = uv.getY(i);
    let lon = west + (east - west) * u;
    let lat = south + (north - south) * v;
    if (corners) {
      const [sw, se, nw, ne] = corners;
      const mix = (a: number, b: number, c: number, d: number) =>
        (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
      lon = mix(sw.lon, se.lon, nw.lon, ne.lon);
      lat = mix(sw.lat, se.lat, nw.lat, ne.lat);
      vertices.setXYZ(i, ...toVec3(lon, lat, SURVEY_RASTER_RADIUS));
    }
    coordinates[i * 2] = lon;
    coordinates[i * 2 + 1] = lat;
  }
  geometry.setAttribute("aLonLat", new BufferAttribute(coordinates, 2));
  return geometry;
}

export function createObservationLayer(morph: { value: number }) {
  const object = new Group();
  const wind = createSurfaceWind(morph);
  object.add(wind.mesh);
  const curtain = createObservationCurtain(morph);
  object.add(curtain.object);
  const terrain = createObservationTerrain(morph);
  object.add(terrain.object);
  const moon = createObservationMoon(morph);
  object.add(moon.object);
  const orbital = { value: 0 };
  const markWindow = { value: new Vector3(0, 0, -1) };
  let fault: ReturnType<typeof createObservationFault> | undefined;
  const lineMaterial = new ShaderMaterial({
    uniforms: {
      uMorph: morph,
      opacity: { value: 0.88 },
      phase: { value: -1 },
      traceProgress: { value: 1.1 },
      orbital,
    },
    vertexShader: /* glsl */ `
      ${MORPH_GLSL}
      attribute vec3 color;
      attribute float aSize;
      varying vec3 tint;
      varying float trail;
      varying float pathVisibility;
      varying float traced;
      attribute float aElapsed;
      uniform float orbital;
      void main() {
        tint = color;
        trail = aSize;
        pathVisibility = 1.0 - mod(aElapsed, 2.0) * smoothstep(0.0, 0.75, uMorph);
        traced = step(1.5, aElapsed);
        vec3 point=mix(position,normalize(position)*1.012,uMorph*orbital);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(fmProject(point), 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 tint;
      varying float trail;
      varying float pathVisibility;
      varying float traced;
      uniform float phase;
      uniform float traceProgress;
      uniform float opacity;
      void main() {
        float distance = (trail - phase) * 6.0;
        float head = exp(-distance * distance);
        float amount = phase < 0.0 ? 1.0 : (0.35 + 0.65 * head);
        float drawn = 1.0 - traced * smoothstep(traceProgress - 0.018, traceProgress + 0.012, trail);
        gl_FragColor = vec4(tint, opacity * amount * pathVisibility * drawn);
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
  });
  const ink = createObservationInk(morph, lineMaterial.uniforms.opacity!);
  object.add(ink.mesh);
  const line = new LineSegments(new BufferGeometry(), lineMaterial);
  const dot = new Points(
    new BufferGeometry(),
    new ShaderMaterial({
      uniforms: {
        orbital,
        uMorph: morph,
        pixelRatio: { value: 1 },
        markWindow,
        reveal: { value: 1 },
        lightning: { value: 0 },
      },
      vertexShader: /* glsl */ `
      ${MORPH_GLSL}
      attribute vec3 color;
      attribute float aSize;
      attribute float aElapsed;
      uniform vec3 markWindow;
      uniform float orbital;
      uniform float pixelRatio;
      varying vec3 tint;
      varying float visiblePoint;
      void main() {
        bool windowed = markWindow.z >= 0.0;
        float bright = windowed ? step(markWindow.x, aElapsed) * (1.0 - step(markWindow.y, aElapsed)) : 0.0;
        visiblePoint = windowed ? (markWindow.z == 0.0 && aElapsed > markWindow.y ? 0.0 : mix(0.28, 1.0, bright)) : 1.0;
        tint = mix(color, vec3(0.92, 0.85, 1.0), bright * 0.82);
        vec3 point=mix(position,normalize(position)*1.012,uMorph*orbital);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(fmProject(point), 1.0);
        gl_PointSize = aSize * pixelRatio * mix(1.0, 2.4, bright);
      }
    `,
      fragmentShader: /* glsl */ `
      varying vec3 tint;
      uniform float reveal;
      uniform float lightning;
      varying float visiblePoint;
      void main() {
        float r = length(gl_PointCoord - 0.5);
        float core = 1.0 - smoothstep(0.15, 0.24, r);
        float rim = (1.0 - smoothstep(0.38, 0.5, r)) * smoothstep(0.26, 0.34, r);
        gl_FragColor = vec4(tint, reveal * visiblePoint * (core + rim * 0.43));
        #include <colorspace_fragment>
        if (lightning > 0.5) {
          vec2 p = abs(gl_PointCoord - 0.5);
          float d = p.x + p.y * 0.76;
          float core = 1.0 - smoothstep(0.19, 0.26, d);
          float border = 1.0 - smoothstep(0.28, 0.39, d);
          gl_FragColor = vec4(mix(vec3(0.18,0.16,0.13), vec3(1.0,0.87,0.62), core), border * reveal);
        }
      }
    `,
      transparent: true,
      depthWrite: false,
    }),
  );
  const { raster, sweep, divider, feather, fold, aperture } = createObservationRaster(morph);
  raster.renderOrder = 4;
  line.renderOrder = 5;
  dot.renderOrder = 6;
  raster.frustumCulled = line.frustumCulled = dot.frustumCulled = false;
  dot.onBeforeRender = (renderer) => {
    dot.material.uniforms["pixelRatio"]!.value = renderer.getPixelRatio();
  };
  raster.visible = line.visible = dot.visible = object.visible = false;
  object.add(raster, line, dot);
  let prior: ObservationView | null = null;
  let reveal = 0,
    travel = 0,
    departure = 0;
  let rasterPrepared = false;
  function set(view: ObservationView | null) {
    if (view === prior) return;
    if (!view?.departing) departure = 0;
    wind.set(view?.frame.paths ? undefined : view?.frame.windGrid);
    dot.material.uniforms.lightning!.value = Number(view?.frame.lightningAt !== undefined);
    curtain.set(view?.curtain);
    terrain.set(view?.terrain);
    if (view?.fault && !fault) {
      fault = createObservationFault(morph);
      object.add(fault.object);
    }
    fault?.set(view?.fault);
    moon.set(view);
    orbital.value = view?.frame.orbit ? 1 : 0;
    const movingToPlace = newObservationPlace(view, prior);
    const reframe = movingToPlace && sameObservationSurface(view, prior);
    if (movingToPlace && !reframe) reveal = 0;
    object.visible = !!view;
    if (!reframe && (view?.frame.paths !== prior?.frame.paths || view?.frame.raster !== prior?.frame.raster))
      travel = 0;
    if (view?.frame.paths !== prior?.frame.paths) {
      ink.set(view?.frame.paths);
      const paths = rows();
      for (const { points, color = INK, spaceOnly = false, trace = false, widthPx } of view?.frame.paths ??
        []) {
        if (widthPx !== undefined) continue;
        for (let i = 1; i < points.length; i++)
          wrapSegment(points[i - 1]!, points[i]!, (a, b) => {
            paths.push(a, color, (i - 1) / (points.length - 1), Number(spaceOnly) + 2 * Number(trace));
            paths.push(b, color, i / (points.length - 1), Number(spaceOnly) + 2 * Number(trace));
          });
      }
      line.geometry.dispose();
      line.geometry = paths.geometry();
      line.visible = line.geometry.getAttribute("position").count > 0;
    }
    const window = view?.frame.markWindow;
    if (window) markWindow.value.set(window.from, window.to, Number(window.showAhead));
    else markWindow.value.z = -1;
    if (view?.frame.marks !== prior?.frame.marks) {
      const marks = rows();
      for (const mark of view?.frame.marks ?? [])
        marks.push(mark, mark.color ?? PALE, mark.size ?? 13, mark.elapsed);
      dot.geometry.dispose();
      dot.geometry = marks.geometry();
      dot.visible = dot.geometry.getAttribute("position").count > 0;
    }
    divider.value = view?.surveyLens ? 0 : (view?.surveyDivider ?? -1);
    feather.value = view?.frame.raster?.feather ?? 0;
    const image = view?.frame.raster ? (view.surface ?? view.image) : null;
    const priorImage = prior?.frame.raster ? (prior.surface ?? prior.image) : null;
    if (image !== priorImage) {
      raster.material.map?.dispose();
      raster.material.map = view?.surface
        ? new CanvasTexture(view.surface)
        : image
          ? new Texture(image)
          : null;
      if (raster.material.map) {
        raster.material.map.colorSpace = SRGBColorSpace;
        raster.material.map.needsUpdate = true;
      }
      raster.material.needsUpdate = true;
    } else if (view?.surface && divider.value < 0 && raster.material.map)
      raster.material.map.needsUpdate = true;
    const bounds = view?.frame.raster?.bounds ?? FULL;
    const corners = view?.frame.raster?.corners;
    if (
      image &&
      (!priorImage ||
        bounds !== (prior?.frame.raster?.bounds ?? FULL) ||
        corners !== prior?.frame.raster?.corners)
    ) {
      raster.geometry.dispose();
      raster.geometry = rasterGeometry(bounds, corners);
    }
    raster.visible = !!image;
    prior = view;
  }
  return {
    object,
    set,
    positionReadings(canvas: HTMLCanvasElement, controls: Controls, camera: PerspectiveCamera) {
      projectSurvey(canvas, camera, controls, prior?.curtain, curtain.opened, curtain.folded);
      positionSurveyLens(prior?.surveyLens, canvas, controls, aperture.value);
    },
    prepareRaster(renderer: WebGLRenderer, camera: PerspectiveCamera, scene: Scene) {
      if (rasterPrepared || raster.material.map || renderer.getContext().isContextLost()) return;
      rasterPrepared = true;
      const placeholder = Object.assign(new Texture(), { colorSpace: SRGBColorSpace });
      raster.material.map = placeholder;
      renderer.compile(raster, camera, scene);
      raster.material.map = null;
      placeholder.dispose();
    },
    foldCurtain: curtain.fold,
    dispose() {
      object.removeFromParent();
      prior = null;
      raster.material.map?.dispose();
      for (const layer of [raster, line, dot]) {
        layer.geometry.dispose();
        layer.material.dispose();
      }
      wind.dispose();
      curtain.dispose();
      terrain.dispose();
      ink.dispose();
      fault?.dispose();
      moon.dispose();
    },
    step(dt: number, reduced: boolean, layerWeight = 1, elapsed = dt, viewZoom = 1) {
      const unfolding = curtain.step(dt, reduced, elapsed);
      const lifting = terrain.step(dt, reduced);
      if (!prior) return false;
      reveal = reduced ? 1 : Math.min(1, reveal + dt / 1.15);
      if (prior.departing) departure = reduced ? 1 : Math.min(1, departure + elapsed / 0.32);
      const fade = departure * departure * (3 - 2 * departure);
      fold.value = fade;
      const strength = reveal * reveal * (3 - 2 * reveal) * (1 - fade) * layerWeight;
      const blowing = wind.step(dt, reduced, strength, viewZoom);
      dot.material.uniforms.reveal!.value = strength;
      raster.material.opacity = strength * (prior.frame.raster?.opacity ?? 0.88);
      travel = Math.min(1, travel + dt / 1.05);
      sweep.value = prior.frame.raster?.sweep && !reduced ? travel * 1.1 - 0.05 : 1.05;
      const sweeping = prior.frame.raster?.sweep && !reduced && travel < 1;
      const flowing = prior.frame.flow && !reduced && travel < 1;
      lineMaterial.uniforms.opacity!.value = strength * (prior.frame.pathOpacity ?? 0.88);
      lineMaterial.uniforms.phase!.value = flowing ? travel : -1;
      lineMaterial.uniforms.traceProgress!.value = reduced
        ? 1.1
        : (prior.traceProgress ?? (flowing ? travel * 1.03 : 1.1));
      return (
        (prior.departing && departure < 1) ||
        reveal < 1 ||
        !!flowing ||
        !!sweeping ||
        unfolding ||
        lifting ||
        blowing
      );
    },
  };
}
