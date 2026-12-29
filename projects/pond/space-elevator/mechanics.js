import * as T from './three.mjs';
import { root, parts, set } from './car/kit.js';
import { exhaust } from './propulsion.js?v=20261229c';
import { rotors, leads } from './car/pods.js?v=20261229c';
import { pose } from './ark/core.js';
import { pose as counter } from './cw/core.js';
import { smooth, drives } from './flight.mjs?v=20261229c';
import { portal } from './cables.js?v=20261229c';
import { mergeGeometries } from './geometry.js';
const V = (...p) => new T.Vector3(...p);
// Retain an individually inspectable hierarchy, with a batched display copy of static skin.
export function exterior(ship) {
  const grouped = new Map(),
    hidden = [];
  ship.updateMatrixWorld(true);
  ship.traverse((o) => {
    if (!o.isMesh) return;
    const parent = o.parent,
      id = parent.userData.module;
    if (['hold', 'door', 'seat', 'cabin', 'crane'].includes(id)) return;
    if (['thrust', 'brake', 'ice'].includes(id) || /Fold/.test(parent.name)) return;
    if (o.material.transparent) return;
    const k = o.material;
    if (!grouped.has(k)) grouped.set(k, []);
    grouped.get(k).push(o.geometry.clone().applyMatrix4(o.matrixWorld));
    hidden.push(o);
  });
  const batch = new T.Group();
  batch.name = 'Flight exterior • draw batches';
  for (const [key, list] of grouped) {
    const m = new T.Mesh(mergeGeometries(list), key);
    m.name = 'Exterior_' + key.name;
    m.castShadow = m.receiveShadow = true;
    batch.add(m);
  }
  for (let q of hidden) q.visible = false;
  ship.add(batch);
  const cabins = parts.filter((p) => ['hold', 'door', 'seat', 'cabin', 'crane'].includes(p.userData.module));
  return { batch, hidden, cabins };
}
// One revolving row at a time. The other nine rows translate on the longitudinal rails
// to clear the moving frame; the restraint remains latched during the inversion.
function seats() {
  const rows = Array.from({ length: 10 }, (_, i) =>
    parts.filter((p) => p.name.startsWith('A' + String(i + 1).padStart(2, '0') + '_Seat'))
  );
  const axes = rows.flat().map((p) => p.position.toArray());
  const y0 = 0.798;
  const centre = V(0, y0, 0),
    dx = V();
  const pivotMat = new T.MeshStandardMaterial({ color: 0x666972, metalness: 0.57, roughness: 0.41 });
  const mount = new T.MeshStandardMaterial({ color: 0xb88744, metalness: 0.48, roughness: 0.45 });
  const posts = [],
    deck = root.getObjectByName('A00_CrewDeck');
  const legs = new T.Group(),
    shaft = new T.Group();
  function link(base, geometry, material, x, y, z) {
    let o = new T.Mesh(geometry, material);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = true;
    base.add(o);
  }
  // Two independent shafts, leaving a through-aisle at Z = 13.07. Bearing blocks travel
  // longitudinally with the row. The sliding upper half lifts slightly during rotation.
  for (const [l, r] of [
    [9.029, 12.532],
    [13.431, 14.401],
  ]) {
    link(
      shaft,
      new T.CylinderGeometry(0.049, 0.049, r - l, 16).rotateX(Math.PI / 2),
      pivotMat,
      0,
      0,
      (l + r) / 2
    );
    for (const z of [l, r]) {
      const d = (z === l && l < 10) || (z === r && r > 14) ? 0.041 : 0.085;
      link(legs, new T.BoxGeometry(0.425, 0.056, d), pivotMat, 0, 1.324, z);
      link(legs, new T.BoxGeometry(0.117, 0.533, d * 0.935), pivotMat, 0, 1.609, z);
      link(legs, new T.BoxGeometry(0.147, 0.073, d), mount, 0, 1.855, z);
      link(shaft, new T.BoxGeometry(0.08, 0.519, d * 0.692), mount, 0, -0.263, z);
      link(
        shaft,
        new T.CylinderGeometry(0.106, 0.106, d + 0.004, 18).rotateX(Math.PI / 2),
        pivotMat,
        0,
        0,
        z
      );
    }
  }
  for (const [i, row] of rows.entries()) {
    let lo = legs.clone(),
      hi = shaft.clone();
    lo.name = 'A_SeatRail_' + (i + 1);
    hi.name = 'A_Shaft_' + (i + 1);
    lo.userData.module = hi.userData.module = 'gimbal';
    posts.push([lo, hi]);
    deck.add(lo, hi);
    const base = new T.Group();
    base.name = 'Gimbal bearing';
    for (let sign of [-1, 1]) {
      link(base, new T.BoxGeometry(0.051, 0.446, 0.052), mount, sign * 0.369, 0.574, 0);
      link(
        base,
        new T.CylinderGeometry(0.073, 0.073, 0.046, 16).rotateZ(Math.PI / 2),
        pivotMat,
        sign * 0.366,
        y0,
        0
      );
    }
    for (let s of row) s.add(base.clone());
  }
  let last = -1;
  function move(turn) {
    if (turn === last) return;
    last = turn;
    let spacing = [],
      angles = [],
      sum = 0;
    for (let i = 0; i < 10; i++) {
      let a = Math.PI * smooth(i, i + 1, turn * 10);
      let w = 0.49 * Math.abs(Math.cos(a)) + 0.79 * Math.abs(Math.sin(a));
      spacing.push(w);
      angles.push(a);
      sum += 2 * w;
    }
    const gap = (11.936 - sum) / 11;
    let x = -5.402 + gap;
    for (let i = 0; i < 10; i++) {
      x += spacing[i];
      const clearance = Math.max(
        0,
        0.798 * Math.abs(Math.cos(angles[i])) + 0.382 * Math.abs(Math.sin(angles[i])) - 0.798
      );
      posts[i][0].position.x = x;
      posts[i][1].position.set(x, axes[i * 5][1] + y0 + clearance, 0);
      for (let j = 0; j < rows[i].length; j++) {
        let o = rows[i][j];
        o.rotation.set(angles[i], -Math.PI * 0.5, 0, 'YXZ');
        dx.copy(centre).applyQuaternion(o.quaternion);
        o.position.set(x, axes[i * 5 + j][1] + y0 + clearance, axes[i * 5 + j][2]).sub(dx);
      }
      x += spacing[i] + gap;
    }
  }
  return { move, rows, posts };
}
function driveRings() {
  const mats = [0x61d5ff, 0xffb04a].map(
    (color) =>
      new T.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        toneMapped: false,
      })
  );
  const reels = [];
  for (const g of leads) {
    for (let i = 0; i < 3; i++) {
      const ring = new T.Mesh(new T.TorusGeometry(1.609, 0.035, 6, 40, Math.PI * 2 - 0.792), mats[0]);
      ring.rotation.x = Math.PI * 0.5;
      ring.rotation.z = 0.396;
      ring.position.y = 5.224 + i * 1.19;
      g.add(ring);
      reels.push(ring);
    }
  }
  return (f, z) => {
    for (const o of reels) {
      o.material = mats[z.braking ? 1 : 0];
      o.visible = z.pull > 0.001 || z.impulse > 0.001;
    }
    for (let m of mats) m.opacity = 0.91 * z.impulse + z.pull * (f.phase[3] === 'CRUISE' ? 0.31 : 0.85);
  };
}
export function mechanisms() {
  const { batch, hidden, cabins } = exterior(root);
  const crew = seats(),
    exhaustUpdate = exhaust(),
    reels = driveRings();
  // Cabin lights are switched only for interior viewing.
  const lights = [];
  for (const x of [-3.43, 0.36, 4.05]) {
    const l = new T.PointLight(0xd7ecff, 10, 6, 2);
    l.position.set(x, 3.024, 12.46);
    root.add(l);
    lights.push(l);
  }
  const flash = new T.PointLight(0x72d6ff, 0, 92, 2);
  flash.position.set(0, -9.4, 13);
  root.add(flash);
  const arc = new T.PointLight(0xffce81, 0, 37, 2);
  arc.position.set(16.8, -5.13, 14.8);
  root.add(arc);
  const lamps = [flash, arc];
  let crewMode;
  function control(f, anchor, interior = false) {
    const z = drives(f.t, f.down, f);
    if (interior !== crewMode) {
      for (const obj of [...cabins, ...lights]) obj.visible = interior;
      crewMode = interior;
    }
    const p = portal(1, f.h);
    root.position.set(p.x, f.alt - anchor, p.z);
    set('dock', z.dock);
    set('lock', z.lock);
    set('burn', z.burn);
    set('ice', z.ice);
    set('brake', z.ice);
    for (let i = 0; i < rotors.length; i++) rotors[i].rotation.y = z.spin * 199.356 * (i % 2 === 0 ? -1 : 1);
    crew.move(z.tilt);
    exhaustUpdate(f, z);
    reels(f, z);
    const side = 2 * z.flip - 1;
    flash.position.y = side * (f.heat > 0 ? 15.5 : 9.4);
    flash.color.set(f.heat > 0.05 ? 0xff5717 : z.rocket > 0.4 ? 0xff9a5a : 0x72d6ff);
    flash.intensity =
      z.impulse * 9800 +
      z.pull * 284 +
      z.burn * (1860 + 1040 * z.power) +
      f.heat * 5300 +
      z.frost * 780 +
      z.spray * 410;
    arc.position.y = side * 6.6;
    arc.color.set(f.heat > 0.05 ? 0xff6218 : z.rocket > 0.4 ? 0xffb876 : 0x66cfff);
    arc.intensity = z.burn * (910 + 420 * z.power) + f.heat * 1580;
    for (let k of ['capture', 'locks', 'bridge']) pose(k, z[k]);
    pose('transit', 0.5 - 0.5 * Math.cos(f.t * 0.0136));
    counter('wings', 0.72 + 0.14 * Math.cos(0.0018 * f.t));
    counter('upper', 0.18 + 0.14 * Math.sin(0.003 * f.t));
    counter('lower', 0.31 + 0.13 * Math.cos(0.002 * f.t));
    return z;
  }
  return { control, crew, batch, hidden, cabins, lamps };
}
