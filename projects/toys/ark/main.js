const economy = document.getElementById('viewerRoot')?.dataset.render === 'compact';
import {
  T,
  D,
  v,
  pose,
  explode,
  collectOffsets,
  units,
  motions,
  steps,
  pivots,
  asset,
  refs,
  animations,
  materials,
} from './core.js';

import { RoomEnvironment } from '../model-kit/render.js';
import { OrbitControls } from '../../games/rooftop-reunion/vendor/OrbitControls.js';
import { grade } from './grading.js';
import { build } from './ark.js';
import { controlsUI } from './ui.js';
const host = document.querySelector('.model-stage');
const renderer = new T.WebGLRenderer({
  antialias: !economy,
  alpha: true,
  preserveDrawingBuffer: true,
  powerPreference: 'high-performance',
});
renderer.setClearColor(0, 0);
renderer.shadowMap.enabled = !economy;
renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.945;
host.prepend(renderer.domElement);
const camera = new T.PerspectiveCamera(21, 1, 0.4, 45200);
const scene = new T.Scene(),
  orb = new OrbitControls(camera, renderer.domElement);
orb.maxDistance = 36000;
orb.minDistance = 0.9;
orb.screenSpacePanning = true;
orb.zoomToCursor = true;
orb.rotateSpeed = 0.655;
const sky = new RoomEnvironment(),
  pm = new T.PMREMGenerator(renderer),
  env = pm.fromScene(sky, 0.017);
scene.environment = env.texture;
scene.environmentIntensity = 0.33;
sky.dispose();
pm.dispose();
const hemi = new T.HemisphereLight(0xc4deff, 0xbca98c, 0.486);
scene.add(hemi);
function sun(dir, col, strength, sh = false) {
  const l = new T.DirectionalLight(col, strength);
  l.position.copy(
    v(...dir)
      .normalize()
      .multiplyScalar(3500)
  );
  scene.add(l, l.target);
  if (sh) {
    l.castShadow = true;
    l.shadow.mapSize.set(3072, 3072);
    l.shadow.bias = -0.000045;
    l.shadow.normalBias = 0.142;
    Object.assign(l.shadow.camera, { left: -841, right: 841, top: 841, bottom: -841, near: 100, far: 6500 });
    l.shadow.camera.updateProjectionMatrix();
  }
  return l;
}
const key = sun([-0.54, 1, 0.689], 0xfff1d7, 2.36, true);
const back = sun([0.37, 0.46, -1.06], 0xc1d7ff, 2.26);
const edge = sun([0.6, -0.5, 0.4], 0xc7deff, 1.02);
const focusLight = new T.DirectionalLight(0xe3ecff, 0.36);
scene.add(focusLight, focusLight.target);
const holder = new T.Group();
scene.add(holder);

build();
collectOffsets();
holder.add(asset);
const clips = animations();
let geos = new Set(),
  mats = new Set(),
  stats = {
    units: units.length,
    objects: 0,
    meshes: 0,
    triangles: 0,
    pieces: 0,
    animated: pivots.length,
    actions: clips.map((t) => [t.name, t.tracks.length]),
  };
