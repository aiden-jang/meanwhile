import { earthImages, takeEarthImage } from "./earthImages";
import {
  RepeatWrapping,
  TextureLoader,
  type LineBasicMaterial,
  type MeshBasicMaterial,
  type ShaderMaterial,
  Texture,
} from "three";
import { createFijiRelief, fijiReliefShader } from "./fijiRelief";
import { liveLayerView, type GlobePresentation } from "./presentationMode";
import { solarOffsetMinutes, landingSolarTime } from "./landingSolarClock";
import type { CameraState } from "./controlsTypes";
import { createTerrainDetail, terrainDetailShader } from "./terrainDetail";

export interface SurfaceView {
  globePresentation: GlobePresentation;
  landing: boolean;
  cutaway: { descent?: true | undefined; sweepKm?: number | undefined } | null;
  inspection: object | null;
}

function stationAtlas(view?: SurfaceView) {
  const mode = view?.globePresentation;
  return (
    typeof mode === "object" &&
    !!mode &&
    "kind" in mode &&
    mode.kind === "observation" &&
    (mode.cameraKey === "water:grace" ||
      mode.cameraKey === "rupture:tohoku-arrivals" ||
      mode.cameraKey === "tsunami:dart-archive" ||
      mode.cameraKey?.startsWith("swell:") === true ||
      mode.cameraKey?.startsWith("drifter:") === true)
  );
}

export function showsSatellite(view?: SurfaceView) {
  if (!view || view.inspection) return false;
  if (view.cutaway) return !!view.cutaway.descent;
  const mode = view.globePresentation;
  return (
    mode === null ||
    mode === "featured" ||
    mode === "landing" ||
    (typeof mode === "object" &&
      "kind" in mode &&
      mode.kind === "tonight" &&
      !!mode.earthReference &&
      !!mode.shower) ||
    (typeof mode === "object" &&
      mode &&
      "kind" in mode &&
      mode.kind === "observation" &&
      (!!mode.layerLocation || stationAtlas(view) || mode.cameraKey?.startsWith("smoke:") === true)) ||
    (mode === "dayline" && view.landing) ||
    (typeof mode === "object" &&
      "kind" in mode &&
      mode.kind === "map-layers" &&
      (view.landing || mode.base !== "dayline"))
  );
}

