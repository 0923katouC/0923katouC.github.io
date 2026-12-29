import {
  T,
  PI,
  TAU,
  D,
  S,
  v,
  xz,
  group,
  Forge,
  random,
  every,
  around,
  outline,
  lathe,
  halo,
  repeatRadial,
  materials,
  shades,
  use,
  layers,
  code,
  bars,
  cars,
} from './base.js?v=20261230pe1';
export const legSkin = (z) => 5650 - (z - 3500) * 0.391 + Math.sin((z - 3380) / 1535) * 125;
// Each truss spans the radial distance from the support collar to a foundation shoe.
// The thickened haunches and the gap between the twin chords remain visible from below.
export function trusses() {
  const fork = layers[3];
  let b = new Forge('Arch frame');
  b.loft('steel', [
    [128, outline(3109, 2246, 315, 12660)],
    [604, outline(2976, 2153, 246, 12622)],
    [1034, outline(2440, 1727, 154, 12560)],
    [1307, outline(2058, 1190, 159, 12530)],
  ]);
  b.block('carbon', 0, 345, 12710, 3174, 307, 2232, 255);
  b.block('slate', 0, 521, 12710, 3090, 91, 2162, 233);
  b.block('iron', 0, 1414, 12686, 2305, 436, 1398, 143);
  b.box('carbon', 0, 1418, 13408, 1768, 224, 86, 0, 0, 0, 'vents');
  b.cylinder('iron', 0, 1540, 12640, 497, 2540, 24, 497, 'metal', 0, PI * 0.5);
  for (const s of S) {
    b.cylinder('slate', s * 1304, 1540, 12640, 523, 197, 24, 523, 'armour', 0, PI * 0.5);
    b.cylinder('carbon', s * 1422, 1540, 12640, 416, 78, 24, 416, 'metal', 0, PI * 0.5);
    b.cylinder('warm', s * 1467, 1540, 12640, 285, 64, 16, 285, 'bronze', 0, PI * 0.5);
    b.cylinder('iron', s * 1501, 1540, 12640, 202, 68, 16, 202, 'metal', 0, PI * 0.5);
    for (let j = 0; j < 8; j++) {
      let a = (j * PI) / 4;
      b.cylinder(
        'zinc',
        s * 1475,
        1540 + 359 * Math.sin(a),
        12640 + 359 * Math.cos(a),
        32,
        60,
        8,
        32,
        'metal',
        0,
        PI * 0.5
      );
    }
    for (let j = 0; j < 4; j++) {
      let x = s * (317 + 264 * j);
      b.beam('smoke', [x, 638, 13594], [x, 1382, 13211], 162, 129);
      b.pipe('iron', [x, 751, 13602], [x, 1485, 13204], 54, 10);
      b.box('honey', x, 913, 13541, 110, 89, 83, 0, 0.64, 0, 'bronze');
    }
    b.panel('silver', s * 986, 1776, 12909, 385, 415, 1132);
    b.box('iron', s * 944, 2090, 12628, 392, 162, 372);
    b.box('white', s * 992, 1878, 13477, 327, 115, 25, 0, 0, 0, 'windows');
    b.box('orange', s * 992, 1971, 13455, 285, 26, 41);
  }
  // A slanted deck of tapered steps, surrounded by transverse hydraulic jacks and shear webs.
  const n = 14;
  for (let j = 0; j < n; j++) {
    let z = 3510 + j * 646,
      zp = z + 646,
      y = legSkin(z),
      yp = legSkin(zp);
    const span = 691 + 114 * Math.sin(j * 0.41) + j * 9,
      deep = 741 + 215 * Math.cos(j * 0.31);
    b.beam('carbon', [0, y - 341, z], [0, yp - 341, zp], span * 1.93, 734, 'plate');
    b.beam(j % 3 === 2 ? 'mid' : 'slate', [0, y - 26, z], [0, yp - 26, zp], span * 1.87, 85, 'armour');
    b.box('iron', 0, y - 456, z, span * 2.55, deep, 94);
    b.beam('iron', [-span, y - 86, z], [span, y - 80, z], 122, 97);
    if (j > 1 && j < 12) {
      b.beam('silver', [0, y + 45, z + 33], [0, yp + 45, zp - 33], span * 0.77, 123, 'armour');
      b.beam('graphite', [0, y + 122, z + 44], [0, yp + 122, zp - 44], span * 0.49, 67, 'vents');
      for (let f of [-1, 1])
        b.beam('zinc', [f * span * 0.33, y + 151, z + 51], [f * span * 0.33, yp + 151, zp - 51], 48, 57);
    }
    for (let s of S) {
      const x = s * span;
      b.beam('steel', [x, y - 194, z], [x, yp - 194, zp], 241, 366, 'armour');
      b.beam('mid', [x, y - deep, z], [x, yp - deep, zp], 143, 155, 'plate');
      b.beam('zinc', [x, y - 117, z], [x, yp - deep, zp], 116, 85);
      b.beam('iron', [x, y - deep, z], [x, yp - 117, zp], 77, 85);
      b.beam('steel', [x + s * 106, y - 817, z], [x + s * 106, yp - 717, zp], 68, 51);
      b.beam('silver', [x + s * 116, y - 196, z], [x + s * 116, y - deep, z], 98, 105);
      b.cylinder('carbon', x + s * 233, y - 188, z, 115, 146, 12, 115, 'metal', 0, PI / 2);
      b.cylinder('bronze', x + s * 323, y - 188, z, 59, 45, 12, 59, 'metal', 0, PI / 2);
      b.pipe('bronze', [x + s * 208, y - 535, z], [x + s * 208, yp - 535, zp], 30, 8);
      b.pipe('black', [x * 0.686, y + 116, z], [x * 0.686, yp + 116, zp], 88, 10);
      b.pipe('slate', [x * 0.689, y + 146, z], [x * 0.689, yp + 147, zp], 72, 10);
      for (let k of [-0.25, 0.25]) {
        const h = 0.5 + k;
        b.box('iron', x * 0.69, y - (y - yp) * h + 138, z + 646 * h, 215, 224, 61, 0, 0.37, 0, 'metal');
        b.box('white', x * 0.69, y - (y - yp) * h + 244, z + 646 * h, 193, 17, 46, 0, 0.37, 0, 'plate');
      }
      if (j % 2 === 0) {
        b.beam('limestone', [x * 1.12, y + 29, z - 52], [x * 1.12, yp + 29, zp - 73], 356, 146, 'armour');
        b.beam('navy', [x * 1.16, y + 109, z + 64], [x * 1.16, yp + 109, zp - 152], 278, 34, 'vents');
        b.box('white', x * 1.42, y - 65, z + 193, 33, 92, 273, 0, 0.38, 0, 'windows');
      } else {
        b.beam('graphite', [x * 1.04, y - 95, z], [x * 1.04, yp - 95, zp], 325, 246, 'metal');
        b.beam('zinc', [x * 1.26, y + 25, z], [x * 1.26, yp + 25, zp], 54, 83, 'metal');
      }
      if (j % 3 === 1) {
        b.box('brick', x * 1.13, y + 77, z + 76, 261, 57, 69, 0, 0.36);
        b.box('silver', x * 1.315, y + 23, z + 48, 81, 103, 109);
        b.cylinder('zinc', x * 1.315, y + 261, z + 48, 8, 412, 8);
        b.ball('red', x * 1.315, y + 475, z + 48, 18, 'beacon');
      }
      b.box('honey', x + s * 272, y - 402, z + 119, 17, 18, 129, 0, 0.35, 0, 'neon');
      b.pipe('zinc', [x * 1.23, y - 112, z], [x * 1.23, yp - 112, zp], 31, 7);
    }
  }
  for (let s of S) {
    // Paired inclined suspension cylinders engage the high load ring.
    const low = v(s * 922, 2792, 8401),
      hi = v(s * 1310, 5160, 4430);
    // The lower trunnion is held between two webs instead of terminating in air.
    b.beam('steel', [s * 897, 2766, 8416], [s * 668, 3524, 8131], 402, 577, 'armour');
    b.beam('iron', [s * 930, 2832, 8410], [s * 761, 3184, 9244], 167, 223);
    b.block('graphite', s * 912, 2837, 8464, 472, 375, 630, 67);
    b.cylinder('iron', s * 971, 2792, 8401, 264, 584, 20, 264, 'metal', 0, PI / 2);
    b.cylinder('silver', s * 1277, 2792, 8401, 219, 76, 20, 219, 'metal', 0, PI / 2);
    b.cylinder('bronze', s * 1313, 2792, 8401, 118, 86, 18, 118, 'bronze', 0, PI / 2);
    b.pipe('steel', [s * 742, 2922, 8277], [s * 385, 2971, 8416], 141, 12);
    bars(b, 'iron', low.toArray(), hi.toArray(), 182, 7);
    b.pipe('mid', low.toArray(), low.clone().lerp(hi, 0.58).toArray(), 227, 14);
    for (let f of [0.028, 0.16, 0.22, 0.46, 0.55, 0.57])
      b.pipe(
        f === 0.55 ? 'warm' : 'silver',
        low.clone().lerp(hi, f).toArray(),
        low
          .clone()
          .lerp(hi, f + 0.017)
          .toArray(),
        241,
        14
      );
    b.block('steel', s * 1231, 5071, 4502, 834, 907, 1267, 142);
    b.panel('ivory', s * 1400, 5343, 4651, 486, 536, 1178);
    b.cylinder('carbon', s * 1695, 5083, 4624, 381, 250, 20, 381, 'metal', 0, PI / 2);
    b.cylinder('smoke', s * 1822, 5083, 4624, 325, 61, 20, 325, 'metal', 0, PI / 2);
    b.cylinder('warm', s * 1870, 5083, 4624, 166, 54, 16, 166, 'metal', 0, PI / 2);
    b.beam('steel', [s * 1331, 5210, 4150], [s * 785, 5926, 3214], 319, 527, 'armour');
    b.box('graphite', s * 1041, 5380, 4960, 380, 775, 542, 0, 0.28);
    for (let j = 0; j < 6; j++)
      b.box('silver', s * 977, 4762 + j * 128, 4838 + j * 68, 713, 65, 101, 0, 0.17);
  }
  b.block('iron', 0, 5257, 3661, 2675, 1257, 1642, 150);
  b.block('carbon', 0, 6009, 4018, 1502, 396, 1152, 176);
  b.panel('slate', 0, 6075, 4593, 1237, 251, 88);
  b.face('mark_drive', 0, 6081, 4641, 609, 193);
  repeatRadial(fork, b.finish(), 'Arch', 0, 0, 8, 0, 2940);
}
function carrier() {
  const b = new Forge('Ore train');
  b.block('iron', 0, 13, 0, 40, 23, 132, 5);
  b.block('orange', 0, 29, 48, 38, 23, 39, 6);
  b.box('navy', 0, 34, 67, 34, 11, 3);
  b.box('zinc', 0, 45, 44, 44, 8, 46);
  b.box('warm', 0, 48, 49, 29, 3, 12);
  b.box('white', 0, 21, 69, 30, 5, 3, 0, 0, 0, 'cold');
  b.box('brick', 0, 13, -67, 29, 5, 2, 0, 0, 0, 'beacon');
  for (let j of [-40, 0]) {
    b.block('carbon', 0, 36, j, 43, 22, 37, 6);
    for (let i = 0; i < 4; i++) b.box('smoke', -14 + i * 9.7, 45, j, 8, 6, 34);
  }
  for (let x of S)
    for (let z of [-51, -25, 6, 44]) b.cylinder('rubber', x * 20, 9, z, 9, 8, 10, 9, 'metal', 0, PI / 2);
  return b.finish(false);
}
export function feed() {
  const t = layers[4],
    b = new Forge('Ore handling and exchange'),
    car = carrier();
  const y = (z) => 1040 + z * 0.039;
  for (const x of S) {
    b.beam('iron', [x * 163, y(2908) - 98, 2908], [x * 163, y(13920) - 98, 13920], 292, 170, 'armour');
    b.beam('carbon', [x * 163, y(2908) - 8, 2908], [x * 163, y(13920) - 8, 13920], 280, 15, 'black');
    for (let w of [-118, -21, 20, 117]) {
      b.beam('silver', [x * 163 + w, y(2923) + 3, 2923], [x * 163 + w, y(13915) + 3, 13915], 5, 7);
    }
    for (let j = 0; j < 26; j++) {
      const z = 3390 + j * 398,
        h = y(z);
      b.box('mid', x * 170, h / 2 - 48, z, 52, h - 118, 75);
      b.box('steel', x * 170, 576, z, 121, 875, 98);
      b.box('iron', x * 170, h - 324, z, 132, 221, 151);
      b.beam('slate', [x * 170, h - 297, z], [x * 288, h - 67, z], 42, 52);
      b.beam('iron', [x * 170, h - 476, z], [x * 170, h - 105, z - 258], 32, 38);
      b.box('silver', x * 295, h + 8, z, 21, 29, 388, 0, -0.039);
      b.box('mid', x * 258, 440, z, 67, 43, 370);
      b.box('honey', x * 302, h + 37, z, 12, 17, 35, 0, 0, 0, 'neon');
      if (j % 3 === 0) b.box('silver', x * 209, 732, z, 84, 55, 134, 0, 0, 0, 'windows');
    }
    // Branch loops expand from each bridge to the secondary collection depots.
    for (let level of [5740, 10022]) {
      let prev;
      for (let j = 0; j <= 14; j++) {
        let a = -PI * 0.5 + (j * PI) / 14;
        const z = level + 949 * Math.sin(a);
        let next = [x * (259 + 666 * Math.cos(a)), y(z) - 36, z];
        if (j) {
          b.beam('iron', prev, next, 137, 71, 'armour');
          b.beam('silver', [prev[0], prev[1] + 38, prev[2]], [next[0], next[1] + 38, next[2]], 6, 5);
        }
        if (j % 3 === 1) b.cylinder('mid', next[0], next[1] * 0.5, next[2], 41, next[1], 8);
        prev = next;
      }
      b.block('mid', x * 1130, y(level) - 67, level, 496, 183, 1229, 69);
      b.panel('silver', x * 1187, y(level) + 111, level, 343, 155, 880);
      b.box('white', x * 1187, y(level) + 105, level, 349, 49, 876, 0, 0, 0, 'windows');
    }
  }
  for (let j = 0; j < 22; j++) {
    let z = 4067 + j * 441;
    b.box('smoke', 0, 251, z, 1466, 138, 211);
    b.box('graphite', 0, 359, z, 938, 104, 137);
    for (let x of S) {
      b.cylinder('iron', x * 498, 483, z, 87, 257, 12);
      b.cylinder('silver', x * 502, 608, z, 116, 45, 12);
      b.cylinder('bronze', x * 506, 641, z, 73, 28, 12);
      b.beam('steel', [x * 702, 231, z], [x * 190, 790, z], 72, 56);
    }
  }
  b.block('iron', 0, 1214, 3471, 1064, 799, 661, 87);
  b.box('carbon', 0, 1267, 3818, 813, 461, 88, 0, 0, 0, 'vents');
  b.box('warm', 0, 1668, 3538, 1057, 101, 453);
  b.face('yard', 0, 1659, 3768, 607, 98);
  const bridges = repeatRadial(t, b.finish(), 'Ore bridge', 0, 0, 8, PI / 8, 1100);
  for (let [i, g] of bridges.entries())
    for (let j = 0; j < 8; j++) {
      const sign = j % 2 ? 1 : -1;
      const o = car.clone();
      o.name = 'Freighter_' + code(i) + '_' + code(j);
      g.add(o);
      cars.push({ o, x: sign * 168, sign, phase: j / 8 + i * 0.037 });
    }
}
