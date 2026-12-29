const economy = document.getElementById('viewerRoot')?.dataset.render === 'compact';
import { T, D, v, assets, ropes, engine } from './works.js';
import { foundation, mainTowers } from './foundation.js';
import { bays, updateShips, details, manifest, deckHeight } from './bays.js';
import { finer } from './refine.js';
import { atmosphere } from './air.js';
import { grade } from './grading.js';
import { ground, world, sun } from './environment.js';
import { logistics, landscape } from './civil.js';
import { start } from './controls.js?v=20261230pe1';

const stage = document.querySelector('.model-stage');
async function boot() {
  const renderer = new T.WebGLRenderer({
    antialias: !economy,
    logarithmicDepthBuffer: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true,
  });
  stage.prepend(renderer.domElement);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = !economy;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const camera = new T.PerspectiveCamera(39, 1, 0.45, 337000),
    scene = new T.Scene();
  const init = ground();
  foundation();
  mainTowers();
  bays();
  logistics();
  landscape();
  finer();
  await init;
  scene.add(assets);
  const { sunlamp, wave, proxy } = world(scene, renderer);
  const air = atmosphere(scene, manifest);
  const fx = grade(renderer, scene, camera);
  let region = null;
  function light(centre = null, rad = 2220) {
    const key = centre ? centre.toArray().join(',') + '_' + rad : 'all';
    if (key === region) return;
    region = key;
    const p = centre ?? v(0, 650, 0);
    sunlamp.target.position.copy(p);
    sunlamp.position.copy(p).addScaledVector(sun, Math.max(6000, rad * 1.66));
    Object.assign(sunlamp.shadow.camera, {
      left: -rad,
      right: rad,
      top: rad,
      bottom: -rad,
      near: 500,
      far: Math.max(12000, rad * 3.9),
    });
    sunlamp.shadow.normalBias = rad * 0.00022;
    sunlamp.shadow.bias = -0.000012;
    sunlamp.shadow.camera.updateProjectionMatrix();
    renderer.shadowMap.needsUpdate = true;
  }
  function draw(fine = true) {
    updateShips(camera.position);
    const altitude = camera.position.y;
    scene.fog.density = engine.visible
      ? 0.000057 / (1 + Math.max(0, altitude - 2600) / 9250)
      : Math.min(0.000012, 0.39 / camera.position.length());
    air.axis.visible = ropes.visible && altitude < 12500;
    air.mist.visible = engine.visible && altitude < 14000;
    air.plumes.visible = ropes.visible && altitude < 4900;
    // The comparative view spans tens of kilometres. The near-field AO pass
    // would introduce false edges around the horizon and the luminous exhaust.
    if (fine && !economy && engine.visible)
      fx.frame(Math.min(92, Math.max(3.1, (camera.position.length() - 445) * 0.019)));
    else renderer.render(scene, camera);
  }
  function resize() {
    let w = stage.clientWidth,
      h = stage.clientHeight;
    renderer.setPixelRatio(
      Math.min(devicePixelRatio, 1.65, Math.sqrt((economy ? 350000 : 3050000) / (w * h)))
    );
    renderer.setSize(w, h);
    fx.size(renderer.domElement.width, renderer.domElement.height);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  function set(az, alt, r, p = [0, 953, 0], f = 39) {
    camera.fov = f;
    camera.near = Math.max(0.41, Math.min(r / 240, 24));
    camera.position.setFromSphericalCoords(r, (90 - alt) * D, az * D).add(v(...p));
    camera.lookAt(...p);
    camera.updateProjectionMatrix();
    draw();
  }
  let unique = new Set(),
    stats = { mesh: 0, uniqueTriangles: 0, fullTriangles: 0, subsystems: assets.children.length };
  updateShips(camera.position, true);
  assets.traverse((o) => {
    if (o.isMesh) {
      stats.mesh++;
      let g = o.geometry,
        t = (g.index?.count || g.attributes.position.count) / 3;
      stats.fullTriangles += t;
      if (!unique.has(g)) {
        stats.uniqueTriangles += t;
        unique.add(g);
      }
    }
  });
  const api = {
    T,
    air,
    renderer,
    camera,
    scene,
    stage,
    assets,
    light,
    draw,
    set,
    resize,
    manifest,
    details,
    wave,
    stats,
    deckHeight,
  };
  resize();
  light();
  start(api);
  window.port = api;
  document.body.classList.add('ready');
}
boot().catch((e) => {
  console.error(e.stack);
  document.getElementById('load').textContent = '场景加载失败。请通过支持 WebGL 2 的浏览器打开。';
});