asset.traverse((o) => {
  stats.objects++;
  stats.pieces += o.userData.pieces || 0;
  if (o.isMesh) {
    geos.add(o.geometry);
    stats.meshes++;
    stats.triangles += o.geometry.index.count / 3;
    mats.add(o.material);
  }
});
stats.materials = mats.size;
stats.shared = geos.size;
const fx = grade(renderer, scene, camera);
const star = starfield();
scene.add(star);
function starfield() {
  const plane = new T.PlaneGeometry(2, 2);
  const shader = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    uniforms: {
      basis: { value: new T.Matrix4() },
      aspect: { value: 1.5 },
      exposure: { value: 1 },
      clean: { value: 0 },
    },
    vertexShader: 'varying vec2 q;void main(){q=position.xy;gl_Position=vec4(q,.999,1.);}',
    fragmentShader: `varying vec2 q;
 uniform float aspect;
 uniform float clean;
 uniform mat4 basis;
 float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
 float neb(vec2 p){
 vec2 f=fract(p);vec2 i=floor(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
 }
 float stars(vec2 p,float d,float rate){
 vec2 a=p*d;vec2 c=floor(a);vec2 f=fract(a);
 float v=hash(c);vec2 center=vec2(hash(c+vec2(.4,.3)),hash(c+vec2(1.21,.5)))*.78+.11;
 float r=length(center-f);return step(rate,v)*(exp(-r*r*880.)*.47+exp(-r*r*72.)*.038)*pow(hash(c-1.9),2.);
 }
 void main(){
 vec2 uv=q*vec2(aspect,1.);
 vec3 dir=normalize(mat3(basis)*vec3(uv*.426,-1.));vec2 s=vec2(atan(dir.x,dir.z),asin(dir.y));
 vec2 w=(dir.xy+vec2(dir.z*.32,dir.z*.62))*vec2(2.5,2.8);
 float dust=neb(w*2.)*.64+neb(w*5.)*.25+neb(w*18.)*.085+neb(w*43.)*.025;
 vec3 c=vec3(.0012,.0029,.0067)+vec3(.007,.014,.019)*dust*pow(clamp(.66-q.x*.2+q.y*.18,0.,1.),2.);
 vec3 j=pow(abs(dir),vec3(5.));j/=max(.0001,j.x+j.y+j.z);
 float b=stars(dir.xy,61.,.855)*j.z+stars(dir.xz,61.,.855)*j.y+stars(dir.yz,61.,.855)*j.x;
 b+=stars(dir.xy,141.,.902)*.28+stars(dir.xz,181.,.936)*.177;
 c+=b*vec3(.37,.465,.529);
 if(clean>.5)c=vec3(.68,.724,.76)+.12*(1.-smoothstep(.0,1.5,length(uv)));
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`,
  });
  let g = new T.Mesh(plane, shader);
  g.frustumCulled = false;
  g.renderOrder = -10000;
  g.userData.noAO = true;
  return g;
}
function resize() {
  const w = host.clientWidth,
    h = host.clientHeight;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.68, Math.sqrt((economy ? 350000 : 3400000) / (w * h))));
  renderer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  fx.size(renderer.domElement.width, renderer.domElement.height);
  star.material.uniforms.aspect.value = w / h;
}
function render(high = true) {
  let r = orb.getDistance();
  camera.near = Math.max(0.039, Math.min(r / 164, 21));
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  focusLight.position.copy(camera.position);
  focusLight.target.position.copy(orb.target);
  star.material.uniforms.basis.value.copy(camera.matrixWorld);
  const radius = Math.max(29, Math.min(r * 0.623, 2310));
  let centre = orb.target;
  const u = v(-0.54, 1, 0.689).normalize().multiplyScalar(3500);
  key.target.position.copy(centre);
  key.position.copy(centre).add(u);
  key.shadow.normalBias = radius * 0.000248;
  key.shadow.bias = -Math.min(0.000036, radius * 0.000000037);
  Object.assign(key.shadow.camera, { left: -radius, right: radius, top: radius, bottom: -radius });
  key.shadow.camera.updateProjectionMatrix();
  renderer.shadowMap.needsUpdate = renderer.shadowMap.needsUpdate || high;
  if (high && !economy) fx.frame(Math.min(56, Math.max(0.2, r * 0.0078)));
  else renderer.render(scene, camera);
}
function snap(az, alt, d, t = [0, 0, 0], fine = true) {
  orb.target.set(...t);
  camera.position.setFromSphericalCoords(d, (90 - alt) * D, az * D).add(orb.target);
  orb.update();
  render(fine);
}
function studio(on) {
  star.material.uniforms.clean.value = on ? 1 : 0;
  scene.environmentIntensity = on ? 0.655 : 0.33;
  hemi.intensity = on ? 0.663 : 0.486;
}
resize();
const api = {
  T,
  scene,
  holder,
  refs,
  motions,
  clips,
  asset,
  stats,
  units,
  pivots,
  steps,
  renderer,
  camera,
  orb,
  snap,
  resize,
  render,
  pose,
  explode,
  studio,
};
controlsUI(api);
window.model = api;
document.body.classList.add('ready');
