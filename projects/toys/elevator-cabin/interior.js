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

export function interior() {
  const deck0 = part(root, 'C00_LoadFloor', 'hold', 0, 0, 0, 0, [0, 0.35, 0]);
  deck(deck0, 'iron', 0, -2.508, 0, 29.158, 0.124, 30.3, 3.793);
  for (let s of signs) {
    let g = group(deck0, '载荷导轨', 0, 0, 0, s < 0 ? pi : 0);
    for (let i = 0; i < 9; i++) {
      for (let j = 0; j < 4; j++) {
        let x = 1.499 + j * 3.027,
          z = -13.284 + i * 3.319;
        deck(g, (j + i) % 3 === 1 ? 'edge' : 'silver', x, -2.418, z, 2.984, 0.061, 3.29, 0.101);
        if (j < 2)
          for (let u of signs) {
            box(g, 'iron', x, -2.383, z + u * 1.342, 0.444, 0.041, 0.146);
            for (let a of signs) bolt(g, x + a * 0.173, -2.36, z + u * 1.344, 0.059, 'silver', 'y');
          }
      }
    }
    for (let x of [1.79, 3.881]) {
      box(g, 'coal', x, -2.372, 0, 0.197, 0.098, 30.03);
      box(g, 'rod', x, -2.299, 0, 0.079, 0.064, 30.037);
    }
    box(g, 'hazard', 4.424, -2.368, 0, 0.108, 0.095, 29.93);
    for (let j = -5; j <= 5; j++) {
      box(g, 'ivory', 4.671, -2.35, j * 2.761, 0.275, 0.078, 0.115);
      box(g, 'rim', 3.889, -2.274, j * 2.766, 0.32, 0.082, 0.61);
    }
  }
  const c = part(root, 'C01_RingFrames', 'hold', 0, 0, 0, 0, [0, 1.91, 0]);
  for (let s of signs) {
    let a = group(c, '货舱侧壁', s * 13.82, 0, -1.34, (-s * pi) / 2);
    panel(a, 'iron', 0, 0.624, 0, 19.877, 6.413, 0.287, 0.26);
    for (let i = -3; i <= 3; i++) {
      let x = i * 2.749;
      panel(a, 'edge', x, 0.642, 0.083, 2.623, 6.214, 0.345, 0.18, 0.048);
      for (let j = 0; j < 3; j++) {
        panel(a, 'rim', x, -1.224 + 1.894 * j, 0.291, 2.108, 1.776, 0.225, 0.073);
        panel(a, 'iron', x, -1.224 + 1.894 * j, 0.422, 1.931, 1.639, 0.18, 0.079);
        for (let u of signs)
          for (let v of signs) bolt(a, x + 0.852 * u, -1.225 + 1.894 * j + 0.719 * v, 0.531, 0.059, 'silver');
      }
      face(a, 'bay', x, 2.55, 0.535, 0.86, 0.707);
      box(a, 'edge', x + 1.348, 0.496, 0.523, 0.19, 6.442, 0.565);
      beam(a, 'silver', [x + 1.348, 2.537, 0.608], [x + 1.348, 4.16, 2.449], 0.286, 0.334);
      box(a, 'lamp', x, 3.602, 0.669, 1.812, 0.193, 0.394);
    }
    for (let z of [0.631, 0.923, 1.179]) pipe(a, 'edge', [-9.701, 3.22, z], [9.701, 3.22, z], 0.107);
    for (let h of [-1.842, 0.91]) pipe(a, 'gold', [-9.703, h, 0.714], [9.703, h, 0.714], 0.058);
    // Narrow service balcony with two-level rail.
    deck(a, 'iron', -0.758, 0.378, 2.014, 18.21, 0.413, 2.716, 0.115);
    box(a, 'hazard', -0.723, 0.608, 3.266, 18.092, 0.033, 0.07);
    for (let j = 0; j < 13; j++) box(a, 'silver', -9.709 + j * 1.486, 1.047, 3.241, 0.064, 1.064, 0.084);
    for (let y of [0.798, 1.201, 1.578]) pipe(a, 'silver', [-9.762, y, 3.234], [8.126, y, 3.234], 0.043);
    for (let i = 0; i < 6; i++) box(a, 'led', -8.251 + i * 2.966, 0.199, 3.128, 0.739, 0.058, 0.193);
    for (let k = 0; k <= 10; k++) {
      const y = 0.478 - 0.282 * k,
        z = 3.678 + 0.344 * k;
      box(a, 'edge', -6.984, y, z, 1.862, 0.142, 0.375);
      box(a, 'silver', -6.984, y + 0.051, z + 0.149, 1.862, 0.066, 0.076);
    }
    for (let u of signs)
      beam(a, 'rim', [-6.984 + u * 0.838, 0.333, 3.472], [-6.984 + u * 0.838, -2.507, 7.151], 0.143, 0.238);
  }
  for (let s of signs)
    for (let z of [-13.3, 6.7]) {
      let a = group(c, '设备架', 8.213 * s, 0, z, z > 0 ? pi : 0);
      box(a, 'iron', 0, 0.33, 0, 4.204, 5.418, 1.418);
      for (let i of signs) {
        panel(a, 'edge', i * 1.003, 0.357, 0.728, 1.873, 5.108, 0.207, 0.127);
        vent(a, i * 1.003, 2.278, 0.875, 1.579, 0.855, 8);
        screen(a, i * 1.003, 0.604, 0.902, 1.29);
        panel(a, 'rim', i * 1.003, -1.367, 0.858, 1.549, 1.424, 0.185, 0.128);
      }
    }
  const load = part(deck0, 'C02_Payload', 'hold', 0, 0, 0, 0, [0, 0.431, 0]);
  for (let s of signs) {
    for (let j of [-1, 0, 1]) crate(load, s * 7.074, -2.306, -4.527 + j * 3.171, j > 0 ? 'case' : 'fabric');
    for (let j of [0, 1]) crate(load, s * 7.026, -2.306, 2.379 + 3.187 * j, j ? 'silver' : 'case');
    for (let j of [0, 1]) crate(load, s * 7.18, -2.306, 9.367 + 3.147 * j, 'edge');
  }
  hoist();
  cabin();
}
function screen(p, x, y, z, w) {
  panel(p, 'coal', x, y, z, w, w * 0.668, 0.171, 0.059, 0.024);
  face(p, 'screen', x, y + 0.041, z + 0.088, w * 0.92, w * 0.472);
  box(p, 'cold', x + w * 0.366, y - w * 0.281, z + 0.093, w * 0.101, 0.023, 0.011);
}
function crate(p, x, y, z, k) {
  const q = group(p, '系留货盘', x, y, z);
  deck(q, 'rim', 0, 0.101, 0, 4.055, 0.277, 2.882, 0.119, 0.051);
  deck(q, k, 0, 1.008, 0, 3.881, 1.626, 2.741, 0.215, 0.117);
  for (let j of [-1, 0, 1]) {
    box(q, 'silk', 1.227 * j, 1.002, 0, 0.097, 1.752, 2.767);
    box(q, 'silver', 0, 1.011, 0.846 * j, 3.932, 1.754, 0.099);
    box(q, 'iron', 1.227 * j, 1.936, 0.846, 0.291, 0.083, 0.251);
  }
  for (let s of signs) {
    box(q, 'edge', 0, 1.279, s * 1.389, 3.839, 0.058, 0.058);
    panel(q, 'ivory', 0.596, 0.936, s * 1.39, 0.848, 0.427, 0.051, 0.028);
    face(q, 'code', 0.596, 0.944, s * 1.423, 0.727, 0.299, s < 0 ? pi : 0);
    for (let t of signs) box(q, 'gold', 1.781 * t, 0.224, 1.31 * s, 0.288, 0.338, 0.223);
  }
}
function hoist() {
  const r = part(root, 'C03_CraneRail', 'crane', 0, 0, 0, 0, [0, 5.982, -3.474]);
  for (let x of [-5.152, 5.152]) {
    for (let z of [-11.749, -6, 0, 5.88])
      beam(r, 'edge', [x, 4.231, z], [Math.sign(x) * 11.916, 4.229, z], 0.33, 0.301);
    box(r, 'rim', x, 4.065, -3.14, 0.56, 0.401, 18.814);
    box(r, 'silver', x, 3.861, -3.14, 0.378, 0.159, 18.661);
    for (let j = 0; j < 10; j++) box(r, 'gold', x, 3.758, -11.671 + j * 1.856, 0.544, 0.113, 0.113);
  }
  const q = part(r, 'C04_Bridge', 'crane');
  deck(q, 'gold', 0, 3.466, 0, 11.976, 0.637, 0.879, 0.149, 0.071);
  for (let s of signs) {
    deck(q, 'bronze', s * 5.156, 3.519, 0, 1.356, 0.797, 1.562, 0.148);
    box(q, 'hazard', s * 5.156, 3.903, 0, 1.123, 0.053, 1.299);
    face(q, 'diag', s * 5.145, 3.476, 0.787, 1.132, 0.174);
    pipe(q, 'iron', [s * 0.653, 3.383, 0.474], [s * 4.48, 3.383, 0.474], 0.071);
    panel(q, 'rim', s * 1.369, 3.063, 0, 1.449, 0.658, 1.202, 0.166);
    cyl(q, 'silver', s * 1.369, 2.764, 0, 0.343, 0.26, 20);
  }
  face(q, 'port', 0, 3.521, 0.445, 1.123, 0.467);
  const lift = part(q, 'C05_Spreader', 'crane');
  deck(lift, 'edge', 0, 0, 0, 4.216, 0.299, 2.778, 0.275, 0.096);
  for (let s of signs) {
    box(lift, 'gold', s * 1.78, 0.132, 0, 0.222, 0.251, 2.408);
    box(lift, 'rim', 0, 0.138, s * 0.918, 3.656, 0.23, 0.174);
    for (let t of signs) {
      const line = part(q, 'C05_Rope' + s + '_' + t, 'crane');
      cyl(line, 'iron', 0, 0, 0, 0.042, 1, 8);
      box(lift, 'gold', s * 1.752, -0.155, t * 0.994, 0.328, 0.413, 0.293);
      move('lift', [line], (v) => {
        let u = 0.741 + 2.959 * tween(v);
        line.position.set(1.607 * s, 2.731 - u * 0.5, 0.532 * t);
        line.quaternion.setFromUnitVectors(up, new T.Vector3(0.315 * s, -u, 0.919 * t).normalize());
        line.scale.y = Math.hypot(u, 0.315, 0.919);
      });
    }
  }
  move('lift', [lift], (v) => (lift.position.y = 1.873 - 2.959 * tween(v)));
  move('bridge', [q], (v) => (q.position.z = -9.784 + 14.192 * tween(v)));
}
function cabin() {
  const p = part(root, 'A00_CrewDeck', 'cabin', 0, 0, 0, 0, [0, 5.6, 8.492]);
  deck(p, 'iron', 0, 1.089, 11.853, 24.823, 0.335, 5.944, 0.505, 0.075);
  for (let j = -5; j <= 5; j++) {
    deck(p, 'edge', j * 2.162, 1.26, 11.842, 2.118, 0.071, 5.571, 0.061);
    for (let i of signs) box(p, 'hazard', j * 2.162, 1.297, 13.171 + i * 0.559, 2.118, 0.013, 0.057);
  }
  for (let z of [9.465, 10.306, 11.171, 12.026, 14.158])
    for (let u of signs) box(p, 'silver', 0.358, 1.307, z + u * 0.237, 12.561, 0.041, 0.069);
  for (let i = 0; i < 10; i++)
    for (let [j, z] of [9.465, 10.306, 11.171, 12.026, 14.158].entries()) {
      let s = part(
        p,
        'A' + (i + 1).toString().padStart(2, '0') + '_Seat' + (j + 1),
        'seat',
        -4.783 + i * 1.124,
        1.323,
        z,
        -pi / 2
      );
      seat(s, i, j);
    }
  for (let i of signs) {
    let a = group(p, '内衬', 0, 0, i === 1 ? 14.759 : 8.854, i === 1 ? pi : 0);
    box(a, 'iron', 0, 1.452, 0, 21.97, 0.391, 0.277);
    box(a, 'edge', 0, 3.137, 0, 22.396, 0.451, 0.304);
    box(a, 'silk', 0, 2.833, 0.115, 22.274, 0.153, 0.371);
    if (i === 1) {
      for (let k of signs)
        for (let j = 0; j < 4; j++) {
          let x = (1.62 + j * 0.936) * k;
          panel(a, 'silk', x, 2.246, 0, 0.92, 1.294, 0.249, 0.022);
          panel(a, 'rim', x, 2.229, 0.157, 0.61, 0.817, 0.113, 0.082);
          panel(a, 'teal', x, 2.229, 0.215, 0.519, 0.69, 0.058, 0.065);
        }
      for (let x of [-10.228, -8.162, -6.103, 0, 6.103, 8.162, 10.228]) {
        panel(a, 'silk', x, 2.239, 0.04, 2.019, 1.541, 0.207, 0.042);
        if (Math.abs(x) > 6) {
          screen(a, x, 2.529, 0.221, 0.739);
          vent(a, x, 1.988, 0.228, 0.796, 0.298, 8, true);
        }
      }
    } else {
      for (let x of [-10.356, -7.751, -5.183, -2.61, 0, 2.61, 5.183, 7.751, 10.356]) {
        box(a, 'silver', x, 2.336, 0, 0.107, 1.944, 0.207);
        if (x < 10.35) pipe(a, 'gold', [x, 1.916, 0.047], [x + 2.504, 1.916, 0.047], 0.046);
      }
    }
    for (let x of [-8.6, -5.68, -2.84, 0, 2.84, 5.68, 8.6]) {
      panel(a, 'silk', x, 3.442, 0.283, 2.788, 0.402, 0.808, 0.064);
      box(a, 'lamp', x, 3.179, 0.571, 2.394, 0.061, 0.192);
    }
  }
  // Sliding pressure door separates the passenger compartment from the access vestibule.
  for (let s of signs) {
    const g = part(
      p,
      s > 0 ? 'A21_AftBulkhead' : 'A20_FwdBulkhead',
      'door',
      s > 0 ? 6.774 : -5.615,
      1.289,
      11.78,
      (-s * pi) / 2
    );
    panel(g, 'silver', -s * 0.669, 1.132, 0, 4.034, 2.243, 0.154, 0.127);
    box(g, 'edge', s * 2.438, 1.113, 0, 0.481, 2.23, 0.203);
    box(g, 'edge', s * 1.776, 2.162, 0, 1.007, 0.132, 0.222);
    panel(g, 'rim', -s * 0.757, 1.239, 0.112, 3.309, 1.409, 0.12, 0.111);
    panel(g, 'teal', -s * 0.757, 1.242, 0.183, 3.166, 1.261, 0.043, 0.075);
    pipe(g, 'gold', [-s * 2.372, 1.038, 0.291], [s * 0.871, 1.038, 0.291], 0.039);
    for (let a of signs) {
      screen(g, -s * 0.639 + a * 0.407, 1.873, 0.276, 0.767);
      box(g, 'rim', s * 1.735 + a * 0.53, 1.043, 0.099, 0.108, 2.096, 0.261);
    }
    const door = part(g, s > 0 ? 'A21_PressureDoor' : 'A20_PressureDoor', 'door', s * 1.741, 1.042, -0.078);
    panel(door, 'silk', 0, 0, 0, 1.068, 2.051, 0.12, 0.119, 0.034);
    for (let a of signs) {
      let e = group(door, '门锁', 0, 0, 0, a < 0 ? pi : 0);
      face(e, 'exit', 0.034 * s * a, 0.833, 0.066, 0.826, 0.221);
      disk(e, 'rim', 0, 0.413, 0.072, 0.267, 0.073);
      disk(e, 'silver', 0, 0.413, 0.115, 0.226, 0.036);
      disk(e, 'glass', 0, 0.413, 0.129, 0.197, 0.055);
      for (let i = 0; i < 8; i++)
        bolt(
          e,
          0.241 * Math.sin((pi * i) / 4),
          0.413 + 0.241 * Math.cos((pi * i) / 4),
          0.122,
          0.013,
          'silver'
        );
      for (let x of signs) {
        box(e, 'edge', x * 0.346, 0.45, 0.091, 0.093, 0.316, 0.036);
        box(e, x === 1 ? 'red' : 'rim', x * 0.346, 0.451, 0.124, 0.045, 0.229, 0.041);
        for (let y of [0.298, 0.593]) bolt(e, x * 0.346, y, 0.135, 0.016);
      }
      panel(e, 'silver', 0, -0.812, 0.128, 0.804, 0.071, 0.068, 0.02);
      panel(e, 'edge', 0, -0.551, 0.082, 0.928, 0.562, 0.07, 0.053);
      box(e, 'red', s * 0.315, 0.071, 0.147, 0.074, 0.439, 0.061);
      panel(e, 'iron', -0.119, -0.05, 0.158, 0.342, 0.126, 0.049, 0.015);
      face(e, 'port', 0, -0.523, 0.129, 0.448, 0.18);
    }
    move('door', [door], (v) =>
      door.position.set(s * (1.738 - 1.079 * tween(v, 0.17, 1)), 1.049, -0.074 - 0.156 * tween(v, 0, 0.2))
    );
  }
  let control = group(p, '操控区', -10.25, 1.281, 11.645, pi / 2);
  for (let x of [-1.466, 0, 1.466]) {
    panel(control, 'iron', x, 0.891, 0, 1.401, 1.797, 0.616, 0.125);
    screen(control, x, 1.437, 0.405, 1.282);
    box(control, 'silver', x, 0.813, 0.559, 1.343, 0.134, 0.785);
    for (let i = 0; i < 8; i++)
      box(control, i === 4 ? 'led' : 'rim', x - 0.439 + i * 0.126, 0.907, 0.637, 0.077, 0.059, 0.095);
  }
  for (let i = 0; i < 7; i++) {
    const x = 8.129 + i * 0.518;
    box(p, 'edge', x, 1.187 - i * 0.54, 8.275, 1.183, 0.122, 1.252);
  }
  for (let a of signs)
    beam(p, 'iron', [7.715, 1.134, 8.275 + a * 0.538], [11.798, -2.461, 8.275 + a * 0.538], 0.121);
}
function seat(s, i, j) {
  for (let u of signs) {
    box(s, 'silver', u * 0.252, 0.052, 0, 0.072, 0.105, 0.649);
    beam(s, 'edge', [u * 0.252, 0.058, -0.19], [u * 0.252, 0.395, -0.044], 0.077, 0.092);
    box(s, 'iron', u * 0.347, 0.479, 0.002, 0.104, 0.349, 0.543);
    box(s, 'seat', u * 0.347, 0.682, 0.002, 0.125, 0.081, 0.551);
    box(s, 'led', u * 0.347, 0.552, 0.278, 0.044, 0.07, 0.023);
  }
  panel(s, 'rim', 0, 0.366, 0.045, 0.642, 0.147, 0.638, 0.032);
  panel(s, 'seat', 0, 0.472, 0.072, 0.574, 0.144, 0.547, 0.06, 0.027);
  let a = group(s, '靠背', 0, 0.407, -0.217);
  a.rotation.x = -0.163;
  panel(a, 'iron', 0, 0.431, 0, 0.628, 0.945, 0.132, 0.092, 0.035);
  panel(a, 'seat', 0, 0.452, 0.114, 0.532, 0.841, 0.166, 0.076, 0.044);
  panel(a, 'seat', 0, 0.996, 0.085, 0.492, 0.294, 0.203, 0.075, 0.041);
  for (let j of signs) box(a, 'edge', j * 0.24, 0.611, -0.081, 0.028, 0.38, 0.043);
  box(a, 'rim', 0, 0.574, -0.09, 0.341, 0.491, 0.05);
  box(a, 'silver', 0, 0.696, -0.13, 0.19, 0.036, 0.044);
  box(a, 'edge', 0, 0.353, 0.227, 0.181, 0.118, 0.048);
  box(a, 'bronze', 0, 0.356, 0.259, 0.083, 0.056, 0.032);
  for (let u of signs) {
    box(a, 'silver', u * 0.274, 0.707, 0.059, 0.048, 0.477, 0.053);
    box(a, 'rubber', u * 0.126, 0.456, 0.207, 0.055, 0.688, 0.029);
  }
  const b = part(s, 'A_Bar_' + i + '_' + j, 'seat', 0, 1.205, -0.299);
  for (let u of signs) {
    disk(b, 'edge', u * 0.267, 0, 0, 0.069, 0.137, 8);
    line(
      b,
      'iron',
      [
        [u * 0.267, 0, 0],
        [u * 0.263, 0.397, -0.139],
        [u * 0.183, 0.537, -0.11],
        [u * 0.169, 0.558, 0.083],
      ],
      0.036,
      7
    );
  }
  pipe(b, 'rubber', [-0.185, 0.556, 0.085], [0.185, 0.556, 0.085], 0.051, 9);
  move('lock', [b], (q) => (b.rotation.x = 2.035 * tween(q)));
}
