const economy = document.getElementById('viewerRoot')?.dataset.render === 'compact';
import {
  T,
  TAU,
  PI,
  D,
  v,
  drive,
  assembly,
  cradle,
  layers,
  pose,
  actuators,
  fins,
  rotors,
  leaves,
  cars,
} from './base.js';
import {
  ENGINE_X as E,
  PEAK_X as P,
  EARTH_RADIUS as R,
  dimensions,
  SUMMIT,
  clamp,
  blend,
  interpolate,
} from './scale.mjs';
import { OrbitControls } from '../../games/rooftop-reunion/vendor/OrbitControls.js';
import { foundation } from './foundation.js';
import { trusses, feed } from './truss.js';
import { chamber, nozzleAssembly } from './reactor.js';
import { mountain } from './mountain.js';
import { lighting, flame } from './light.js';
import { finish } from './finish.js';
const X = E;
export const presets = [
  ['both', '并列总览'],
  ['ruler', '等比正视'],
  ['machine', '整机'],
  ['vent', '喷口'],
  ['span', '支撑腿'],
  ['road', '进料桥'],
  ['summit', '珠峰'],
  ['plan', '俯视'],
];
export const defaults = () => ({
  type: 'drive',
  view: 'both',
  power: 0.23,
  flaps: 0.27,
  split: 0,
  spin: 0.14,
  time: 0,
  motion: 12,
  engine: true,
  peak: true,
  grid: true,
  day: false,
  scale: true,
  vehicles: true,
  solo: -1,
  hidden: [],
  picked: -1,
});
const ids = ['machine', 'plan', 'span', 'span', 'road', 'machine', 'vent', 'vent', 'vent'];
export function init(host, bytes, { lite = false } = {}) {
  const r = new T.WebGLRenderer({
    powerPreference: 'high-performance',
    alpha: false,
    antialias: false,
    preserveDrawingBuffer: true,
  });
  r.toneMapping = T.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.015;
  r.shadowMap.enabled = !economy;
  r.shadowMap.type = T.PCFSoftShadowMap;
  r.shadowMap.autoUpdate = false;
  r.domElement.id = 'model';
  r.domElement.setAttribute('aria-label', '行星发动机和珠峰三维模型，可拖动旋转、滚轮缩放');
  r.domElement.tabIndex = 0;
  host.prepend(r.domElement);
  const scene = new T.Scene(),
    model = defaults();
  foundation();
  trusses();
  feed();
  chamber();
  nozzleAssembly();
  const summit = mountain(bytes, lite);
  cradle.rotation.y = -30 * D;
  scene.add(assembly);
  const syncLight = lighting(scene, r, lite),
    plume = flame(scene);
  const fx = economy
    ? (cam) => {
        r.render(scene, cam);
        return r.info.render;
      }
    : finish(r, scene, lite);
  const ortho = new T.OrthographicCamera(-32000, 32000, 16000, -16000, 2, 300000);
  const perspective = new T.PerspectiveCamera(34, 2, 6, 246000);
  let camera = ortho,
    aspect = 1,
    width = 1,
    height = 1,
    moving = null,
    shadow = '',
    style = 0,
    idx = null,
    avoid = false,
    frame = 0,
    trigger = null;
  camera.position.set(0, 18000, 90000);
  const control = new OrbitControls(camera, r.domElement);
  control.enableDamping = false;
  control.minZoom = 0.4;
  control.maxZoom = 90;
  control.zoomSpeed = 1.023;
  control.rotateSpeed = 0.61;
  control.panSpeed = 0.82;
  control.screenSpacePanning = true;
  control.zoomToCursor = true;
  control.minDistance = 190;
  control.maxDistance = 171000;
  control.maxPolarAngle = PI * 0.515;
  control.minPolarAngle = 0.006;
  const span = () =>
    camera.isOrthographicCamera
      ? (camera.top - camera.bottom) / camera.zoom
      : camera.position.distanceTo(control.target) * 2 * Math.tan((camera.fov * D) / 2);
  function preset(id) {
    let q = model,
      d = dimensions(q.type),
      y = d.y,
      k = d.x,
      e = q.split;
    // Width and height are independent fit limits, in metres.
    const a = {
      both:
        aspect < 0.91
          ? [-68, 45, 42400, 55900, [0, 4890 * y + 2720 * e, 0]]
          : [0, 8.1, 64250, 20400, [0, 4970 * y + 2720 * e, 0]],
      ruler: [0, 0, 65900, 16400, [0, 5210, 0]],
      machine: [26, 19, 35900 * k + 4000 * e, 23500 * y + 8500 * e, [E, 4920 * y + 2650 * e, 0]],
      plan: [0, 89.85, 34800 * k + 7400 * e, 34800 * k + 7400 * e, [E, 4000, 0]],
      vent: [26, 43, 13340 * k, 9650 * y, [E, (9350 + 5710 * e) * y, 0]],
      span: [33, 8, 17200 * k, 8590 * y, [E, 3450 * y, (7330 + 1840 * e) * k], 34],
      road: [
        27,
        6.5,
        8950 * k,
        4760 * y,
        [E + (3330 + 423 * e) * k, (1752 + 224 * e) * y, (8430 + 1016 * e) * k],
        37,
      ],
      summit: [-13, 10, 13600, 7810, [P, 7065, 0], 28],
      wall: [18, 6, 7840, 4250, [E + 5544 * k, 1060 * y, 13129 * k], 36],
      cone: [10, 23, 11000 * k, 7100 * y, [E, 8880 * y, 0], 42],
      valley: [-26, 11, 10600, 5400, [P, 7470, 0], 38],
    }[id];
    if (!a) return preset('both');
    const [az, el, w, h, p, fov] = a,
      margin = aspect < 0.85 ? 1.06 : 1;
    return { az, el, meters: Math.max(w / aspect, h) * margin, target: v(...p), fov };
  }
  function inspect(i) {
    const b = new T.Box3().setFromObject(layers[i]),
      p = b.getCenter(v()),
      size = b.getSize(v());
    return {
      az: 24,
      el: 25,
      meters: Math.max((size.x * 1.21) / aspect, size.z * 0.56 + size.y * 1.09),
      target: p,
    };
  }
  function setCamera(frame) {
    const { az, el, meters, target, fov } = frame,
      dist = fov ? meters / (2 * Math.tan(fov * D * 0.5)) : Math.max(90000, meters);
    camera = fov ? perspective : ortho;
    control.object = camera;
    camera.position.setFromSphericalCoords(dist, (90 - el) * D, az * D).add(target);
    control.target.copy(target);
    if (fov) {
      camera.fov = fov;
      camera.aspect = aspect;
    } else {
      camera.zoom = 1;
      camera.left = -meters * aspect * 0.5;
      camera.right = -camera.left;
      camera.top = meters * 0.5;
      camera.bottom = -camera.top;
    }
    camera.updateProjectionMatrix();
    camera.lookAt(target);
    camera.updateMatrixWorld();
    avoid = true;
    control.update();
    avoid = false;
  }
  function capture() {
    const s = new T.Spherical().setFromVector3(camera.position.clone().sub(control.target));
    return {
      az: s.theta / D,
      el: 90 - s.phi / D,
      meters: span(),
      target: control.target.clone(),
      fov: camera.isPerspectiveCamera ? camera.fov : undefined,
    };
  }
  function focus(name, duration = 0, explicit = null) {
    model.view = name;
    const dest = explicit || preset(name);
    idx = explicit;
    if (!duration || camera.isPerspectiveCamera || dest.fov) {
      moving = null;
      setCamera(dest);
    } else {
      const src = capture();
      dest.az = src.az + T.MathUtils.euclideanModulo(dest.az - src.az + 180, 360) - 180;
      moving = { src, dest, when: performance.now(), duration };
    }
    trigger?.();
  }
  function resize(w, h, ratio = 1) {
    aspect = w / h;
    width = w;
    height = h;
    r.setSize(Math.max(1, Math.round(w * ratio)), Math.max(1, Math.round(h * ratio)), false);
    if (model.view === 'free') {
      if (camera.isOrthographicCamera) {
        camera.left = -camera.top * aspect;
        camera.right = -camera.left;
      } else camera.aspect = aspect;
      camera.updateProjectionMatrix();
    } else focus(model.view, 0, idx);
    trigger?.();
  }
  function sync() {
    const q = model,
      d = dimensions(q.type);
    drive.visible = q.engine;
    cradle.visible = q.peak;
    for (let i = 0; i < layers.length; i++)
      layers[i].visible = (q.solo < 0 || i === q.solo) && !q.hidden.includes(i);
    pose(q);
    assembly.updateMatrixWorld(true);
    syncLight(q, d);
    plume(q, d, drive.visible && layers[7].visible && q.view !== 'ruler');
    const key = [
      q.type,
      q.engine,
      q.peak,
      q.hidden.join(),
      q.solo,
      q.split.toFixed(3),
      q.flaps.toFixed(1),
    ].join('|');
    if (shadow !== key) {
      r.shadowMap.needsUpdate = true;
      shadow = key;
    }
    return d;
  }
  function tick(now = performance.now()) {
    if (moving) {
      const { src: a, dest: b, when, duration } = moving,
        k = blend(0, 1, (now - when) / duration);
      setCamera({
        az: interpolate(a.az, b.az, k),
        el: interpolate(a.el, b.el, k),
        meters: a.meters * Math.pow(b.meters / a.meters, k),
        target: a.target.clone().lerp(b.target, k),
      });
      if (k >= 1) moving = null;
    }
    sync();
    camera.updateMatrixWorld(true);
    const stats = fx(camera, span(), model);
    frame++;
    return stats;
  }
  function project(x, y, z = 0) {
    const q = v(x, y, z).project(camera);
    return { x: (q.x + 1) * width * 0.5, y: (1 - q.y) * height * 0.5, visible: q.z < 1 && q.z > -1 };
  }
  function hit(x, y) {
    const cast = new T.Raycaster();
    cast.setFromCamera({ x: (2 * x) / width - 1, y: 1 - (2 * y) / height }, camera);
    const objects = [];
    assembly.traverseVisible((o) => {
      if (o.isMesh) objects.push(o);
    });
    const h = cast.intersectObjects(objects, false)[0];
    if (!h) return -1;
    let obj = h.object;
    while (obj && obj.parent !== drive && obj !== cradle) obj = obj.parent;
    return obj === cradle ? 9 : layers.indexOf(obj);
  }
  function describe() {
    const b = new T.Box3().setFromObject(drive, true),
      m = new T.Box3().setFromObject(cradle, true);
    let meshes = 0,
      tris = 0,
      parts = 0;
    assembly.traverse((o) => {
      if (o.isMesh) {
        meshes++;
        tris += (o.geometry.index?.count || o.geometry.attributes.position.count) / 3;
      }
      parts += o.userData.pieces || 0;
    });
    return {
      engine: b.getSize(v()).toArray(),
      peak: m.getSize(v()).toArray(),
      meshes,
      tris,
      parts,
      cores: layers.length,
      actuators: actuators.length,
      fins: fins.length,
      leaves: leaves.length,
      cars: cars.length,
      rotors: rotors.length,
    };
  }
  function nudge(factor) {
    const p = capture();
    p.meters = clamp(p.meters * factor, 300, 190000);
    setCamera(p);
    model.view = 'free';
    trigger?.();
  }
  control.addEventListener('start', () => {
    moving = null;
    idx = null;
  });
  control.addEventListener('change', () => {
    if (!avoid) {
      model.view = 'free';
      trigger?.();
    }
  });
  return {
    renderer: r,
    scene,
    model,
    assembly,
    drive,
    cradle,
    layers,
    summit,
    control,
    get camera() {
      return camera;
    },
    get frame() {
      return frame;
    },
    get moving() {
      return !!moving;
    },
    cameraPose: capture,
    focus,
    inspect,
    resize,
    sync,
    tick,
    project,
    hit,
    describe,
    nudge,
    setCamera,
    span,
    watch: (cb) => (trigger = cb),
  };
}
