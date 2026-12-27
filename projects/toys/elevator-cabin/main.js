const economy = document.getElementById('viewerRoot')?.dataset.render === 'compact';
import {
  T,
  pi,
  rad,
  root,
  mats,
  move,
  moves,
  set,
  sampleClips,
  bake,
  explode,
  parts,
  V,
  tween,
} from './kit.js';
import { markings, hull } from './hull.js';
import { ice } from './ice.js';
import { pods, leads } from './pods.js';
import { interior } from './interior.js';

import { exhaust } from './exhaust.js';
import { makeAO } from './ao.js';
import { OrbitControls } from '../../games/rooftop-reunion/vendor/OrbitControls.js';
import { RoomEnvironment } from '../model-kit/render.js';

const $ = (id) => document.getElementById(id),
  stage = $('stage');
const renderer = new T.WebGLRenderer({
  antialias: !economy,
  alpha: true,
  preserveDrawingBuffer: true,
  powerPreference: 'high-performance',
});
renderer.shadowMap.enabled = !economy;
renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.89;
stage.prepend(renderer.domElement);
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(20, 1, 0.15, 640);
const controls = new OrbitControls(camera, renderer.domElement);
controls.minDistance = 2.1;
controls.maxDistance = 535;
controls.zoomToCursor = true;
controls.screenSpacePanning = true;
const pm = new T.PMREMGenerator(renderer),
  env = new RoomEnvironment(),
  map = pm.fromScene(env, 0.025);
scene.environment = map.texture;
scene.environmentIntensity = 0.365;
env.dispose();
pm.dispose();
scene.add(new T.HemisphereLight(0xe5efff, 0xd3c5b9, 0.58));
function sun(x, y, z, strength, tint, sh = false) {
  const L = new T.DirectionalLight(tint, strength);
  L.position.set(x, y, z);
  scene.add(L);
  if (sh) {
    L.castShadow = true;
    L.shadow.mapSize.set(2048, 2048);
    Object.assign(L.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 172 });
    L.shadow.camera.updateProjectionMatrix();
    L.shadow.bias = -0.000105;
    L.shadow.normalBias = 0.026;
    L.shadow.radius = 2;
  }
  return L;
}
const keyLight = sun(-34, 64, 10, 2.36, 0xfff3de, true);
sun(24, 17, -38, 1.98, 0xe1efff);
sun(6, -51, 23, 0.92, 0xdce9fc);
markings();
hull();
pods();
ice();
interior();
bake();
scene.add(root);
const clips = sampleClips();
for (const k of ['armor', 'rim', 'iron', 'graphite', 'coal']) if (mats[k]) mats[k].envMapIntensity = 0.36;
const stats = {
  parts: parts.length,
  primitives: root.userData.primitives,
  triangles: 0,
  materials: 0,
  meshes: 0,
  animations: clips.map((c) => [c.name, c.tracks.length]),
};
const materials = new Set();
root.traverse((o) => {
  if (o.isMesh) {
    stats.triangles += o.geometry.index.count / 3;
    materials.add(o.material.name);
    stats.meshes++;
  }
});
stats.materials = materials.size;
function snap(az = -36, alt = 23, dist = 130, target = [0, -1.42, 0]) {
  let t = V(target);
  camera.position.setFromSphericalCoords(dist, (90 - alt) * rad, az * rad).add(t);
  controls.target.copy(t);
  controls.update();
}
const fx = makeAO(renderer, scene, camera);
function resize() {
  let w = stage.clientWidth,
    h = stage.clientHeight;
  renderer.setPixelRatio(
    Math.min(1.65, devicePixelRatio, Math.sqrt((economy ? 350000 : 2800000) / Math.max(1, w * h)))
  );
  renderer.setSize(w, h);
  fx.setPixelRatio(renderer.getPixelRatio());
  fx.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
const lightJets = exhaust(scene);
function render() {
  lightJets();
  if (economy) renderer.render(scene, camera);
  else fx.render();
}
window.sev = {
  three: T,
  makeAO,
  lightJets,
  stats,
  root,
  parts,
  mats,
  scene,
  renderer,
  camera,
  controls,
  render,
  snap,
  resize,
  set,
  explode,
  clips,
};
import { controlsUI } from './viewer.js';
resize();
controlsUI(window.sev);