export function createEarthBasemap(
  canvas: HTMLCanvasElement,
  ocean: MeshBasicMaterial,
  fill: MeshBasicMaterial,
  grid: LineBasicMaterial,
  coast: LineBasicMaterial,
  night: ShaderMaterial,
  cinematic: { value: number },
  wake: () => void,
  initial: SurfaceView,
) {
  const strength = { value: 0 };
  const featured = { value: 0 };
  const stationTone = { value: 0 };
  const terrain = { value: null as Texture | null };
  const lights = { value: null as Texture | null };
  const relief = createFijiRelief(wake);
  const detail = createTerrainDetail(canvas, wake);
  const compile = ocean.onBeforeCompile;
  const key = ocean.customProgramCacheKey();
  ocean.onBeforeCompile = (shader, renderer) => {
    compile.call(ocean, shader, renderer);
    Object.assign(shader.uniforms, {
      uAtlasOn: strength,
      uCinematic: cinematic,
      uStationTone: stationTone,
      uFeatured: featured,
      uAtlas: terrain,
      uCityLights: lights,
      ...relief.uniforms,
      ...detail.uniforms,
    });
    shader.vertexShader = shader.vertexShader.replace(
      "void main() {",
      "varying vec2 vAtlas;\nvoid main() {\n vAtlas = aLonLat / vec2(360.0, 180.0) + 0.5;",
    );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "void main() {",
        `
      uniform float uAtlasOn;
      uniform float uCinematic;
      uniform float uStationTone;
      uniform float uFeatured;
      uniform sampler2D uAtlas;
      uniform sampler2D uCityLights;
      ${fijiReliefShader}
      ${terrainDetailShader}
      varying vec2 vAtlas;
      vec3 atlasToLinear(vec3 x) {
        return mix(x / 12.92, pow((x + .055) / 1.055, vec3(2.4)), step(vec3(.04045), x));
      }
      void main() {
    `,
      )
      .replace(
        "#include <alphamap_fragment>",
        `
      if (uAtlasOn > 0.5) {
        vec3 source = texture2D(uAtlas, vAtlas).rgb;
        if (uTerrainBounds.z > 0.) {
          vec2 dx = dFdx(vAtlas), dy = dFdy(vAtlas);
          source = sampleDetail(source, uTerrainPrevious, uTerrainPreviousBounds, vAtlas, dx, dy, 1.);
          source = sampleDetail(source, uTerrainDetail, uTerrainBounds, vAtlas, dx, dy, uTerrainMix);
        }
        float emission = pow(smoothstep(.065, .85, texture2D(uCityLights, vAtlas).r), 1.28);
        vec3 normal = normalize(vSurfaceDirection);
        float daylight = smoothstep(-.12, .41, dot(normal, normalize(uSurfaceSun)));
        float land = smoothstep(-.020, .060, source.r - source.b);
        vec3 surface = pow(source, vec3(.73));
        float luminance = dot(surface, vec3(.29, .55, .16));
        vec3 terrain = mix(vec3(luminance), surface, .73) * vec3(1.09, 1.075, 1.02);
        vec3 sea = mix(vec3(.030, .087, .116), vec3(.12, .29, .35), source.b);
        vec3 day = mix(sea, terrain, land);
        vec3 dusk = day * vec3(.47, .53, .60) + vec3(.030, .040, .055) + emission * vec3(.93, .70, .36);
        vec3 color = mix(dusk, day * 1.12, daylight);
        float facing = clamp(dot(normal, normalize(cameraPosition - vSurfaceWorld)), 0., 1.);
        color *= mix(.82, 1., mix(smoothstep(0., .70, facing), 1., uSurfaceMorph));
        if (uCinematic > .5 && uSurfaceMorph < 1.) {
          float light = dot(normal, normalize(uSurfaceSun));
          float tone = dot(source, vec3(.30, .55, .15));
          vec3 water = mix(vec3(.008, .043, .115), vec3(.025, .32, .43), source.b);
          vec3 rock = vec3(.056, .115, .135) + vec3(.73, .87, 1.) * pow(tone, 1.12) + .28 * (source - tone);
          vec3 ground = mix(water, rock, smoothstep(-.035, .065, source.r - source.b));
          vec3 dim = vec3(.009, .02, .049) + ground * vec3(.26, .34, .45);
          vec3 lit = mix(dim, ground * (.92 + .48 * max(light, 0.)), smoothstep(-.23, .43, light));
          lit += emission * (1. - smoothstep(-.13, .28, light)) * vec3(1., .738, .43);
          lit += vec3(.16, .50, 1.) * pow(1. - facing, 3.) * (.055 + .42 * daylight);
          if (uFeatured > .5) {
            vec3 natural = mix(water, terrain, smoothstep(-.035, .065, source.r - source.b));
            vec3 noon = natural * (1.10 + .26 * max(light, 0.));
            lit = mix(lit, noon, smoothstep(-.08, .54, light) * .88);
            lit += vec3(.20, .42, .72) * pow(1. - facing, 3.) * (.3 + daylight);
          }
          color = mix(lit, color, uSurfaceMorph);
        }
        if (uStationTone > .5) {
          float light = dot(color, vec3(.27, .60, .13));
          vec3 rock = mix(vec3(.10, .16, .17), vec3(.57, .63, .59), smoothstep(.09, .73, light));
          color = mix(mix(vec3(.030, .080, .104), vec3(.07, .14, .17), source.b), rock, land);
        }
        color = fijiReliefColor(color, vAtlas, normal);
        diffuseColor.rgb = atlasToLinear(clamp(color, 0., 1.));
      }
      #include <alphamap_fragment>
    `,
      );
  };
  ocean.customProgramCacheKey = () => key + "-earth-atlas-detail-fiji";

  let lastView: SurfaceView | undefined;
  let failed = false;
  let loaded = 0;
  let disposed = false;
  const defaultDepth = night.uniforms["uDepth"]!.value;
  const defaultLift = night.uniforms["uLift"]!.value;
  function release() {
    terrain.value?.dispose();
    lights.value?.dispose();
    terrain.value = lights.value = null;
  }
  function load(url: string) {
    const image = takeEarthImage(url);
    const texture = image
      ? new Texture(image)
      : new TextureLoader().load(
          url,
          () => {
            if (!disposed && !failed && ++loaded === 2) wake();
          },
          undefined,
          () => {
            failed = true;
            release();
          },
        );
    if (image) {
      loaded++;
      texture.needsUpdate = true;
    }
    texture.wrapS = RepeatWrapping;
    texture.anisotropy = 4;
    return texture;
  }
  function prepare() {
    if (failed || terrain.value) return;
    const images = earthImages();
    terrain.value = load(images.terrain);
    lights.value = load(images.lights);
  }
  // Start decoding while the scene is being assembled, before its first scheduled frame.
  if (showsSatellite(initial)) prepare();
  return {
    fijiRegistration: relief.uniforms.uFijiRegistration,
    litAt: (at: number) => landingSolarTime(at, lastView?.landing ? solarOffsetMinutes() : 0),
    stepDetail: detail.step,
    setView(view: SurfaceView | undefined, camera: CameraState) {
      view ??= lastView;
      lastView = view;
      const visible = showsSatellite(view);
      const mode = view?.globePresentation;
      const exploring = mode === null || liveLayerView(mode ?? null) !== null;
      cinematic.value = visible && !view?.cutaway && (view?.landing || exploring) ? 1 : 0;
      if (visible) prepare();
      const hasRelief = relief.set(view?.cutaway?.descent ? (view.cutaway.sweepKm ?? 0) : undefined);
      const enabled = visible && loaded === 2;
      detail.update(enabled && !view?.cutaway, camera);
      const isStationAtlas = enabled && stationAtlas(view);
      const focus = enabled && mode === "featured";
      featured.value = Number(focus);
      coast.visible = !(focus || (enabled && (hasRelief || isStationAtlas)));
      grid.visible = !focus;
      if (enabled === Boolean(strength.value) && isStationAtlas === Boolean(stationTone.value)) return;
      stationTone.value = Number(isStationAtlas);
      strength.value = Number(enabled);
      fill.visible = !enabled;
      grid.transparent = coast.transparent = enabled;
      grid.opacity = isStationAtlas ? 0.08 : enabled ? 0.22 : 1;
      coast.opacity = enabled ? 0.36 : 1;
      night.uniforms["uDepth"]!.value = enabled ? 0.12 : defaultDepth;
      night.uniforms["uLift"]!.value = enabled ? 0.023 : defaultLift;
      if (enabled) canvas.dataset.basemap = "satellite";
      else delete canvas.dataset.basemap;
    },
    dispose() {
      disposed = true;
      relief.dispose();
      detail.dispose();
      delete canvas.dataset.basemap;
      release();
    },
  };
}
