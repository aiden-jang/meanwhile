import {
  Color,
  Mesh,
  ShaderMaterial,
  SphereGeometry,
  TextureLoader,
  Vector2,
  type Texture,
  type Vector3,
} from "three";
import { moonPosition, moonRadii, MOON_RADIUS_KM } from "../geo/moon";
import moonMap from "../sources/moonfall/recordings/moon.webp";
import { toVec3 } from "../geo/sphere";

/* The moon, at its real distance, size and phase. See ARCHITECTURE.md#srcglobemoonts. */

/** Lunar grey, faintly warm, and kept well inside the chroma the interface allows anything painted. */
const COLOR_MOON = new Color(0xb8b4ae);

/* The eclipsed moon, and the one warm hue this app admits on purpose. Not a second exception to the hue ban
   - the same one from the far end of the ray. See ARCHITECTURE.md#srcglobemoonts. */
const COLOR_ECLIPSED = new Color(0x6e3a2c);

/** In globe radii, from the real numbers. */
const MOON_SIZE = moonRadii(MOON_RADIUS_KM);

const MOON = {
  vertexShader: /* glsl */ `
    varying vec3 vNormal, vLocalLight;
    uniform vec2 uDisc;
    uniform vec3 uSun;
    void main() {
      vNormal = normalize(normal);
      vLocalLight = uSun;
      if (uDisc.x > 0.0) {
        // Enlarge about the projected centre without moving the terminator or changing the orbit.
        vec3 centre = modelMatrix[3].xyz;
        vec3 face = normalize(cameraPosition - centre);
        vec3 up = vec3(viewMatrix[0].y, viewMatrix[1].y, viewMatrix[2].y);
        vec3 right = normalize(cross(up, face));
        vLocalLight = vec3(dot(uSun, right), dot(uSun, cross(face, right)), dot(uSun, face));
        gl_Position = projectionMatrix * viewMatrix * vec4(centre, 1.0);
        gl_Position.xy += normal.xy * uDisc * gl_Position.w;
      } else {
        gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
      }
    }`,
  fragmentShader: /* glsl */ `
    uniform vec3 uColor;
    uniform vec3 uEclipsed;
    uniform float uUmbral;
    uniform vec2 uDisc;
    uniform sampler2D uSurface;
    uniform bool uTextured;
    uniform float uOpacity, uLocal;
    varying vec3 vNormal, vLocalLight;

    void main() {
      vec3 n = normalize(vNormal);
      float lit = dot(n, normalize(vLocalLight));
      if (uDisc.x > 0.0) {
        vec2 uv = vec2(0.5) + vec2(atan(n.x, n.z) / 6.2831853, asin(clamp(n.y, -1.0, 1.0)) / 3.1415927);
        float albedo = uTextured ? clamp(1.37 * texture2D(uSurface, uv).r - 0.24, 0.0, 1.0) : 0.78;
        float daylight = max(0.0, lit);
        float illumination = 0.052 + 0.948 * sqrt(daylight * (0.57 + 0.86 / (0.18 + daylight + n.z)));
        vec3 surface = albedo * illumination * vec3(1.025, 1.012, 0.977) + vec3(0., 0.004, 0.027);
        gl_FragColor = vec4(mix(surface, uEclipsed * albedo, uUmbral), uOpacity);
        return;
      }

      /*
        A hard terminator, because the moon has no atmosphere to soften one. The Earth's night wash fades
        over several degrees because air scatters light round the limb; copying that here would be a
        borrowed effect. The narrow smoothstep is antialiasing and nothing else.
      */
      float day = smoothstep(-0.02, 0.06, lit);

      /*
        Limb darkening, which on the moon is the opposite of subtle. A Lambert sphere renders full moon as a
        bright centre fading to a dark rim, and the real one is famously flat to the edge, because the
        regolith backscatters.
      */
      float shade = mix(0.72, 1.0, pow(max(lit, 0.0), 0.35));
      if (day < 0.004) discard;

      /* The Earth's shadow, which does not care which way the moon is facing. See ARCHITECTURE.md#srcglobemoonts. */
      vec3 dayColor = mix(uColor, vec3(0.83, 0.84, 0.88), uLocal);
      vec3 body = mix(dayColor * shade, uEclipsed * mix(1.0, 0.55, uUmbral), uUmbral);
      gl_FragColor = vec4(body, day * uOpacity);
    }`,
};

export interface MoonLayer {
  object: Mesh;
  /** Places it for the moment on screen. Called wherever the sun is aimed, from the same clock. */
  setTime: (at: number, sunDir: Vector3) => void;
  /** How much of the face the Earth's shadow covers, 0 to 1. */
  setUmbral: (value: number) => void;
  /** Fades with the morph to the flat map, which has no sky to hang a moon in. */
  setOpacity: (value: number, localScale: number) => void;
  dispose: () => void;
}

export function createMoon(canvas: HTMLCanvasElement, wake: () => void): MoonLayer {
  const disc = new Vector2();
  const surface = { value: null as Texture | null };
  let request: Texture | undefined;
  const geometry = new SphereGeometry(MOON_SIZE, 48, 32);
  const material = new ShaderMaterial({
    ...MOON,
    uniforms: {
      uColor: { value: COLOR_MOON },
      uEclipsed: { value: COLOR_ECLIPSED },
      // 0 on all but a couple of days a year. See `lunarEclipse`.
      uUmbral: { value: 0 },
      uSun: { value: null },
      uOpacity: { value: 1 },
      uLocal: { value: 0 },
      uDisc: { value: disc },
      uSurface: surface,
      uTextured: { value: false },
    },
    transparent: true,
    // Solid despite being transparent: see the note above. This is what lets it cover a star.
    depthWrite: true,
  });

  const object = new Mesh(geometry, material);
  // After the sky and before everything belonging to the planet.
  object.renderOrder = -1.5;

  function releaseSurface() {
    request?.dispose();
    request = undefined;
    surface.value = null;
    material.uniforms["uTextured"]!.value = false;
  }

  return {
    object,
    setTime: (at, sunDir) => {
      const { lon, lat, distanceKm } = moonPosition(at);
      const [x, y, z] = toVec3(lon, lat, moonRadii(distanceKm));
      object.position.set(x, y, z);
      material.uniforms["uSun"]!.value = sunDir;
    },
    setUmbral: (value) => {
      material.uniforms["uUmbral"]!.value = Math.max(0, Math.min(1, value));
    },
    setOpacity: (value, localScale) => {
      disc.set(0, 0);
      const handle =
        localScale > 0 &&
        canvas.closest(".zones:has(.sky-watch)")?.querySelector<HTMLElement>("[data-moon-control]");
      if (handle) {
        request ??= new TextureLoader().load(moonMap, (texture) => {
          if (texture !== request) return;
          surface.value = texture;
          material.uniforms["uTextured"]!.value = true;
          wake();
        });
        const { clientWidth: w, clientHeight: h } = canvas;
        const size = handle.offsetWidth;
        if (w && h) disc.set(size / w, size / h);
      } else if (request && localScale === 0) releaseSurface();
      object.frustumCulled = !disc.x;
      object.scale.setScalar(1 + localScale);
      material.uniforms["uLocal"]!.value = Math.min(1, localScale);
      material.uniforms["uOpacity"]!.value = value;
      object.visible = value > 0.001;
    },
    dispose: () => {
      releaseSurface();
      geometry.dispose();
      material.dispose();
    },
  };
}
