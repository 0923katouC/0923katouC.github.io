import { compact } from './resources.js?v=20261230pe1';
import * as T from './three.mjs';
import { CW, state, smooth, mix } from './flight.mjs?v=20261229d';
import { assets, ropes, front, geo, v, engine, coast } from './earth/works.js';
import { foundation, mainTowers } from './earth/foundation.js';
import { bays, manifest, details, updateShips } from './earth/bays.js?v=20261229d';
import { finer } from './earth/refine.js?v=20261230pe1';
import { logistics, landscape } from './earth/civil.js?v=20261230pe1';
import { atmosphere } from './earth/air.js?v=20261230pe1';
import { ground, sky } from './earth/environment.js?v=20261230pe1';
import { root } from './car/kit.js';
import { asset as ark } from './ark/core.js';
import { build as makeArk } from './ark/ark.js';
import { asset as counter } from './cw/core.js';
import { build as makeCounter } from './cw/counterweight.js';
import { backdrop } from './sky.js?v=20261230pe1';
import { airEffects } from './air-effects.js?v=20261229d';
import { plumeFlow } from './plume-flow.mjs';
import { thermalShield } from './thermal-shield.js?v=20261229e';
import { cinema } from './finish.js?v=20261230pe1';
import { release } from './release.js?v=20261229d';
import { mechanisms } from './mechanics.js?v=20261229e';
import { buildGuides, anchorBlocks, rise } from './cables.js?v=20261229d';
import { viewPose, applyPose, initialOrbit } from './camera.js?v=20261230pe1';

import { install } from '../../toys/planetary-engine/site.js?v=20261230pe1';
import { east, south } from './earth/origin.mjs?v=20261230pe1';

