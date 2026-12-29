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

// Four identical nacelles in their own orthonormal local frames. +X points outboard.
export const leads = [],
  rotors = [],
  nacelles = [];
export function pods() {
  let id = 0;
  for (let sz of [1, -1])
    for (let sx of [-1, 1]) {
      const tag = 'P' + ++id,
        ang = -Math.atan2(sz * 0.486, sx * 0.874);
      const p = part(root, tag + '_Outrigger', 'pod', sx * 15.94, 0, sz * 11.58, ang, [sx * 8, 0, sz * 5.5]);
      // Twin yokes and the opening around the cable tunnel
      for (let s of signs) {
        let q = group(p, '叉臂', 0, 0, 0, s < 0 ? pi : 0);
        const rail = [
          [-3.18, 1.02],
          [0.5, 1.13],
          [3.75, 1.22],
          [6.45, 1.26],
          [6.49, 2.26],
          [1.06, 2.31],
          [-3.24, 1.868],
        ];
        for (let u of [1, -1]) {
          let f = extrude(p, u === 1 ? 'tiles' : 'ivory', rail, 3.491 * u, 1.115);
          f.scale.z = s;
          for (let x of [-1.2, 0.2, 3.25])
            box(p, 'edge', x, 3.478 * u, s * (x < 1 ? 2.12 + x * 0.083 : 2.31), 0.029, 0.98, 0.025);
        }
        panel(q, 'iron', 0, -0.11, 1.854, 0.635, 6.155, 0.707, 0.135);
      }
      for (let s of signs) {
        deck(p, 'rim', -2.44, s * 3.191, 0, 2.11, 1.646, 5.574, 0.33, 0.079);
        deck(p, 'silk', -2.613, s * 3.392, 0, 1.926, 1.27, 5.595, 0.293, 0.088);
        box(p, 'edge', -2.341, 0, s * 2.472, 0.483, 5.764, 0.49);
        for (let y of [-2.22, 0, 2.22]) {
          panel(p, 'iron', -2.24, y, s * 2.403, 1.451, 0.556, 0.618, 0.093);
          disk(p, 'gold', -1.772, y, s * 2.735, 0.174, 0.156, 10);
        }
      }
      deck(p, 'rim', -2.54, 0, 0, 0.83, 6.243, 4.306, 0.212);
      deck(p, 'tiles', -1.989, 0, 0, 0.487, 5.774, 4.146, 0.143);
      // The entire engine case translates clear of the yoke before rolling.
      // The four guide sleeves and inboard vanes stay on the fixed outriggers.
      const motor = part(p, tag + '_Nacelle', 'thrust');
      const axle = part(p, tag + '_Spindle', 'thrust', 4.67, 0, 0);
      pipe(axle, 'iron', [0, 0, 0], [1, 0, 0], 1.35, 32);
      for (const s of signs) {
        pipe(axle, 'bronze', [0, s * 1.45, 0], [1, s * 1.45, 0], 0.24, 16);
        pipe(axle, 'silver', [0, 0, s * 1.51], [1, 0, s * 1.51], 0.17, 16);
      }
      for (const x of [4.1, 4.4, 4.61]) {
        pipe(motor, x === 4.4 ? 'gold' : 'rim', [x, 0, 0], [x + 0.15, 0, 0], 1.91, 36);
      }
      nacelles.push({ motor, axle, sign: sx * sz });
      // Main outer casing. The exposed curved wall sits between two panelled cheeks.
      rounded(motor, 'coal', 5.693, 0, 0, 3.986, 6.524, 3.813, 0.68, 0.086);
      cyl(motor, 'tiles', 6.142, 0.05, 0, 1.609, 6.352, 48, 2.097);
      for (let s of signs) {
        rounded(motor, 'tiles', 6.38, 0.097, s * 1.872, 3.501, 6.876, 0.868, 0.374, 0.074);
        let q = group(motor, '整流罩', 6.81, 0, s * 2.326, s < 0 ? pi : 0);
        panel(q, 'silver', 0, -1.06, 0, 0.907, 3.425, 0.054, 0.415);
        panel(q, 'edge', 0, -1.062, 0.03, 0.807, 3.313, 0.038, 0.373);
        panel(q, 'ivory', 0, -1.073, 0.059, 0.737, 3.136, 0.047, 0.325);
        panel(q, 'ivory', 0, -1.864, 0.145, 0.701, 1.475, 0.124, 0.254, 0.045);
        let f = group(q, '姿态喷嘴', 0, -1.261, 0.259);
        f.rotation.x = -0.89;
        disk(f, 'iron', 0, 0, 0, 0.386, 0.292);
        disk(f, 'silver', 0, 0, 0.164, 0.339, 0.071);
        disk(f, 'gap', 0, 0, 0.204, 0.269, 0.052);
        disk(f, 'edge', 0, 0, 0.229, 0.191, 0.037);
        vent(q, 0, 1.288, 0.026, 0.88, 0.491, 9, true);
        for (let y of [-2.717, 0.559, 2.461]) {
          box(q, 'edge', 0, y, 0.001, 3.045, 0.02, 0.024);
          for (let j of signs) bolt(q, j * 1.176, y + 0.109, 0.018, 0.043);
        }
        panel(q, 'rim', 0, 3.392, 0, 1.306, 0.278, 0.064, 0.041);
        panel(q, 'pearl', 0, 3.396, 0.046, 1.196, 0.159, 0.051, 0.041);
        face(q, 'code', 0, 0.793, 0.041, 0.62, 0.235);
        for (let y of [2.401, -3.012]) for (let j of signs) bolt(q, j * 0.537, y, 0.026);
      }
      for (let y of [-3.589, 3.583]) {
        rounded(motor, y < 0 ? 'armor' : 'tiles', 6.083, y, 0, 4.363, 1.211, 4.633, 0.51, 0.13);
        rounded(motor, 'edge', 6.083, y > 0 ? 3.065 : -3.064, 0, 4.368, 0.047, 4.647, 0.508, 0.012);
      }
      const tip = group(motor, '外端', 8.121, 1.433, 0, pi / 2);
      panel(tip, 'rim', 0, 0.209, 0, 1.197, 2.262, 0.308, 0.13);
      panel(tip, 'silk', 0, 0.116, 0.152, 1.079, 1.961, 0.211, 0.122, 0.063);
      vent(tip, 0, 0.929, 0.298, 1.024, 0.364, 8, true);
      for (let x of signs) {
        for (let y of [-0.614, 0.622]) bolt(tip, x * 0.414, y, 0.306, 0.049, 'iron');
      }
      panel(tip, 'silver', 0, -0.564, 0.259, 0.98, 0.183, 0.063, 0.039);
      for (let s of signs) {
        const a = part(motor, tag + '_Spoiler' + s, 'brake', 8.14, -1.342, 1.773 * s);
        panel(a, 'iron', 0, 1.284, 0, 0.187, 2.665, 0.856, 0.067);
        deck(a, 'ivory', 0.115, 1.316, 0, 0.211, 2.704, 0.977, 0.081, 0.041);
        deck(a, 'silk', 0.115, 1.916, 0, 0.218, 0.058, 0.981, 0.082);
        for (let j of signs) bolt(a, 0.204, 2.313, j * 0.311, 0.044);
        box(a, 'gold', -0.127, 1.961, 0, 0.179, 0.231, 0.331);
        pipe(motor, 'edge', [8.14, -1.321, s * 1.766 - 0.48], [8.14, -1.321, s * 1.766 + 0.48], 0.129, 14);
        move('brake', [a], (v) => (a.rotation.z = -tween(v) * 25 * rad));
        actuator(
          motor,
          'brake',
          tag + '_FlapAct' + s,
          [7.467, 0.374, s * 1.771],
          a,
          [-0.11, 1.953, 0],
          0.072,
          0.532,
          0.525,
          'gold'
        );
      }
      // Tangential service drum and its end bearings on the side facing the cabin windows
      let t = group(p, '伺服鼓', 3.424, 0, 1.474 * sx * sz, sx * sz < 0 ? pi : 0);
      cyl(t, 'rim', 0, 0, 0, 0.674, 5.322, 20);
      cyl(t, 'tiles', 0, 0, 0, 0.717, 3.075, 24);
      for (let k of signs) {
        cyl(t, 'silver', 0, k * 1.591, 0, 0.747, 0.152, 24);
        cyl(t, 'rim', 0, k * 1.798, 0, 0.77, 0.235, 24);
        cyl(t, 'gold', 0, k * 2.276, 0, 0.542, 0.138, 20);
      }
      for (let q of [-1, 0, 1]) for (let x of signs) bolt(t, x * 0.329, q * 1.21, 0.64, 0.05);
      face(t, 'code', 0, 0, 0.734, 0.64, 0.237);
      guide(p, tag);
      engines(motor, tag, p);
    }
}
function guide(p, tag) {
  const c = part(p, tag + '_Guide', 'guide', 0, 0, 0, 0, [0, 5.3, 0]);
  leads.push(c);
  const a = 0.377,
    span = 2 * pi - 2 * a;
  // Slotted guide sleeve with a free bore along Y
  for (let [h, y, r, R, k] of [
    [8.36, 0.04, 1.087, 1.421, 'rim'],
    [0.56, -3.812, 1.074, 1.507, 'iron'],
    [3.76, 6.043, 1.051, 1.581, 'coal'],
    [1.161, 5.512, 1.04, 1.629, 'rim'],
    [0.405, 7.962, 1.019, 1.59, 'iron'],
    [0.192, 8.228, 0.966, 1.514, 'edge'],
    [0.084, 8.35, 0.939, 1.37, 'silver'],
    [0.065, 8.405, 0.908, 1.165, 'iron'],
    [0.154, 4.192, 1.069, 1.701, 'iron'],
  ])
    ring(c, k, 0, y, 0, r, R, h, 36, a, span);
  for (let y of [4.382, 6.089, 7.945]) ring(c, 'rim', 0, y, 0, 1.486, 1.628, 0.047, 32, a, span);
  for (let y of [5.384, 6.829]) {
    for (let a of [-1.234, 1.234, 2.773, -2.773]) {
      let g = group(c, '检修扣', 1.541 * Math.sin(a), y, 1.541 * Math.cos(a), a);
      panel(g, 'iron', 0, 0, 0.013, 0.352, 0.603, 0.132, 0.035);
      for (let s of signs) bolt(g, 0, s * 0.176, 0.095, 0.052, 'silver');
    }
  }
  for (let i = 0; i < 16; i++) {
    let ang = a + 0.121 + (i * (span - 0.243)) / 15;
    bolt(c, Math.cos(ang) * 1.296, 8.406, Math.sin(ang) * 1.296, 0.059, 'gold', 'y');
  }
  for (let y of [3.633, 1.772, -1.778, -3.529]) ring(c, 'bronze', 0, y, 0, 1.05, 1.469, 0.263, 24, a, span);
  // Lateral roller jaws, axle blocks and trussed tie rods
  for (let s of signs) {
    let g = group(c, '夹持器');
    g.scale.z = s;
    for (let y of [-1.793, 1.773]) {
      hose(
        g,
        'rubber',
        [
          [0.79, y - 0.136, 1.748],
          [1.49, y - 0.358, 1.933],
          [2.384, y - 0.41, 1.87],
          [3.392, y - 0.166, 1.885],
        ],
        0.059
      );
      for (let x of [0.756, 3.433]) box(g, 'iron', x, y - 0.178, 1.913, 0.181, 0.185, 0.222);
      box(g, 'bronze', 0.077, y, 1.73, 1.417, 0.921, 0.684);
      box(g, 'gold', 0.118, y + 0.044, 2.069, 1.242, 0.734, 0.193);
      disk(g, 'rim', 0.119, y, 2.194, 0.187, 0.151, 14);
      disk(g, 'rod', 0.119, y, 2.293, 0.109, 0.084, 8);
      for (let f of signs) {
        beam(g, 'gold', [0.49, y + f * 0.297, 1.974], [3.77, y, 1.884], 0.219, 0.28);
        beam(g, 'gold', [-0.487, y + f * 0.235, 1.972], [-2.547, y + f * 0.39, 2.315], 0.214, 0.264);
      }
      beam(g, 'bronze', [0.625, y * 0.562, 1.837], [3.85, y * 0.983, 1.771], 0.133, 0.128);
      box(g, 'iron', 3.81, y, 1.804, 0.582, 0.687, 0.683);
      for (let x of [0.504, 3.799]) disk(g, 'silver', x, y, 2.179, 0.107, 0.173, 8);
    }
    box(g, 'gold', 3.939, 0, 1.871, 0.193, 3.51, 0.254);
    for (let x of [1.172, 3.166]) {
      cyl(g, 'iron', x, 0, 1.224, 0.287, 4.903, 12);
      for (let i of signs) cyl(g, 'silver', x, i * 2.142, 1.224, 0.37, 0.381, 16);
    }
    let pts = [
      [0.446, 5.732, 1.592],
      [2.931, 4.262, 1.716],
      [3.224, 4.227, 1.706],
    ];
    beam(g, 'gold', pts[0], pts[1], 0.326, 0.317);
    beam(g, 'bronze', [0.429, 5.605, 1.68], [2.933, 4.182, 1.792], 0.07, 0.108);
    beam(g, 'gold', [-0.694, 7.646, 1.372], [-2.392, 4.068, 2.077], 0.377, 0.26);
    for (let q of [pts[0], pts[1], [-0.694, 7.646, 1.372], [-2.392, 4.068, 2.077]]) {
      box(g, 'gold', ...q, 0.554, 0.423, 0.411);
      disk(g, 'iron', q[0], q[1], q[2] + 0.214, 0.127, 0.082, 10);
    }
    for (let i = 0; i < 3; i++) box(g, 'edge', -0.81, 6.592 + 0.253 * i, 1.281, 0.773, 0.094, 0.145);
  }
  for (let y of [2.511, -2.417]) {
    for (let j of [-1, 0, 1]) {
      let g = group(c, '滚轮', 0, y, 0, pi + j * 1.874);
      box(g, 'iron', 0.92, 0, 0, 0.391, 1.101, 0.866);
      cyl(g, 'bronze', 0.788, 0, 0, 0.286, 0.647, 18, 0.286, pi / 2);
    }
  }
}
function engines(p, tag, arm) {
  const e = part(p, tag + '_Turbine', 'thrust', 6.073, 0, 0, 0, [2.6, 1.25, 0]);
  rounded(e, 'rubber', 0, 4.353, 0, 3.813, 0.398, 3.916, 0.492, 0.085);
  rounded(e, 'rim', 0, 4.536, 0, 3.641, 0.131, 3.757, 0.451, 0.056);
  const R = 1.588;
  cyl(e, 'gap', 0, 4.61, 0, R, 0.088, 48);
  torus(e, 'edge', 0, 4.662, 0, 1.602, 0.052, 48);
  const rotor = part(e, tag + '_Rotor', 'thrust', 0, 4.642, 0);
  rotors.push(rotor);
  for (let i = 0; i < 26; i++) {
    let f = group(rotor, '扇叶', 0, 0, 0, (2 * pi * i) / 26);
    const blade = extrude(
      f,
      'iron',
      [
        [0.67, -0.061],
        [1.504, -0.37],
        [1.549, -0.172],
        [0.671, 0.109],
      ],
      0,
      0.059
    );
    blade.rotation.x = 0.194;
  }
  ring(e, 'silver', 0, 4.701, 0, 0.656, 0.762, 0.172, 36);
  cyl(e, 'coal', 0, 4.692, 0, 0.647, 0.109, 32);
  torus(e, 'iron', 0, 4.769, 0, 0.483, 0.035);
  cyl(e, 'rim', 0, 4.748, 0, 0.241, 0.089, 20);
  for (let i of signs) {
    for (let a of [1.104, -1.104]) {
      box(e, 'gold', 1.842 * i, 4.436, a, 0.282, 0.411, 0.327);
      pipe(e, 'rod', [1.822 * i, 4.477, a - 0.186], [1.822 * i, 4.477, a + 0.186], 0.079);
    }
  }
  let pts = oct(3.968, 4.121, 0.315).map(([x, z]) => [x, 4.581, z]);
  line(e, 'gold', [...pts, pts[0]], 0.041);
  let shield = group(e, '上导流板', -2.152, 4.21, 0, pi / 2);
  panel(shield, 'gold', 0, 0.836, 0, 3.828, 1.913, 0.177, 0.311, 0.057);
  panel(shield, 'bronze', 0, 0.879, 0.099, 3.61, 1.557, 0.105, 0.182);
  for (let j = -3; j <= 3; j++) box(shield, 'gold', j * 0.449, 0.72, 0.206, 0.059, 1.349, 0.127);
  for (let s of signs) box(shield, 'iron', s * 1.589, 0.002, 0, 0.324, 0.403, 0.634);
  // Paired bells have open lips, separate throats and cooling ribs
  for (let i of signs) {
    let n = group(e, '喷口', -i * 0.998 - 0.122, -4.116, 0);
    cyl(n, 'rim', 0, -0.057, 0, 0.997, 0.293, 32);
    cyl(n, 'iron', 0, -0.344, 0, 0.966, 0.49, 36, 0.721, 0, 0, 0, true);
    cyl(n, 'coal', 0, -0.343, 0, 0.716, 0.467, 36, 0.891, pi, 0, 0, true);
    for (let y of [-0.208, -0.441, -0.588])
      torus(n, y < -0.55 ? 'edge' : 'rim', 0, y, 0, 0.647 - y * 0.542, 0.064, 32);
    cyl(n, 'gap', 0, -0.199, 0, 0.745, 0.064, 28);
    for (let j = 0; j < 18; j++) {
      let q = group(n, '肋', 0, 0, 0, (j * pi) / 9);
      beam(q, 'rim', [0.792, -0.15, 0], [0.995, -0.574, 0], 0.046, 0.041);
    }
    const flame = part(e, tag + '_Ignition' + i, 'thrust', -i * 0.998 - 0.122, -4.331, 0);
    cyl(flame, 'plasma', 0, -0.147, 0, 0.829, 0.303, 28, 0.681);
    cyl(flame, 'hot', 0, -0.409, 0, 0.597, 0.277, 28, 0.792);
    cyl(flame, 'plasma', 0, -0.658, 0, 0.366, 0.231, 28, 0.58);
    move('burn', [flame], (v) => flame.scale.setScalar(0.0001 + 0.9999 * tween(v)));
  }
  // Lower curved vane. Held vertical in the illustrated states.
  const f = part(arm, tag + '_Vane', 'pod', 2.099, -4.014, 0, 0, [0, -2.18, 0]);
  for (let i = -3; i <= 3; i++) {
    const a = group(f, '筋板', 0.047 * i * i, 0, 0.623 * i, 0.129 * i);
    panel(a, 'gold', 0, -3.091, 0, 0.207, 6.221, 0.157, 0.038);
    box(a, 'bronze', -0.093, -3.166, 0, 0.17, 6.198, 0.635);
    for (let h of [-1.313, -5.213]) box(a, 'gold', 0.027, h, 0, 0.18, 0.149, 0.628);
  }
  for (let j of signs) {
    box(f, 'gold', 0.308, -0.412, j * 1.821, 0.473, 0.842, 0.476);
    disk(f, 'iron', 0.308, -0.412, j * 1.821, 0.181, 0.562);
    const A = [4.45, -0.089, 1.818 * j],
      B = [0.503, -4.159, 1.818 * j],
      C = V(A).lerp(V(B), 0.633).toArray();
    pipe(f, 'gold', A, C, 0.132);
    pipe(f, 'rod', C, B, 0.088);
    pipe(f, 'iron', V(A).lerp(V(B), 0.594).toArray(), C, 0.171);
    disk(f, 'rim', ...B, 0.198, 0.407);
  }
}
