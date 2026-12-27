import {
  T,
  PI,
  D,
  S,
  v,
  xz,
  decal,
  group,
  orbit,
  Forge,
  datum,
  bayR,
  sector,
  launch,
  rigs,
  cabs,
  ropes,
} from './works.js';
import { root, parts, bake, textMark, mats } from '../elevator-cabin/kit.js';
import { hull, markings } from '../elevator-cabin/hull.js';
import { pods } from '../elevator-cabin/pods.js';
import { ice } from '../elevator-cabin/ice.js';
import { interior } from '../elevator-cabin/interior.js';
import { mergeGeometries } from '../../pond/space-elevator/geometry.js';
export const manifest = [],
  details = [];
const each = 23 * D,
  ht = 411;
export const deckHeight = datum + 15.1;
function shuttle() {
  // The SEV-03 project is the single geometric master. Preserve its local hard points.
  markings();
  hull();
  pods();
  ice();
  interior();
  bake();
  root.updateMatrixWorld(true);
  const high = group(null, 'SEV Static'),
    mid = group(null, 'SEV Exterior'),
    far = group(null, 'SEV Silhouette');
  const byMat = new Map();
  let label;
  root.traverse((o) => {
    if (!o.isMesh) return;
    let k = o.material.name;
    const g = o.geometry.clone().applyMatrix4(o.matrixWorld);
    if (k === 'SEV') {
      label = g;
      return;
    }
    const id = ['hold', 'door', 'seat', 'cabin', 'crane'].includes(o.parent.userData.module)
      ? 'payload'
      : 'skin';
    if (!byMat.has(id + k)) byMat.set(id + k, { k, id, m: o.material, list: [] });
    byMat.get(id + k).list.push(g);
  });
  for (const { k, id, m, list } of byMat.values()) {
    let mesh = new T.Mesh(mergeGeometries(list), m);
    mesh.name = 'SEV_' + id + '_' + k;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    high.add(mesh);
    if (id === 'skin') mid.add(mesh.clone());
  }
  const f = new Forge('Approach');
  f.block('ivory', 0, 0, 0, 30, 8.4, 31, 3.44, 'metal');
  f.block('carbon', 0, -4.49, 0, 26.59, 3.78, 28, 3.1, 'metal');
  f.block('iron', 0, -8.8, 0, 21.9, 4.7, 17.7, 2.89, 'metal');
  f.block('snow', 0, 4.12, 0, 25.7, 4.05, 26, 1.9, 'metal');
  f.box('iron', 0, 6.25, 0, 15.12, 0.37, 24.6);
  for (let sx of S)
    for (let sz of S) {
      f.cylinder('carbon', sx * 15.94, 5.6, sz * 11.58, 1.7, 5.6, 8);
      f.beam('ivory', [sx * 10, 0, sz * 9], [sx * 22, 0, sz * 14], 4.1, 3.88);
      f.box('ivory', sx * 21.4, 0, sz * 14.65, 5.15, 8.018, 4.48, -sz * sx * 0.5);
      f.cylinder('iron', sx * 21.4, 4.13, sz * 14.65, 1.962, 0.681, 8);
      f.box('brass', sx * 17.87, -6.63, sz * 12.97, 0.59, 6.32, 3.9, -sz * sx * 0.5);
    }
  for (let m of f.finish().children.slice()) far.add(m);
  return function (id) {
    const g = group(null, 'SEV-' + id),
      h = high.clone(),
      ext = mid.clone(),
      l = far.clone();
    const mat = textMark('Fleet-' + id, [
      ['SEV-' + id, 181, 210, 0.98],
      ['G A B O N  •  U E G', 268, 78, 0.95],
    ]);
    const ink = new T.Mesh(label, mat);
    ink.name = 'FleetNumber_' + id;
    g.add(h, ink);
    cabs.add(g);
    details.push({ g, h, ink, ext, l, level: 0 });
    return g;
  };
}
export function updateShips(eye, full = false) {
  for (const o of details) {
    const d = o.g.position.distanceTo(eye),
      l = full || d < 56 ? 0 : d < 970 ? 1 : 2;
    if (l !== o.level) {
      o.g.remove([o.h, o.ext, o.l][o.level]);
      o.g.add([o.h, o.ext, o.l][l]);
      o.level = l;
    }
    o.ink.visible = l !== 2;
  }
}
function launchTower() {
  const b = new Forge('Booster tower');
  b.block('deep', 0, 210, 0, 49, 389, 54, 6);
  b.block('iron', 0, 22, 0, 79, 58, 80, 8);
  b.block('zinc', 0, 4, 0, 87, 8, 87, 7);
  b.block('steel', 0, 62, 0, 67, 11, 70, 5);
  b.block('steel', 0, 397, 0, 61, 15, 69, 6);
  b.block('zinc', 0, 406, 0, 67, 5, 68, 7);
  for (let x of [-1, 1]) {
    b.panel('ivory', x * 15, 227, 32.4, 27.91, 329, 9);
    b.panel('snow', x * 15, 222, 37.1, 25.48, 311, 1.13);
    b.box('iron', x * 29, 225, 37, 2.65, 319, 3.9);
    for (let y of [64, 119, 173, 229, 286, 339, 388]) b.box('zinc', x * 15, y, 37.9, 27, 1, 2.01);
    b.panel('shell', x * 15, 394, 20, 28, 20, 38);
    for (let j = 0; j < 8; j++) b.box('iron', x * (24 - j * 2.77), 409, 3, 1.46, 5.77, 35.36);
    b.panel('slate', x * 24.96, 224, 0, 4.72, 313, 38.44);
    b.box('carbon', x * 28, 219, 0, 9, 349, 24);
    for (let z of S) {
      b.box('steel', x * 31, 224, z * 26, 5, 343, 7);
      b.box('iron', x * 33, 208, z * 15, 7, 362, 8);
      b.pipe('slate', [x * 35, 5, z * 8], [x * 35, 287, z * 8], 1.56, 8);
      b.pipe('zinc', [x * 39, 2, z * 22], [x * 32, 225, z * 28], 1.77, 8);
      b.beam('steel', [x * 21, 31, z * 32], [x * 36, -47, z * 73], 8, 6);
      for (let y of [12, 72, 144, 211, 283, 371, 403]) {
        b.box('slate', x * 31, y, z * 20, 15, 2.6, 28);
        b.box('red', x * 38.2, y + 2, z * 25, 1.4, 1.7, 1.71, 0, 0, 0, 'beacon');
      }
    }
    b.box('steel', x * 34, 158, 0, 7, 306, 10);
    b.box('shell', x * 38, 173, 0, 3.8, 230, 9);
    for (let j = 0; j < 14; j++) {
      let y = 64 + j * 23;
      b.box('mid', x * 32, y, 0, 5, 2.33, 66);
      b.beam('steel', [x * 32, y, -24], [x * 32, y + 22, 24], 3.2);
      b.beam('mid', [x * 34, y, -23], [x * 34, y + 21, 0], 2);
    }
    for (let j = 0; j < 5; j++) {
      let y = 10 + j * 10;
      b.box('mid', x * 14, y, 41, 22, 6.8, 2.3);
      b.box('black', x * 14, y, 42.1, 20, 4.1, 1.91);
      b.box('slate', x * 14, y, 43.4, 17, 1.15, 1.1);
    }
    b.box('steel', x * 29, 31, 48, 9, 61, 18);
    b.beam('carbon', [x * 21, 48, -33], [x * 21, -63, -91], 9, 16);
    b.beam('mid', [x * 21, -63, -91], [x * 21, -91, -41], 10, 10);
  }
  for (let j = 0; j < 15; j++) {
    let y = 17 + j * 25;
    b.box('steel', 0, y, -31, 56, 3, 7);
    for (let t of S) b.beam('mid', [t * 26, y, -33], [0, y + 25, -32], 2.6);
  }
  b.panel('slate', 0, 132, -34, 14, 181, 6);
  b.box('carbon', 0, 217, 33, 3.1, 319, 9);
  b.box('black', 0, 26, 45, 37, 41, 10.83);
  b.face('stripes', 0, 44.5, 51.3, 32, 2.26);
  b.face('ueg', 0, 91, 38.6, 38.2, 21);
  return b.finish();
}
function cradle() {
  const b = new Forge('Catapult and servicing');
  b.block('carbon', 0, -15, -6, 44, 27, 42, 5);
  b.block('steel', 0, -1.65, 0, 39.1, 3.85, 33.6, 4.31);
  b.block('zinc', 0, 1.171, 0, 37.2, 1.81, 31.54, 4.43);
  b.block('iron', 0, 2.233, 0, 32.7, 0.58, 28.71, 3.672);
  for (let x of S) {
    b.box('deep', x * 10.38, 2.556, 0, 5.782, 0.336, 22.618);
    for (let j = 0; j < 15; j++) b.box('mid', x * 10.38, 2.787, -10 + j * 1.42, 5.442, 0.125, 0.161);
    b.box('brass', x * 16.219, 2.42, 0, 0.226, 0.146, 23);
    for (let z of S) {
      b.block('carbon', x * 15.94, -8, z * 11.58, 6, 15, 6, 1);
      b.cylinder('slate', x * 15.94, 2.5, z * 11.58, 1.711, 0.13, 12);
      b.box('iron', x * 13.3, -35, z * 11, 7, 76, 10);
      b.beam('slate', [x * 15, -35, z * 11], [x * 15, -2, z * 31], 3.4);
    }
    // Paired hydraulic links tether each end of the lifting table to an adjacent tower.
    for (let j of [-1, 1]) {
      let pts = [
        [x * 18.49, 1.822, 5.5 * j],
        [x * 65.57, 40.657, 5.8 * j],
      ];
      let a = v(...pts[0]),
        d = v(...pts[1]);
      b.pipe('zinc', pts[0], pts[1], 1.17, 10);
      b.pipe('ivory', a.clone().lerp(d, 0.279).toArray(), a.clone().lerp(d, 0.887).toArray(), 2.236, 12);
      for (let r of [0.252, 0.328, 0.592, 0.611, 0.847])
        b.pipe(
          'iron',
          a.clone().lerp(d, r).toArray(),
          a
            .clone()
            .lerp(d, r + 0.026)
            .toArray(),
          2.491,
          12
        );
      b.pipe('iron', [x * 18, -1, 5 * j], [x * 66, 15, 5 * j], 1.49, 10);
      b.pipe('steel', [x * 33, 4, 5 * j], [x * 60, 13.08, 5 * j], 1.82, 10);
      b.track(
        'carbon',
        [
          [x * 20, -2, 6 * j],
          [x * 39, -1, 7 * j],
          [x * 56, 5, 7 * j],
          [x * 67, 12, 7 * j],
        ],
        0.44
      );
    }
    b.block('iron', x * 65.49, 34, 4, 11.54, 42, 31.24, 2);
    for (let h of [17, 42]) {
      b.pipe('zinc', [x * 65, h, -14], [x * 65, h, 16], 3.523, 12);
      b.cylinder('paint', x * 65, h, 16.153, 1.642, 0.46, 8, 1.642, 'metal', PI / 2);
    }
    b.block('steel', x * 21.3, 1, 45, 14.1, 3, 46, 2.13);
    b.box('iron', x * 22.1, 8.6, 25.1, 4.3, 17, 5.55);
    b.box('slate', x * 22.1, 13.2, 25.1, 4.92, 2.2, 6.16);
    b.beam('mid', [x * 22, 13, 23], [x * 20.3, 17, 16.7], 2.141);
    b.pipe('brass', [x * 22, 9, 23.3], [x * 20.26, 15.8, 17.5], 0.355);
    b.box('paint', x * 22.1, 18.2, 25.1, 1.13, 1.64, 1.13, 0, 0, 0, 'glow');
    for (let z of [52, 74, 103, 156]) {
      b.box('zinc', x * 25.6, 3.823, z, 2.12, 8.032, 2.34);
      b.box('paint', x * 25.6, 8.31, z, 1.13, 1, 1.17, 0, 0, 0, 'glow');
    }
  }
  // Closed approach gallery meets the sill of the passenger deck. A transfer ramp runs below it.
  b.box('steel', 0, 6.3, 33.144, 14, 12.23, 35);
  b.box('carbon', 0, 12.98, 33.144, 13.739, 1.231, 34.055);
  for (let x of S) {
    b.box('mid', x * 6.15, 6.31, 33.1, 0.736, 10.554, 33.34);
    for (let j = 0; j < 8; j++)
      b.beam('slate', [x * 6.78, 2.11, 16.932 + j * 4.1], [x * 6.78, 10.54, 21.07 + j * 4.1], 0.51);
  }
  b.box('carbon', 0, 7, 55, 19, 14, 17);
  b.face('danger', 0, 12, 63.57, 13.28, 2.15);
  return b.finish();
}
function lines() {
  const b = new Forge('Four guide bundles');
  for (let sx of S)
    for (let sz of S) {
      let x = sx * 15.94,
        z = sz * 11.58;
      const phi = -Math.atan2(sz * 0.486, sx * 0.874);
      b.local(x, 0, z, phi, (g) => {
        for (let i = 0; i < 6; i++) {
          const a = (i * PI) / 3,
            r = i % 3 === 0 ? 0.063 : 0.132;
          g.cylinder(
            i % 3 === 0 ? 'jasper' : 'deep',
            Math.cos(a) * 0.342,
            5695,
            Math.sin(a) * 0.342,
            r,
            11580,
            7
          );
        }
        for (let y of [
          280, 525, 790, 1062, 1424, 1782, 2135, 2577, 3080, 3670, 4340, 5600, 6900, 8080, 9650,
        ]) {
          g.cylinder('iron', 0, y, 0, 0.821, 1.245, 8);
          g.cylinder('slate', 0, y + 0.72, 0, 0.71, 0.32, 8);
        }
      });
    }
  const g = b.finish(false);
  g.userData.guideCount = 24;
  return g;
}
function bayLines() {
  const f = new Forge('Pad lane markings');
  for (let s of S) {
    for (let x of [7.48, 11.2, 13.54, 24.48, 32.39]) {
      f.box(x === 24.48 ? 'paint' : 'mark', x * s, 0.17, 100, 0.157, 0.047, 147);
    }
    for (let x of [15.8, 18.38])
      for (let j = 0; j < 25; j++) f.box('mark', x * s, 0.2, 24 + j * 6, 0.173, 0.043, 2.88);
    f.box('deep', s * 47, 0.136, 115, 19, 0.25, 124);
    f.box('zinc', s * 47, 0.334, 115, 16, 0.18, 122);
    for (let j = 0; j < 37; j++) f.box('steel', s * 47, 0.474, 56 + j * 3.27, 15.369, 0.114, 2.941);
    for (let j = 0; j < 18; j++) {
      f.box('mark', s * 31.55, 0.276, j * 6.4 + 55, 7.47, 0.097, 0.136);
      if (j % 3 === 0) f.box('paint', s * 26.873, 0.313, j * 6.4 + 55, 1.13, 0.103, 6.19, 0, 0, s * D * 3);
    }
    f.box('iron', s * 44, 2.1, 42, 32, 4.21, 33);
    for (let j = 0; j < 7; j++) f.box('mid', s * 44, 4.33, 30 + j * 4, 29.621, 0.36, 2.68);
  }
  for (let x of [-9, 9]) {
    f.box('iron', x, 2.531, 123, 1.8, 5.02, 106.7);
    f.box('zinc', x, 5.164, 123, 1.327, 0.433, 106.702);
  }
  return f.finish();
}
export function bays() {
  const make = shuttle(),
    post = launchTower(),
    bed = cradle(),
    cables = lines(),
    paint = bayLines();
  for (let j = 0; j < 3; j++) {
    const axis = sector(j);
    for (let i = 0; i < 4; i++) {
      const az = axis + (i - 1.5) * each;
      const t = orbit(launch, post, 'Launcher ' + (j * 4 + i + 1), az, 510, datum);
      t.userData.cluster = j + 1;
    }
    for (let i = 0; i < 3; i++) {
      const a = axis + (i - 1) * each,
        id = String(3 * j + i + 1).padStart(2, '0');
      let g = make(id);
      g.position.set(...xz(a, bayR, deckHeight));
      g.rotation.y = a;
      g.userData = { vehicle: id, cluster: j + 1, status: 'standby' };
      let h = orbit(rigs, bed, 'Pad ' + id, a, bayR, datum);
      orbit(ropes, cables, 'Lines ' + id, a, bayR, datum);
      orbit(rigs, paint, 'Lanes ' + id, a, bayR, datum + 0.14);
      const name = 'Pad-' + id;
      decal(
        name,
        [
          ['0' + Number(id), 0.46, 1.084, 0.76],
          ['G A B O N    /    U E G', 0.916, 0.117, 0.81],
        ],
        512,
        474
      );
      const b = new Forge('Stand ' + id);
      b.face(name, 0, 26, -1, 8.12, 7.46);
      b.paint(name, 0, 0.385, 97, 18, 15);
      b.paint('stripes', 0, 0.43, 78, 15, 2.46);
      b.block('steel', 0, 24, -2.3, 10, 11, 2, 1);
      b.box('zinc', 0, 11, -2.51, 1.24, 21, 1.33);
      b.box('paint', 0, 29.6, -2.4, 8.2, 0.74, 1, 0, 0, 0, 'glow');
      const sign = b.finish();
      sign.position.set(35, 0, 73);
      h.add(sign);
      manifest.push({ id, a, g, pad: h });
    }
  }
  updateShips(v(0, 1357, 3622));
}
