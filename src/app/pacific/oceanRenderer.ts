import * as T from "three";
import { oceanInstruments } from "./oceanInstruments";
import { ease } from "./aloha";
import { underwaterStart } from "./pacificMoment";
import approach from "./approach.webp";
import water from "./water.webp";
import bed from "./floor.webp";
const shader = `
uniform float aspect,clockT,phase,depth,travel,coverAmount;
uniform sampler2D approach,water,bed;
varying vec2 uv0;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.54);}
vec2 cover(vec2 p,float a){return (p-.5)*min(vec2(aspect/a,a/aspect),vec2(1.))+.5;}
void main(){
 vec2 uv=uv0;
 vec3 col;
  float flight=smoothstep(.4,.78,phase);
  float drop=smoothstep(.62,1.14,phase);
  vec2 aerial=cover(uv,.66667);
  aerial=(aerial-.5)*mix(1.,.58,flight)+vec2(.5,.57+.06*flight);
  vec3 sky=texture2D(approach,aerial).rgb;
  if(travel>.5) sky=mix(sky,vec3(.12,.27,.35)*dot(sky,vec3(.9)),.73);
  col=sky;
  float wave=.012*sin(uv.x*12.+clockT*.55)+.006*cos(uv.x*29.-clockT*.9);
  vec2 at=cover(uv,1.5);
  float k=1.-.18*drop;
  at=(at-.5)*k+vec2(.5,.47+.56*(1.-drop));
  at.y-=.03*(1.-drop);
  if(at.y>.82)at.y=.82+.175*(1.-exp(-5.714*(at.y-.82)));
  float yline=.718-at.y+wave;
  at.y+=wave*.23*exp(-abs(yline)*10.);
  float wet=smoothstep(.62,.94,phase);
  vec3 sea=texture2D(water,at).rgb;
  float inWater=smoothstep(-.04,.04,yline);
  float sink=1.-exp(-depth*.0035);
  float beam=sin(23.*at.x+6.*at.y+clockT*.3)+.44*sin(58.*at.x+16.*at.y-clockT*.2);
  sea+=vec3(.04,.13,.14)*pow(.5+.342*beam,5.)*inWater;
  sea=mix(sea,vec3(.016,.046,.094)+vec3(.01,.14,.21)*max(0.,uv.y-.2)*exp(-depth/1400.),sink);
  sea+=vec3(.023,.115,.152)*exp(-2.7*length((uv-vec2(.62,.69))*vec2(aspect,1.)));
  if(travel>.5)sea=mix(sea,vec3(.043,.16,.26)*dot(sea,vec3(1.4))+vec3(.012,.025,.055),.68);
  sea=mix(sea,texture2D(bed,cover(uv,1.5)).rgb,smoothstep(2600.,4700.,depth)*.88);
  for(int i=1;i<=3;i++){
   float j=float(i);
   vec2 grid=uv*vec2(aspect,1.)*(18.+j*9.)+vec2(clockT*.07*j,-depth*.008*j-clockT*.06*j);
   vec2 cell=floor(grid);float rand=hash(cell);
   float mote=length(fract(grid)-vec2(.15+.7*rand,.15+.7*hash(cell+5.)));
   sea+=vec3(.38,.75,.87)*(1.-smoothstep(.008,.04+.01*j,mote))*step(.91,rand)*inWater*.45;
  }
  col=mix(col,sea,wet);
 gl_FragColor=vec4(col,coverAmount);
}`;

export function createOceanRenderer(dialog: HTMLDialogElement, wake: () => void) {
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 100);
  camera.position.z = 10;
  const loader = new T.TextureLoader();
  let disposed = false;
  const refresh = () => {
    if (!disposed) wake();
  };
  const uniforms = {
    approach: { value: loader.load(approach, refresh) },
    water: { value: loader.load(water, refresh) },
    bed: { value: loader.load(bed, refresh) },
    aspect: { value: 1 },
    phase: { value: 0 },
    depth: { value: 0 },
    travel: { value: 0 },
    clockT: { value: 0 },
    coverAmount: { value: 0 },
  };
  const surface = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      vertexShader: "varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,.999,1.);}",
      fragmentShader: shader,
    }),
  );
  surface.frustumCulled = false;
  scene.add(surface);
  const [sensor, argo] = oceanInstruments(scene);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let last = 0,
    elapsed = 0,
    angle = 0.41;
  return {
    rotate(value: number) {
      angle += value;
      wake();
    },
    render(renderer: T.WebGLRenderer) {
      const handle = dialog.querySelector<HTMLElement>(".pacific-instrument");
      if (!handle) return;
      const phase = Number(handle.dataset.position) / underwaterStart;
      const alpha = ease(0.35, 0.7, phase);
      if (!alpha) return;
      const frame = renderer.domElement.getBoundingClientRect(),
        box = handle.getBoundingClientRect();
      const { width, height } = frame;
      if (!width || !height) return;
      const now = performance.now();
      if (!reduced.matches) elapsed += Math.min(70, now - last) / 1000;
      last = now;
      camera.left = -width / height;
      camera.right = -camera.left;
      camera.updateProjectionMatrix();
      uniforms.aspect.value = width / height;
      uniforms.depth.value = Number(handle.dataset.depth);
      uniforms.phase.value = phase;
      uniforms.clockT.value = elapsed;
      uniforms.travel.value = Number(handle.hasAttribute("data-argo"));
      uniforms.coverAmount.value = alpha;
      const obj = uniforms.travel.value ? argo : sensor;
      const size = box.width * ease(0.73, 1.04, phase);
      sensor.visible = argo.visible = false;
      obj.visible = size > 1;
      obj.scale.setScalar(size / height);
      obj.position.set(
        (2 * (box.left - frame.left) + box.width - width) / height,
        1 - (2 * (box.top - frame.top) + box.height) / height,
        0,
      );
      obj.rotation.set(
        0.19 + 0.025 * Math.sin(elapsed * 0.84),
        angle + 0.08 * Math.sin(elapsed * 0.28),
        0.022 * Math.cos(elapsed * 0.9),
      );
      const clear = renderer.autoClear;
      renderer.autoClear = false;
      try {
        renderer.clearDepth();
        surface.material.transparent = alpha < 1;
        surface.renderOrder = -1;
        renderer.render(scene, camera);
      } finally {
        renderer.autoClear = clear;
      }
    },
    dispose() {
      disposed = true;
      scene.traverse((obj) => {
        if (obj instanceof T.Mesh) {
          obj.geometry.dispose();
          obj.material.dispose();
        }
      });
      for (const map of [uniforms.approach, uniforms.water, uniforms.bed]) map.value.dispose();
    },
  };
}