function lights(scene) {
  const fill = new T.HemisphereLight(0xbcdcff, 0x9eabbd, 0.44);
  const sun = new T.DirectionalLight(0xffe6c0, 3.31),
    bounce = new T.DirectionalLight(0xcfe0ff, 1.47),
    edge = new T.DirectionalLight(0xdde6fa, 0.55);
  const targets = [sun, bounce, edge];
  scene.add(fill);
  for (const l of targets) scene.add(l, l.target);
  sun.castShadow = true;
  const shadowSize = compact ? 1024 : 2048;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  sun.shadow.bias = -0.000035;
  let lastRadius = 0;
  function update(pose, sol, height, cam, f) {
    const orbit = smooth(8500, 73000, height);
    sun.color.set(0xffe1bc).lerp(new T.Color(0xfff1db), orbit);
    sun.intensity = mix(3.37, 3.91, orbit);
    fill.intensity = mix(0.69, 0.37, orbit);
    bounce.intensity = mix(0.34, 1.32, orbit);
    edge.intensity = mix(0.23, 0.71, orbit);
    scene.environmentIntensity = mix(0.82, 0.295, orbit);
    const focus = pose.target.clone(),
      scale = pose.d;
    let radius = Math.min(2490, Math.max(51, scale * 0.59));
    if (pose.id === 'pad' || pose.id === 'ark' || pose.id === 'cw') radius = Math.max(140, radius);
    if (pose.id === 'planet' || pose.id === 'nozzle') {
      radius = pose.id === 'planet' ? 18300 : 9250;
      scene.environmentIntensity = 0.43;
      fill.intensity = 0.68;
    }
    if (pose.id === 'crew') radius = 26;
    if (pose.id === 'hoist') {
      radius = 24;
      edge.intensity = 1.296;
    }
    const lightY = radius * 3.25 + 70;
    for (const o of targets) o.target.position.copy(focus);
    sun.position.copy(focus).addScaledVector(sol, lightY);
    bounce.position.copy(focus).addScaledVector(v(-0.496, -0.725, 0.579).normalize(), lightY);
    edge.position.copy(focus).addScaledVector(cam.position.clone().sub(focus).normalize(), lightY);
    Object.assign(sun.shadow.camera, {
      left: -radius,
      right: radius,
      bottom: -radius,
      top: radius,
      near: 1,
      far: lightY + radius * 2,
    });
    sun.shadow.normalBias = 0.002 + radius * 0.00036;
    sun.shadow.camera.updateProjectionMatrix();
    lastRadius = radius;
  }
  return { sun, fill, bounce, edge, update };
}
function overview() {
  const g = new T.Group();
  const pts = [v(0, 0, 0), v(0, rise, 0), v(0, CW, 0)];
  const rail = new T.Line(
    new T.BufferGeometry().setFromPoints(pts),
    new T.LineBasicMaterial({ color: 0xa9b8bb, toneMapped: false })
  );
  g.add(rail);
  const active = new T.Line(
    new T.BufferGeometry().setFromPoints([v(0, 0, 0), v(0, 1, 0)]),
    new T.LineBasicMaterial({ color: 0xffba58, toneMapped: false, depthTest: false })
  );
  active.renderOrder = 3;
  g.add(active);
  return { g, active };
}
export async function assembly(host, report = () => {}) {
  const renderer = new T.WebGLRenderer({
    antialias: false,
    logarithmicDepthBuffer: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: false,
    alpha: false,
  });
  host.prepend(renderer.domElement);
  renderer.domElement.id = 'world';
  renderer.domElement.setAttribute('aria-label', '加蓬与方舟之间的往返航程');
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.014;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const camera = new T.PerspectiveCamera(40, 1, 0.14, 220000),
    scene = new T.Scene();
  scene.background = null;
  await ground();
  report('装配九组发射台', 0.66);
  await new Promise((resolve) => requestAnimationFrame(resolve));
  foundation();
  mainTowers();
  bays();
  logistics();
  landscape();
  finer();
  report('装配沿岸行星发动机', 0.73);
  await new Promise((resolve) => requestAnimationFrame(resolve));
  const plant = install(engine);
  const shadowParts = [];
  plant.drive.traverse((obj) => {
    if (obj.castShadow) shadowParts.push(obj);
  });
  const clip = new T.Frustum(),
    vp = new T.Matrix4(),
    extent = new T.Box3(),
    centre = v(east, 0, south);
  const coastRoot = new T.Group();
  coastRoot.name = 'Gabon • 9.405E';
  coastRoot.rotation.y = -front;
  coastRoot.add(assets);
  const air = atmosphere(coastRoot, manifest);
  const launch = release(manifest[1].pad, air.wisps);
  manifest[1].g.removeFromParent();
  manifest[1].g.userData.status = 'flight';
  ropes.visible = false;

  report('连接方舟与配重站', 0.77);
  await new Promise((resolve) => requestAnimationFrame(resolve));
  makeArk();
  makeCounter();
  const hoist = anchorBlocks(ark, counter);
  ark.name = 'Ark • Yard';
  counter.name = 'Counterweight';
  scene.add(coastRoot, root, ark, counter);
  const links = buildGuides(scene);
  const mech = mechanisms();
  const line = overview();
  scene.add(line.g);
  const light = lights(scene);
  const skyLayer = await backdrop(renderer, scene);
  const flow = airEffects(root, skyLayer.volume),
    thermal = thermalShield(root, skyLayer.volume);
  const fx = cinema(renderer, scene, camera, root, links.group);
  skyLayer.fog(engine, true);
  skyLayer.fog(assets);
  skyLayer.fog(root);
  skyLayer.fog(ark);
  skyLayer.fog(counter);
  for (const o of details) for (let p of [o.h, o.ext, o.l]) skyLayer.fog(p);
  sky.mapping = T.EquirectangularReflectionMapping;
  scene.environment = sky;
  scene.environmentRotation.y = -1.33 - front;
  report('计算大气和光照', 0.87);
  let quality = 1;
  function size(w, h, q = 1) {
    quality = q;
    renderer.setSize(Math.round(w), Math.round(h), false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  function model(f, anchor, id = 'film') {
    coastRoot.position.y = -anchor;
    ark.position.y = rise + 630 - anchor;
    counter.position.y = CW + 819.2 - anchor;
    const z = mech.control(f, anchor, id === 'crew');
    launch.update(f, z);
    flow(f, z);
    thermal(f, z);
    hoist.update(f);
    return z;
  }
  let current;
  function frame(t = 0, id = 'film', orbit = initialOrbit(), override = null, down = false, frameSeconds) {
    const f = state(t, down),
      q = override || viewPose(f, id, camera.aspect, orbit, host.clientHeight),
      { anchor } = q;
    f.flow = plumeFlow(f, current?.f, frameSeconds);
    const z = model(f, anchor, id);
    applyPose(camera, q);
    const { sun, ht } = skyLayer.draw(camera, f, root.position, anchor, quality);
    const e = camera.position;
    const lineView = id === 'line';
    line.g.visible = lineView;
    line.g.position.y = -anchor;
    line.active.scale.y = f.alt;
    coastRoot.visible = !lineView && ht < 161001;
    const dim = renderer.getDrawingBufferSize(new T.Vector2());
    if (coastRoot.visible) {
      let eye = e.clone();
      eye.y += anchor;
      eye.applyAxisAngle(v(0, 1, 0), front);
      updateShips(eye);
      geo.visible = ht < 54000;
      air.plumes.visible = ht < 11000;
      for (const g of assets.children) {
        if (g === geo || g === ropes) continue;
        g.visible = g === engine || g === coast || ht < 69000;
      }
    }
    // Cull the off-screen coastal plant before updating its moving sectors.
    centre.y = -anchor;
    extent.min.copy(centre).add(v(-15000, 0, -15000));
    extent.max.copy(centre).add(v(15000, 35000, 15000));
    clip.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const opacity = 1 - smooth(76000, 140000, e.distanceTo(centre));
    engine.visible = coastRoot.visible && opacity > 0 && clip.intersectsBox(extent);
    if (engine.visible) {
      const close = id === 'planet' || id === 'nozzle';
      for (const obj of shadowParts) obj.castShadow = obj.receiveShadow = close;
      plant.tick(f.flow.seconds, opacity);
    }
    root.visible = !lineView && Math.abs(ht - f.alt) < 120000;
    ark.visible = !lineView && Math.abs(ht - rise) < 235000;
    counter.visible = !lineView && Math.abs(ht - CW) < 220000;
    links.group.visible = !lineView;
    if (!lineView)
      links.update(f, anchor, e, camera, sun, z, dim.y * 0.5 * camera.projectionMatrix.elements[5]);
    light.update(q, sun, ht, camera, f);
    const metrics = fx.draw(q, ht, f, sun, engine.visible);
    current = { f, z, q, sun: sun.toArray(), ht, ...metrics };
    return current;
  }
  return { frame, size, camera, renderer };
}
