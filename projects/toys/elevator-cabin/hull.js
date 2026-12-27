import {
  T,
  pi,
  rad,
  signs,
  up,
  V,
  mix,
  tween,
  root,
  part,
  group,
  move,
  box,
  face,
  cyl,
  disk,
  torus,
  beam,
  pipe,
  line,
  hose,
  oct,
  loft,
  extrude,
  deck,
  panel,
  rounded,
  ring,
  bolt,
  vent,
  actuator,
  textMark,
  mark,
  mats,
} from './kit.js';

export function markings() {
  textMark('SEV', [
    ['SEV-03', 181, 210, 0.98],
    ['G A B O N  •  U E G', 268, 78, 0.95],
  ]);
  textMark(
    'flight',
    [
      ['S P A C E   E L E V A T O R', 113, 82],
      ['GABON    /    SEV    03', 237, 117],
    ],
    '#b4b4ab'
  );
  textMark(
    'port',
    [
      ['C A U T I O N', 124, 108],
      ['KEEP   CLEAR', 251, 106],
    ],
    '#33383b',
    '#eeb345'
  );
  textMark('exit', [['E X I T', 209, 182]], '#f8f3e5', '#993225');
  textMark('bay', [['02', 221, 227, 0.78]], '#e8c17d');
  textMark('code', [
    ['UEG   03 / 04', 88, 73],
    ['• • • • • • • • • •', 160, 57],
    ['II I IIIII  III II I IIIIII', 244, 80],
  ]);
  mark('diag', 512, 96, (c, w, h) => {
    c.fillStyle = '#edb140';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#24262b';
    for (let x = -96; x < 512; x += 96) {
      c.beginPath();
      c.moveTo(x, h);
      c.lineTo(x + 47, h);
      c.lineTo(x + 110, 0);
      c.lineTo(x + 63, 0);
      c.fill();
    }
  });
  mark('screen', 512, 256, (c, w, h) => {
    c.fillStyle = '#102436';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#39899e';
    c.fillRect(12, 10, 488, 24);
    c.fillStyle = '#daeff4';
    c.font = 'bold 16px Menlo';
    c.fillText('SEV03   •   CABIN     |    SYSTEMS', 19, 28);
    for (let y = 55; y < 250; y += 20)
      for (let x = 20; x < 500; x += 104) {
        c.fillStyle = '#75bcce';
        c.fillRect(x, y, 34, 5);
        c.fillStyle = y === 155 ? '#ff8b38' : '#d5e5ea';
        c.fillRect(x + 40, y, ((x * y) % 45) + 8, 4);
      }
  });
}
const pad = (a, b, c) => oct(2 * a, 2 * b, c);
function facade(p, s) {
  const t = group(p, '窗带', 0, 0, 0, s < 0 ? pi : 0);
  const z = 15.78;
  box(t, 'rim', 0, 2.07, 15.29, 22.46, 1.69, 0.74);
  // Raised sill, eight inspection windows and three porthole hatches
  for (const h of [1.32, 2.83]) box(t, 'silk', 0, h, 15.67, 22.34, 0.18, 0.25);
  for (const f of signs) {
    for (let i = 0; i < 4; i++) {
      let x = f * (1.62 + i * 0.936);
      panel(t, 'tiles', x, 2.07, 15.69, 0.923, 1.415, 0.22, 0.048, 0.014);
      panel(t, 'edge', x, 2.075, 15.805, 0.577, 0.77, 0.068, 0.113, 0.03);
      panel(t, 'rubber', x, 2.075, 15.84, 0.506, 0.718, 0.065, 0.105, 0.025);
      panel(t, 'glass', x, 2.066, 15.877, 0.4, 0.59, 0.029, 0.082);
      box(t, 'teal', x, 2.317, 15.895, 0.306, 0.022, 0.008);
      for (let sign of signs) bolt(t, x + sign * 0.319, 1.52, 15.811, 0.024);
    }
    panel(t, 'tiles', f * 5.4, 2.07, 15.69, 0.99, 1.42, 0.225, 0.02);
    panel(t, 'tiles', f * 9.25, 2.07, 15.66, 3.88, 1.46, 0.28, 0.065, 0.015);
    panel(t, 'rim', f * 8.68, 2.055, 15.81, 0.94, 0.67, 0.09, 0.115, 0.024);
    panel(t, 'gap', f * 8.68, 2.055, 15.853, 0.79, 0.518, 0.04, 0.092);
    panel(t, 'glass', f * 8.68, 2.055, 15.879, 0.66, 0.407, 0.027, 0.08);
    for (let y of [1.53, 2.61]) for (let x of [7.56, 10.77]) bolt(t, x * f, y, z + 0.04, 0.04);
  }
  for (let x of [0, -6.6, 6.6]) {
    let w = x ? 1.36 : 2.26;
    panel(t, 'edge', x, 2.08, 15.705, w, 1.46, 0.24, 0.06, 0.02);
    panel(t, 'ivory', x, 2.08, 15.837, w - 0.14, 1.345, 0.12, 0.057, 0.018);
    disk(t, 'rim', x, 2.21, 15.895, 0.204, 0.08);
    disk(t, 'silver', x, 2.21, 15.927, 0.158, 0.07);
    disk(t, 'glass', x, 2.21, 15.965, 0.124, 0.028);
    for (let i of signs) {
      if (x) box(t, 'iron', x + i * 0.593, 2.125, 15.906, 0.085, 1.32, 0.105);
      bolt(t, x + i * w * 0.4, 1.55, 15.928, 0.034);
    }
  }
  box(t, 'iron', 0, 1.204, 15.65, 22.39, 0.092, 0.31);
  for (let f of signs) {
    // Lower side recesses and exposed rail ends
    panel(t, 'rim', f * 7.92, -0.667, 15.18, 6.76, 3.77, 0.31, 0.11);
    panel(t, 'tiles', f * 5.34, -0.68, 15.41, 1.4, 3.684, 0.35, 0.06);
    panel(t, 'tiles', f * 9.152, -0.667, 15.36, 4.093, 3.692, 0.365, 0.06);
    for (let i = 0; i < 7; i++)
      box(t, i % 2 ? 'edge' : 'iron', f * (6.11 + i * 0.143), -0.695, 15.45, 0.088, 3.51, 0.084);
    for (let y of [-1.995, 0.707]) {
      box(t, 'bronze', f * 8.677, y, 15.647, 5.25, 0.115, 0.14);
      box(t, 'silver', f * 8.677, y + 0.07, 15.67, 5.25, 0.037, 0.116);
      for (let x of [6.108, 7.117, 10.94]) panel(t, 'silver', f * x, y, 15.723, 0.161, 0.3, 0.125, 0.035);
    }
    for (let x of [5.15, 9.85]) {
      panel(t, 'edge', f * x, -2.735, 15.564, 0.615, 0.34, 0.326, 0.05);
      pipe(t, 'silver', [f * x - 0.325, -2.727, 15.776], [f * x + 0.325, -2.727, 15.776], 0.121);
    }
  }
  face(t, 'SEV', -9.24, -0.087, 15.555, 2.89, 1.086);
  face(t, 'code', 9.12, -1.46, 15.56, 0.79, 0.31);
  // Mitred corner glazing
  for (const f of signs) {
    let o = group(t, '端角', f * 12.98, 0, 14.01, (f * pi) / 4);
    panel(o, 'tiles', 0, -0.688, 0.092, 4.98, 3.68, 0.38, 0.136, 0.063);
    panel(o, 'silk', 0, -0.688, 0.27, 4.206, 3.312, 0.124, 0.11);
    panel(o, 'tiles', 0, -0.688, 0.332, 3.985, 3.082, 0.06, 0.11);
    panel(o, 'ivory', 0, 2.06, 0.121, 5.014, 1.597, 0.54, 0.095, 0.059);
    panel(o, 'rim', -f * 1.5, 2.06, 0.394, 1.77, 1.21, 0.166, 0.133);
    panel(o, 'glass', -f * 1.5, 2.06, 0.471, 1.61, 1.026, 0.08, 0.099);
    box(o, 'edge', -f * 1.47, 2.06, 0.535, 0.052, 1.033, 0.051);
    for (let j of signs) box(o, 'iron', -f * 1.51, 2.06 + j * 0.464, 0.535, 1.57, 0.071, 0.055);
  }
}
function lateral(p, s) {
  let t = group(p, '侧围', s * 14.76, 0, 0, (s * pi) / 2);
  panel(t, 'tiles', 0, -0.615, 0, 24.23, 4.22, 0.31, 0.1);
  panel(t, 'silk', 0, 2.084, 0.042, 24.26, 1.515, 0.487, 0.083, 0.035);
  for (let i of signs) {
    panel(t, 'rim', i * 4.015, -0.642, 0.211, 7.988, 4.036, 0.192, 0.063);
    panel(t, 'tiles', i * 4.018, -0.631, 0.319, 7.89, 3.909, 0.129, 0.08, 0.027);
    panel(t, 'tiles', i * 4.018, 2.1, 0.321, 7.92, 1.35, 0.185, 0.074, 0.032);
    for (let x of [1.39, 6.72]) {
      panel(t, 'silver', x * i, 1.394, 0.438, 0.385, 0.53, 0.124, 0.05);
      for (let j of signs) bolt(t, x * i, 1.395 + j * 0.147, 0.51, 0.064);
    }
    panel(t, 'rim', i * 6.92, 0.37, 0.411, 1.096, 0.818, 0.036, 0.064);
    vent(t, i * 6.92, 0.37, 0.46, 0.936, 0.723, 6);
    for (let y of [-2.41, 1.137]) box(t, 'edge', i * 4.02, y, 0.382, 7.81, 0.041, 0.04);
  }
  for (let x of [-10, 10]) {
    panel(t, 'iron', x, -0.17, 0.374, 3.67, 5.41, 0.393, 0.214);
    panel(t, 'tiles', x, -0.2, 0.574, 3.34, 5.019, 0.139, 0.195, 0.047);
    for (let y of [-2.22, 2.066]) panel(t, 'rim', x, y, 0.704, 3.102, 0.364, 0.233, 0.06);
  }
  for (let j = 0; j < 38; j++) bolt(t, -11.52 + j * 0.622, -2.746, 0.25, 0.056);
}
function ramp(body, s) {
  const x = s === 1 ? 'F' : 'A',
    key = 'cargo';
  const base = part(body, '03' + x + '_RampCassette', 'cargo', 0, 0, 0, s < 0 ? pi : 0, [0, 0, 3.4 * s]);
  for (let sign of signs) {
    panel(base, 'iron', sign * 4.636, -0.712, 15.321, 0.23, 3.694, 0.515, 0.05);
    box(base, 'hazard', sign * 4.569, -0.691, 15.614, 0.06, 3.52, 0.055);
  }
  box(base, 'rubber', 0, 1.091, 15.432, 9.24, 0.222, 0.57);
  face(base, 'diag', 0, 1.04, 15.727, 8.76, 0.096);
  const m = part(base, '03' + x + '_CargoRamp', 'cargo', 0, -2.527, 15.407);
  panel(m, 'edge', 0, 1.776, 0, 9.075, 3.586, 0.38, 0.073, 0.037);
  panel(m, 'tiles', 0, 1.818, 0.201, 8.973, 3.474, 0.16, 0.096, 0.025);
  box(m, 'silver', 0, 0.257, 0.291, 8.727, 0.076, 0.062);
  for (let i of signs) {
    for (let j of [1.42, 3.88]) box(m, 'iron', i * j, 1.819, -0.211, 0.12, 3.42, 0.069);
    for (let j of [0.42, 1.884, 3.175]) bolt(m, i * 4.225, j, 0.293);
    pipe(m, 'iron', [i * 3.4 - 0.79, 0, 0], [i * 3.4 + 0.79, 0, 0], 0.24);
    for (let j of [-1, 0, 1])
      pipe(m, 'silver', [i * 3.4 + j * 0.52 - 0.207, 0, 0], [i * 3.4 + j * 0.52 + 0.207, 0, 0], 0.26);
    box(m, 'iron', i * 4.197, 1.61, -0.283, 0.38, 3.066, 0.263);
  }
  for (let j = 0; j < 13; j++) box(m, 'silver', 0, 0.32 + j * 0.248, -0.209, 7.815, 0.047, 0.031);
  face(m, 'code', 3.674, 0.474, 0.288, 0.81, 0.297);
  move(key, [m], (q) => (m.rotation.x = tween(q) * pi * 0.501));
  for (let i of signs)
    actuator(
      base,
      key,
      '03' + x + '_Strut' + i,
      [i * 4.243, 0.51, 14.79],
      m,
      [i * 4.24, 1.507, -0.397],
      0.135,
      1.42,
      1.38,
      'edge'
    );
}
export function hull() {
  const b = part(root, '01_Keel', 'body');
  // Breathing room above the heat shield and below the vehicle deck
  loft(b, 'armor', [
    [-6.47, pad(11.9, 12.77, 3.8)],
    [-6.055, pad(12.09, 13.09, 3.72)],
    [-3.656, pad(14.72, 15.57, 3.49)],
  ]);
  loft(b, 'rim', [
    [-3.687, pad(14.72, 15.57, 3.49)],
    [-3.565, pad(14.796, 15.615, 3.54)],
  ]);
  loft(b, 'tiles', [
    [-3.58, pad(14.8, 15.657, 3.571)],
    [-3.192, pad(14.982, 15.827, 3.6)],
    [-2.702, pad(15, 15.861, 3.6)],
    [-2.542, pad(14.88, 15.75, 3.6)],
  ]);
  for (let s of signs) {
    let q = group(b, '隔热带', 0, 0, 0, s < 0 ? pi : 0);
    box(q, 'coal', 0, -4.95, 14.363, 14.37, 0.171, 3.65, -0.792);
    box(q, 'armor', 0, -5.239, 14.159, 13.78, 0.138, 2.695, -0.792);
    for (let x of [-9.22, 9.22]) {
      let strip = (w, z, d) => oct(w, d, 0.166).map(([a, b]) => [x + a, b + z]);
      loft(q, 'tiles', [
        [-5.398, strip(2.867, 13.022, 1.743)],
        [-3.611, strip(3.507, 14.366, 2.578)],
      ]);
      let o = group(q, '护板', x, -4.516, 14.824);
      o.rotation.x = -0.821;
      panel(o, 'tiles', 0, 0, 0, 3.198, 2.157, 0.115, 0.171, 0.04);
      for (let j of signs) for (let z of signs) bolt(o, j * 1.336, z * 0.877, 0.072, 0.041);
    }
    for (let x = -10; x <= 10; x += 2.5) {
      deck(q, 'iron', x, -6.491, 8.2, 0.801, 0.08, 0.305, 0.074);
      for (let j of signs) cyl(q, 'silver', x + j * 0.29, -6.544, 8.2, 0.041, 0.055, 8);
    }
  }
  const wall = part(b, '02_CabinBelt', 'body', 0, 0, 0, 0, [0, 1.1, 0]);
  for (let s of signs) {
    facade(wall, s);
    lateral(wall, s);
    ramp(b, s);
  }
  const r = part(root, '04_ShoulderShell', 'roof', 0, 0, 0, 0, [0, 11.2, 0]);
  loft(
    r,
    'rim',
    [
      [2.81, pad(14.955, 15.752, 3.58)],
      [2.933, pad(14.9, 15.73, 3.594)],
    ],
    false,
    false
  );
  loft(
    r,
    'tiles',
    [
      [2.924, pad(14.916, 15.719, 3.58)],
      [4.936, pad(13.18, 13.517, 1.527)],
    ],
    false
  );
  // Separate shoulder beams. A real opening runs through their middle.
  for (let s of signs) {
    const g = group(r, '肩梁', 0, 0, 0, s < 0 ? pi : 0);
    loft(g, 'tiles', [
      [4.915, oct(6.08, 26.85, 1.521).map(([x, z]) => [x + 10.128, z])],
      [6.275, oct(4.7, 24.01, 1.052).map(([x, z]) => [x + 9.622, z])],
      [6.465, oct(4.435, 23.732, 1.028).map(([x, z]) => [x + 9.533, z])],
    ]);
    deck(g, 'silk', 9.578, 6.473, 0, 3.797, 0.072, 14.866, 0.326);
    deck(g, 'tiles', 9.578, 6.52, 0, 3.635, 0.067, 14.667, 0.302);
    box(g, 'iron', 7.899, 6.546, 0, 0.069, 0.052, 21.59);
    for (let x of [8.13, 11.05])
      for (let j = 0; j < 19; j++) bolt(g, x, 6.584, -7 + j * 0.78, 0.044, 'edge', 'y');
    // Long, recessed side intakes and shutters
    let a = group(g, '侧格栅', 13.117, 4.998, 0, pi / 2);
    a.rotation.order = 'YXZ';
    a.rotation.x = -0.827;
    panel(a, 'silver', 0, 0, 0.079, 14.117, 3.681, 0.131, 0.091);
    panel(a, 'rim', 0, 0.781, 0.149, 13.8, 1.725, 0.117, 0.107);
    for (let j of [-1, 0, 1]) {
      panel(a, 'gap', j * 3.69, 0.771, 0.215, 3.528, 1.381, 0.074, 0.09);
      panel(a, 'glass', j * 3.69, 0.772, 0.259, 3.312, 1.234, 0.059, 0.087);
    }
    for (let j of signs) vent(a, 6.244 * j, 0.778, 0.234, 1.284, 1.472, 10, true);
    for (let j of [-1, 0, 1]) panel(a, 'tiles', j * 4.554, -0.951, 0.164, 4.513, 1.538, 0.113, 0.07, 0.025);
    for (let j of signs) {
      const lamp = group(g, '顶灯', 9.748, 6.129, j * 12.245, j < 0 ? pi : 0);
      lamp.rotation.order = 'YXZ';
      lamp.rotation.x = -0.785;
      panel(lamp, 'edge', 0, 0, 0.046, 2.93, 0.86, 0.134, 0.095);
      panel(lamp, 'rim', 0, 0, 0.116, 2.745, 0.694, 0.099, 0.088);
      for (let l of [-1.031, -0.549, 0.549, 1.031]) {
        disk(lamp, 'silver', l, 0, 0.202, 0.204, 0.133);
        disk(lamp, 'glass', l, 0, 0.269, 0.166, 0.052);
        disk(lamp, 'lamp', l, 0.022, 0.302, 0.107, 0.025);
      }
      panel(lamp, 'ivory', 0, 0.45, 0.264, 2.93, 0.124, 0.577, 0.055);
      deck(g, 'edge', 9.72, 6.486, j * 10.17, 2.646, 0.087, 1.498, 0.117);
      deck(g, 'silk', 9.72, 6.539, j * 10.17, 2.464, 0.076, 1.295, 0.093);
    }
    const lip = group(g, '顶沿', 0, 4.169, 14.445);
    lip.rotation.x = -0.833;
    for (let f of signs) {
      vent(lip, 1.483 * f, 0, 0.103, 2.644, 0.619, 5, true);
      vent(lip, 6.64 * f, -0.377, 0.061, 1.144, 0.474, 6, true);
    }
    for (let s of signs) {
      line(
        g,
        'edge',
        [
          [s * 2.533, 2.954, 15.712],
          [s * 2.673, 3.346, 15.294],
          [s * 4.229, 3.346, 15.294],
          [s * 4.748, 4.941, 13.539],
        ],
        0.018
      );
      line(
        g,
        'edge',
        [
          [s * 10.121, 2.96, 15.708],
          [s * 10.121, 4.95, 13.526],
          [s * 10.121, 5.191, 13.29],
        ],
        0.02
      );
      for (let x of [1.41, 5.429, 9.142]) {
        let a = group(g, '压片', s * x, 3.024, 15.618);
        a.rotation.x = -0.81;
        panel(a, 'silk', 0, 0, 0.05, 0.345, 0.251, 0.048, 0.047);
        for (let t of signs) bolt(a, t * 0.105, 0, 0.086, 0.044);
      }
    }
    for (let x of [-5.419, 5.419])
      for (let j of signs) box(lip, 'edge', x + j * 0.056, -0.148, 0.07, 0.03, 2.819, 0.035);
    deck(g, 'iron', 0, 4.996, 8.714, 15.385, 0.122, 9.395, 0.579);
  }
  docking(r);
}
function docking(r) {
  const d = part(r, '05_DockingWell', 'dock', 0, 0, 0, 0, [0, 1.5, 0]);
  for (let f of signs) {
    const end = group(d, '隔热罩', 0, 0, 0, f === 1 ? 0 : pi);
    const shape = (w, min, max, c) => oct(w, max - min, c).map(([x, z]) => [x, z + (max + min) / 2]);
    loft(end, 'armor', [
      [5.082, shape(15.12, 4.16, 13.286, 0.51)],
      [5.318, shape(15.113, 4.164, 13.284, 0.489)],
      [6.102, shape(15.08, 4.163, 12.48, 0.402)],
      [6.296, shape(14.919, 4.165, 12.134, 0.294)],
    ]);
    box(end, 'gap', 0, 5.127, 13.284, 14.327, 0.126, 0.118);
    for (let s of signs) {
      line(
        end,
        'coal',
        [
          [s * 2.118, 6.311, 4.2],
          [s * 3.467, 6.311, 6.1],
          [s * 7.37, 6.311, 10.64],
        ],
        0.021
      );
      for (let z of [4.46, 10.58]) {
        deck(end, 'rim', s * 6.821, 6.313, z, 0.675, 0.062, 0.571, 0.084);
        cyl(end, 'edge', s * 6.821, 6.361, z, 0.154, 0.057, 12);
        cyl(end, 'coal', s * 6.821, 6.392, z, 0.085, 0.024, 8);
      }
      box(end, 'iron', s * 7.452, 6.309, 0, 0.125, 0.076, 20.731);
      for (let i = 0; i < 6; i++) bolt(end, s * 7.187, 6.318, 5.184 + i * 1.306, 0.052, 'edge', 'y');
    }
  }
  deck(d, 'coal', 0, 5.418, 0, 15.17, 0.485, 8.434, 0.232);
  for (let s of signs) {
    box(d, 'iron', s * 7.352, 5.949, 0, 0.43, 0.563, 8.438);
    box(d, 'rim', 0, 5.989, s * 4.135, 14.78, 0.511, 0.095);
    for (let x of [-4, 0, 4]) {
      deck(d, 'iron', x, 5.694, s * 2.2, 3.84, 0.106, 3.43, 0.264);
      deck(d, 'rim', x, 5.757, s * 2.2, 3.71, 0.105, 3.279, 0.229);
    }
    for (let j of [-1, 0, 1]) box(d, 'silver', j * 3, 5.824, s * 3.691, 2.83, 0.064, 0.047);
  }
  deck(d, 'coal', 0, 5.87, 0, 5.114, 0.084, 5.465, 0.245);
  for (let s of signs) {
    for (let z of [-2.12, 2.12]) {
      deck(d, 'iron', s * 5.084, 5.837, z, 3.71, 0.25, 2.29, 0.167);
      for (let j of signs) {
        let x = s * (5.086 + j * 0.789);
        cyl(d, 'gap', x, 6.004, z, 0.708, 0.17, 24);
        cyl(d, 'silver', x, 6.085, z, 0.612, 0.075, 24);
        cyl(d, 'blue', x, 6.13, z, 0.551, 0.028, 24);
        torus(d, 'teal', x, 6.149, z, 0.418, 0.039);
        for (let i of [-1, 0, 1]) box(d, 'teal', x + i * 0.19, 6.157, z, 0.059, 0.037, 0.618);
      }
    }
    for (let i of signs) {
      box(d, 'edge', i * 2.165, 5.984, s * 0.968, 0.149, 0.119, 2.02);
      beam(d, 'edge', [i * 2.1, 5.929, s * 1.94], [0, 5.929, 0], 0.155);
    }
    for (let z of [-3.65, 3.65]) pipe(d, 'gold', [s * 0.251, 6.013, z], [s * 6.696, 6.013, z], 0.069);
    const L = 1.785,
      leaves = [];
    for (let j = 0; j < 4; j++) {
      const o = part(d, '05_' + (s > 0 ? 'R' : 'L') + '_Fold' + j, 'dock');
      deck(o, 'coal', 0, 0, 0, L - 0.012, 0.122, 8.16, 0.044, 0.017);
      deck(o, 'armor', 0, 0.071, 0, L - 0.044, 0.04, 8.089, 0.055);
      deck(o, 'iron', 0, -0.074, 0, L - 0.142, 0.035, 7.85, 0.078);
      for (let a of signs) {
        box(o, 'edge', a * 0.735, -0.101, 0, 0.054, 0.057, 7.695);
        for (let b of signs) bolt(o, a * 0.68, 0.104, b * 3.765, 0.048, 'edge', 'y');
      }
      for (let z of [-3.35, 0, 3.35])
        pipe(o, 'iron', [(-s * L) / 2, 0, z - 0.373], [(-s * L) / 2, 0, z + 0.373], 0.076);
      leaves.push(o);
    }
    move('dock', leaves, (v) => {
      const a = tween(v, 0, 0.88) * 82.6 * rad;
      leaves.forEach((o, j) => {
        o.rotation.z = -s * (j % 2 === 0 ? 1 : -1) * a;
        o.position.set(s * (7.153 - (j + 0.5) * L * Math.cos(a)), 6.209 + (L * Math.sin(a)) / 2, 0);
      });
    });
  }
}
