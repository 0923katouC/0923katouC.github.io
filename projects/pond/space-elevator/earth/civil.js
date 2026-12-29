import {
  PI,
  D,
  S,
  random,
  choose,
  orbit,
  Forge,
  datum,
  bayR,
  sector,
  pier,
  operations,
  waterfront,
  truss,
} from './works.js';
export { landscape } from './shore.js?v=20261230pe1';
export function crane() {
  const b = new Forge('Level luffing crane');
  b.block('iron', 0, 11, 0, 19, 22, 23, 3);
  b.cylinder('brass', 0, 24, 0, 13, 5);
  b.cylinder('carbon', 0, 28, 0, 12, 3);
  b.block('steel', 0, 33, -5, 22, 12, 36, 3);
  b.box('mid', 0, 37, -18, 26, 16, 14);
  for (let i = 0; i < 5; i++) b.box('zinc', 0, 31 + i * 3, -26, 22, 0.84, 1.4);
  b.box('brass', -9, 40, 8, 10, 11, 14);
  b.box('ocean', -9, 41.5, 14.6, 9.2, 6.7, 3, 0, 0, 0, 'glass');
  b.box('ivory', -9, 46, 9, 11, 1.26, 15);
  truss(b, [0, 38, 5], [0, 118, 83], 6.28, 1.57, 9, 'brass');
  for (let a of S) {
    b.beam('paint', [a * 3.9, 39, 8], [a * 3.4, 117, 83], 2.1);
    b.beam('steel', [a * 7, 39, -17], [a * 4, 70, -9], 4);
    b.pipe('carbon', [a * 4, 70, -9], [a * 3.8, 118, 83], 0.53, 5);
    b.pipe('iron', [a * 3.76, 118, 83], [a * 3.76, 54, 83], 0.35, 4);
    b.pipe('iron', [a * 4, 70, -9], [a * 2, 75, 40], 0.53, 4);
  }
  b.box('brass', 0, 53, 83, 10.1, 5, 3);
  b.box('iron', 0, 49, 83, 4.01, 4.12, 3.12);
  b.box('red', 0, 120, 83, 2.2, 2, 2, 0, 0, 0, 'beacon');
  return b.finish();
}
const containers = ['ivory', 'shell', 'ivory', 'slate', 'sky', 'jasper', 'green', 'mid', 'jasper'];
export function stack(b, x, y, z, n, m, levels, detailed = false) {
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      let ht = 1 + Math.floor(random() * levels);
      for (let k = 0; k < ht; k++) {
        let X = x + i * 3.42,
          Y = y + 1.485 + k * 3,
          Z = z + j * 13.1;
        b.box(choose(containers), X, Y, Z, 3.174, 2.96, 12.64);
        if (detailed) {
          b.box('zinc', X, Y, Z + 6.341, 2.893, 2.569, 0.07);
          b.box('slate', X, Y, Z + 6.41, 0.118, 2.702, 0.081);
          for (let s of S) b.box('iron', X + s * 1.325, Y, Z + 6.382, 0.093, 2.72, 0.11);
          b.box('mid', X, Y + 1.487, Z, 2.8, 0.059, 0.12);
        }
      }
    }
}
function truck(b, X, Z, y = 0, ang = 0, heavy = false) {
  b.local(X, y, Z, ang, (g) => {
    let len = heavy ? 15 : 7;
    g.box('carbon', 0, 1, 0, 3.18, 1, len);
    g.block('ivory', 0, 2.37, len * 0.5 - 1.46, 3.124, 2.3, 3.98, 0.31, 'metal');
    g.box('ocean', 0, 2.62, len * 0.5 + 0.52, 2.96, 1.08, 0.147, 0, 0, 0, 'glass');
    g.box('zinc', 0, 1.274, len * 0.5 + 0.54, 3.2, 0.68, 0.32);
    g.box(heavy ? choose(containers) : 'ivory', 0, 2.7, -1.83, 3.08, 2.81, len - 3.72);
    for (let s of S) {
      g.box('mark', s * 1.145, 1.656, len * 0.5 + 0.696, 0.605, 0.271, 0.157, 0, 0, 0, 'glow');
      for (let z of [-len / 2 + 1, -len / 2 + 2.46, len / 2 - 1.36])
        g.cylinder('deep', s * 1.563, 0.708, z, 0.713, 0.397, 8, 0.713, 'metal', 0, PI / 2);
    }
  });
}
function mooringFactory() {
  const b = new Forge('Operations pier');
  b.block('carbon', 0, 71, 0, 129, 180, 133, 11);
  b.block('mid', 0, 31, 0, 134, 9.8, 142, 12);
  b.block('steel', 0, 141, 0, 159, 56, 164, 9);
  b.block('zinc', 0, 168, 0, 173, 7, 181, 7);
  b.block('iron', 0, 183, 8, 116, 37, 105, 8);
  b.panel('mid', 0, 216, 4, 102, 57, 75);
  for (let h of [188, 207, 231, 246]) {
    b.block('iron', 0, h, 0, 125, 5, 98, 13);
    b.block('zinc', 0, h + 3, 0, 124, 1.5, 97, 12);
    for (let x of S)
      for (let i = 0; i < 11; i++) {
        b.box('deep', -47.65 + i * 9.535, h - 5, x * 39.5, 7.62, 4.15, 2.6);
      }
  }
  for (let x of S) {
    b.cylinder('steel', x * 40, 256, 21, 16, 18, 12);
    b.ball('ivory', x * 40, 272, 21, 16.3);
    b.box('zinc', x * 75, 130, 4, 32, 58, 43);
    b.box('paint', x * 83, 138, 1, 24, 3, 76);
    for (let z of S) b.box('iron', x * 58, 84, z * 57, 24, 166, 24);
  }
  b.cylinder('iron', 0, 267, -22, 3.87, 58, 8);
  for (let h of [263, 275, 285, 295]) b.box('slate', 0, h, -22, 26, 1.53, 5);
  b.box('red', 0, 298, -22, 2.43, 3.2, 2.6, 0, 0, 0, 'beacon');
  b.cylinder('iron', 0, 194, 108, 35.46, 6, 12);
  b.cylinder('mid', 0, 197, 108, 32.83, 1.6, 12);
  b.ring('paint', 0, 198, 108, 22, 23, 1, 36);
  b.box('mark', 0, 198, 108, 18, 1.2, 3);
  for (let s of S) {
    b.box('mark', s * 9, 198, 108, 3.3, 1.3, 22);
    b.beam('steel', [s * 27, 148, 72], [s * 21, 193, 126], 5.1);
  }
  return b.finish();
}
function lights(b, x, z, y, h = 21) {
  b.box('iron', x, y + 0.776, z, 1.739, 1.55, 1.739);
  b.cylinder('zinc', x, y + h * 0.5, z, 0.371, h, 6, 0.231);
  b.box('iron', x, y + h, z, 6.32, 0.559, 1);
  for (let j of [-2, 0, 2]) b.box('snow', x + j, y + h - 0.44, z + 0.13, 1.52, 0.378, 0.88, 0, 0, 0, 'glow');
  b.box('red', x, y + h + 1, z, 0.527, 1.233, 0.518, 0, 0, 0, 'beacon');
}
function transferPortal(b, x, y, z, w = 39, h = 24) {
  for (let i of S) {
    b.box('carbon', x, y + 1.2, z + i * 6, w + 21, 0.51, 1.21);
    b.box('brass', x, y + h, z + 6 * i, w + 13, 3.31, 3.13);
    b.box('paint', x, y + h + 1.51, z + i * 6, w + 16, 0.89, 3.64);
    b.box('mid', x, y + h - 3, z + i * 6, w + 10, 1.11, 1.51);
    for (let j of S) {
      b.box('brass', x + w * 0.5 * j, y + h * 0.5, z + i * 6, 2.954, h, 3.069);
      b.box('iron', x + w * 0.5 * j, y + 1.51, z + i * 6, 3.714, 3.016, 5.15);
      b.beam(
        'brass',
        [x + w * 0.5 * j, y + h - 7.3, z + 6 * i],
        [x + (w * 0.5 - 7) * j, y + h, z + 6 * i],
        1.449
      );
    }
    b.box('brass', x + w * 0.5 * i, y + h, z, 3, 3, 17);
    b.box('iron', x + w * 0.5 * i, y + 2.101, z, 3.4, 2.377, 18);
    b.beam('brass', [x + w * 0.5 * i, y + 4, z - 6], [x + w * 0.5 * i, y + h - 2, z + 6], 1.04);
  }
  b.box('iron', x, y + h - 1, z, 9, 3.721, 17);
  b.face('ueg', x, y + h, z + 8.61, 7.86, 3.12);
}
function services() {
  const b = new Forge('Gate logistics');
  for (let s of S) {
    for (let i of [0, 1, 2]) {
      const z = 105 + i * 30;
      b.box('steel', s * 63, 2, z, 8.52, 3.91, 22.78);
      b.box('slate', s * 63, 4.1, z, 8.16, 0.78, 23.17);
      b.cylinder('ivory', s * 64, 7.037, z, 2.77, 19.06, 10, 2.77, 'metal', PI * 0.5);
      for (let k of S)
        b.cylinder('iron', s * 64, 7.03, z + 6.847 * k, 2.851, 0.667, 10, 2.851, 'metal', PI * 0.5);
    }
    for (let i = 0; i < 5; i++) {
      let z = 102 + i * 61;
      lights(b, 35 * s, z, 0.32, 16 + 4 * (i % 2));
    }
    // Cable-chase, control cabinets, guardrails and a traffic barrier on each service pad
    b.box('iron', s * 12.7, 1, 116, 1.432, 2, 102);
    for (let i = 0; i <= 20; i++) b.box('slate', s * 12.74, 2.72, 67 + i * 5, 0.197, 1.615, 0.204);
    for (let h of [2.78, 3.49]) b.box('paint', s * 12.725, h, 116, 0.174, 0.158, 102);
    b.block('steel', s * 17.869, 2.078, 65, 6.06, 4.3, 9.21, 0.72);
    b.box('shell', s * 17.87, 4.371, 65, 6.642, 0.598, 9.983);
    b.box('ocean', s * 17.87, 2.807, 69.693, 4.806, 1.03, 0.407, 0, 0, 0, 'glass');
    b.face('stripes', s * 17.87, 1.02, 69.627, 5.19, 0.777);
    for (let i = 0; i < 7; i++) {
      b.box('zinc', s * (42 + 1.92 * i), 1.783, 192, 1.675, 3.56, 3.72);
      b.box('iron', s * (42 + 1.92 * i), 1.48, 193.94, 1.239, 1.601, 0.17);
    }
    b.box('iron', s * 6.78, 14.08, 36, 0.733, 1.52, 33.1);
    for (let j = 0; j < 8; j++) {
      b.box('slate', s * 7.031, 9.29, 18 + j * 4.34, 0.74, 9.72, 0.47);
      b.box('slate', 0, 13.76, 18 + j * 4.34, 14.77, 0.647, 0.832);
    }
    b.box('paint', s * 7.267, 10.742, 33, 0.265, 0.51, 32.44);
  }
  b.box('mid', 0, 15.2, 43, 8.116, 2.858, 9);
  for (let x of [-2.56, 0, 2.56]) b.cylinder('deep', x, 16.681, 43, 1.17, 0.338, 12);
  b.face('se-1', 0, 6.817, 63.587, 15.237, 3.509);
  stack(b, -84, 0.25, 235, 6, 4, 3, true);
  stack(b, 54, 0.25, 257, 7, 3, 3);
  for (let j = 0; j < 5; j++) truck(b, 84, 187 + j * 8, 0.22, PI * 0.5);
  truck(b, -25, 119, 0, 0.23);
  truck(b, 21, 191, 0.1, 0, true);
  for (let j of [-1, 1]) {
    transferPortal(b, j * 81, 0.2, 305, 46, 27);
    b.box('slate', j * 88, 1.2, 295, 1.85, 2.36, 190);
    b.box('mid', j * 88, 1.21, 295, 2.236, 0.36, 190);
  }
  return b.finish();
}
function roadAnchor(b) {
  // Paired offshore anchor blocks for the diagonal stays.
  for (let s of S) {
    b.block('iron', s * 90, 66, 2545, 98, 173, 169, 12);
    b.block('zinc', s * 90, 146, 2545, 119, 14, 191, 8);
    for (let j of [-46, 0, 46]) {
      b.box('mid', s * 140, 82, 2545 + j, 22, 119, 35);
      b.box('brass', s * 141, 129, 2545 + j, 22, 3.8, 36);
    }
    b.block('carbon', s * 90, 17, 2545, 115, 22, 182, 12);
    b.box('ivory', s * 91, 179, 2473, 12, 45, 12);
    b.box('red', s * 91, 203, 2473, 3, 3, 3, 0, 0, 0, 'beacon');
    b.block('iron', s * 464, 67, 1485, 171, 172, 147, 15);
    b.block('zinc', s * 464, 151, 1485, 184, 7.46, 151, 13);
    for (let x of [-50, 0, 50]) {
      b.box('steel', s * 464 + x, 165, 1485, 27, 22, 73);
      b.box('mid', s * 464 + x, 82, 1559, 31, 147, 19);
    }
    truss(b, [s * 411, 124, 1466], [s * 100, 123, 1316], 27, 3.12, 10);
    b.beam('mid', [s * 437, 145, 1466], [s * 67, 146, 1307], 16, 28);
  }
}
function road(s) {
  const b = new Forge('Transfer causeway'),
    L = s === 1 ? 7520 : 3370,
    run = Math.ceil((L - 1230) / 71);
  const f = (t) => 151 - Math.min(1, Math.max(0, (t - 2520) / 951)) * 121;
  for (let i = 0; i < run; i++) {
    let l = (L - 1230) / run,
      z = 1230 + (i + 0.5) * l,
      h1 = f(z - l / 2),
      h2 = f(z + l / 2),
      h = (h1 + h2) / 2,
      r = Math.hypot(l, h2 - h1),
      a = Math.atan2(h1 - h2, l);
    b.local(
      0,
      h,
      z,
      0,
      (c) => {
        c.box('steel', 0, -9.8, 0, 102, 19, r + 0.25);
        c.box('mid', 0, 0.2, 0, 103, 1, r + 0.2, 0, 0, 0, 'floor');
        c.box('carbon', 0, 1.44, 0, 6, 2, r + 0.2);
        for (let x of S) {
          for (let j of [6.35, 45.64]) c.box(j < 10 ? 'paint' : 'mark', j * x, 0.911, 0, 0.81, 0.126, r);
          if (i % 2 === 0) lights(c, 49 * x, 0, 1, 18);
          c.box('slate', 51 * x, 1.26, 0, 2.21, 3, r);
          for (let j = 0; j < 4; j++) {
            c.box('mark', 26 * x, 0.821, ((j - 1.5) * r) / 4, 0.46, 0.12, r / 9);
            c.beam('iron', [50 * x, -14, ((j - 2) * r) / 4], [50 * x, -32, ((j - 1) * r) / 4], 2.8);
          }
          c.box('iron', 50 * x, -31, 0, 4.65, 4, r);
        }
        if (i > 4 && random() < 0.31) truck(c, 16 * choose(S), 0, 1, 0, true);
      },
      a
    );
    if (i % 4 === 2 && h > 45) {
      b.block('slate', 0, h / 2 - 19, z, 62, h - 11, 33, 6);
      b.block('carbon', 0, 12, z, 77, 32, 55, 9);
      b.box('iron', 0, h - 27, z, 91, 19, 60);
    }
  }
  roadAnchor(b);
  if (s !== 1) {
    b.block('mid', 0, 4, 3159, 603, 54, 526, 52);
    for (let x of S) {
      b.panel('zinc', x * 158, 48, 3256, 137, 38, 123);
      b.box('ivory', x * 158, 71, 3256, 138, 9, 123);
      for (let j = 0; j < 5; j++) b.box('iron', x * 160, 38, 3032 + j * 28, 93, 18, 19);
    }
  }
  let g = b.finish();
  g.rotation.y = sector(s) + 60 * D;
  waterfront.add(g);
}
export function logistics() {
  const arm = crane(),
    service = services(),
    control = mooringFactory();
  for (let j = 0; j < 3; j++) {
    let a = sector(j);
    road(j);
    for (let i = 0; i < 3; i++)
      orbit(operations, service, 'Transfer ' + (j * 3 + i + 1), a + (i - 1) * 23 * D, bayR, datum + 0.12);
    for (let t of S) {
      const az = a + t * 36 * D;
      orbit(operations, control, 'Pier hub ' + j + t, az, 1241);
      for (let i = 0; i < 3; i++)
        orbit(
          operations,
          arm,
          'Port crane ' + j + t + i,
          az - t * (i + 1) * 5.7 * D,
          1215,
          datum + 1,
          t * (0.35 + i * 0.38)
        );
    }
    const b = new Forge('Service yard');
    for (let t of S) {
      transferPortal(b, t * 122, 0, 1003, 65, 45);
      b.local(t * 129, 0, 981, 0.12 * t, (g) => stack(g, -30, 0.2, -29, 9, 4, 4));
      b.local(0, 0, 0, t * 41 * D, (g) => {
        for (let x of [0, 74, 146]) {
          stack(g, x * -t, 0, 811, 9, 5, 3);
          stack(g, x * -t, 0, 965, 6, 3, 2);
        }
        transferPortal(g, -19 * t, 0, 876, 79, 53);
        for (let k = 0; k < 3; k++) truck(g, -19 * t, 885 + k * 21, 0, 0, true);
      });
    }
    for (let k = 0; k < 27; k++) {
      let angle = (k - 13) * 3.72 * D;
      b.local(0, 0, 0, angle, (g) => {
        lights(g, 0, 1157, 0.2, 27);
        lights(g, 0, 842, 0.21, 24);
        if (k % 3 !== 2) truck(g, 0, k % 2 ? 1081 : 1129, 0.23, k % 2 ? -PI / 2 : PI / 2, true);
      });
    }
    const yard = b.finish();
    yard.position.y = datum;
    yard.rotation.y = a;
    operations.add(yard);
  }
}
