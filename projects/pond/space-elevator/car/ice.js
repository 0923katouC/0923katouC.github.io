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

// Re-entry mechanism. Deployment follows the three short studies published with the final plate.
export function ice() {
  const mount = part(root, 'I00_Mount', 'ice', 0, -6.45, 0, 0, [0, -6.52, 0]);
  let rim = oct(14.29, 13.89, 3.676);
  cyl(mount, 'silk', 0, -0.226, 0, 3.41, 0.461, 16);
  cyl(mount, 'edge', 0, -0.539, 0, 3.173, 0.253, 16);
  for (let i = 0; i < 8; i++) {
    let a = rim[i],
      b = rim[(i + 1) % 8],
      A = [a[0], -0.336, a[1]],
      B = [b[0], -0.336, b[1]];
    beam(mount, 'ivory', A, B, 0.541, 0.527);
    for (let f of [0.13, 0.53]) {
      let v = V(A).lerp(V(B), f),
        u = v.clone().multiplyScalar(0.444);
      u.y = -0.336;
      beam(mount, 'silk', u.toArray(), v.toArray(), 0.762, 0.59);
      beam(mount, 'iron', [u.x, -0.65, u.z], [v.x, -0.65, v.z], 0.203, 0.115);
      cyl(mount, 'edge', v.x, -0.607, v.z, 0.233, 0.259, 10);
      cyl(mount, 'silver', v.x, -0.781, v.z, 0.131, 0.131, 8);
    }
  }
  const mid = part(mount, 'I01_CoolingTruss', 'ice', 0, -2.465, 0);
  let outer = oct(24.316, 18.676, 5.751),
    inner = oct(16.76, 11.125, 3.637);
  for (let j = 0; j < 8; j++) {
    let a = outer[j],
      b = outer[(j + 1) % 8],
      c = inner[j],
      d = inner[(j + 1) % 8];
    const v = (q, y) => [q[0], y, q[1]],
      cv = (a, b, f) => [mix(a[0], b[0], f), mix(a[1], b[1], f)];
    for (let s of signs) {
      beam(mid, 'rim', v(a, s * 0.534), v(b, s * 0.534), 0.367, 0.358);
      beam(mid, 'iron', v(c, s * 0.367), v(d, s * 0.367), 0.235, 0.211);
      beam(mid, 'iron', v(a, s * 0.534), v(c, s * 0.367), 0.353, 0.213);
      beam(mid, 'rim', v(a, s * 0.534), v(d, s * 0.367), 0.203, 0.176);
    }
    let sh = group(
      mid,
      '玄武隔热段',
      (a[0] + b[0]) / 2,
      0,
      (a[1] + b[1]) / 2,
      -Math.atan2(b[1] - a[1], b[0] - a[0])
    );
    let len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    panel(sh, 'armor', 0, 0, 0, len - 0.023, 1.563, 0.578, 0.18, 0.102);
    sh.rotation.order = 'YXZ';
    sh.rotation.x = -0.18;
    for (let s of signs) {
      box(sh, 'edge', 0, s * 0.581, 0.295, len - 0.621, 0.06, 0.076);
      box(sh, 'gold', s * (len / 2 - 0.441), 0, 0.321, 0.106, 0.968, 0.121);
    }
    for (let i = 0; i < 7; i++) {
      let e = cv(a, b, i / 7),
        f = cv(a, b, (i + 1) / 7);
      beam(mid, 'iron', v(e, -0.604), v(f, 0.577), 0.147);
      let g = cv(c, d, i / 7);
      if (i % 2 === 0) beam(mid, 'edge', v(g, 0.358), v(e, -0.5), 0.131, 0.17);
    }
  }
  deck(mid, 'iron', 0, 0, 0, 7.014, 0.416, 5.64, 0.849);
  for (let s of signs) {
    for (let x of [2.87, 6.41]) {
      beam(mid, 'iron', [s * x, 0, -7.78], [s * x, 0, 7.78], 0.406, 0.482);
      for (let a of signs) beam(mid, 'rim', [0, 0, 0], [s * x, 0, a * 7.31], 0.305, 0.286);
    }
    for (let t of [1.984, 4.712]) {
      beam(mid, 'rim', [-10.83, 0, t * s], [10.83, 0, t * s], 0.644, 0.539);
      for (let x of [-7.2, 7.2]) {
        box(mid, 'edge', x, 0, t * s, 1.16, 0.783, 0.639);
        box(mid, 'bronze', x, -0.418, t * s, 0.373, 0.182, 0.626);
      }
    }
  }
  // Timing in seconds on the 3 s guide clip. The mount drops as the wings spread.
  move('ice', [mid], (v) => (mid.position.y = -2.465 - 1.035 * tween(3 * v, 0.19, 1.44)));
  for (let i of signs)
    for (let s of signs)
      for (let z of [2.382, 3.461]) {
        const x = i * 2.542;
        actuator(
          mount,
          'ice',
          'I01_Lift' + [i, s, z].join('_'),
          [x, -0.638, z * s],
          mid,
          [i * 5.685, 0.416, z * s],
          0.225,
          2.152,
          2.096,
          'iron'
        );
      }
  for (let j = 0; j < 4; j++) wing(mid, j);
  const center = part(mid, 'I06_MidFrame', 'ice', 0, -2.351, 0);
  deck(center, 'iron', 0, 0, 0, 5.965, 0.297, 9.861, 0.912);
  for (let s of signs) {
    box(center, 'silk', s * 2.744, -0.021, 0, 0.45, 0.814, 8.658);
    box(center, 'edge', s * 2.747, -0.469, 0, 0.171, 0.116, 7.778);
    box(center, 'rim', 0, 0, s * 4.53, 5.256, 0.684, 0.675);
    for (let i = 0; i < 6; i++) {
      beam(
        center,
        'edge',
        [s * 2.463, -0.302, -4.089 + 1.361 * i],
        [0, -0.311, -2.728 + 1.361 * i],
        0.12,
        0.164
      );
      beam(
        center,
        'rim',
        [s * 2.463, -0.294, -2.728 + 1.361 * i],
        [0, -0.294, -4.089 + 1.361 * i],
        0.086,
        0.126
      );
    }
    for (let x of signs) {
      box(center, 'gold', x * 2.731, -0.013, s * 3.366, 0.596, 0.924, 0.347);
      cyl(center, 'edge', x * 2.732, -0.568, s * 3.367, 0.132, 0.21, 12);
    }
  }
  move('ice', [center], (v) => (center.position.y = -2.351 - 1.139 * tween(3 * v, 0.294, 1.44)));
  for (let i of signs)
    for (let s of signs)
      actuator(
        mid,
        'ice',
        'I06_Strut' + i + '_' + s,
        [i * 2.191, -0.234, s * 2.235],
        center,
        [i * 1.87, 0.237, s * 4.13],
        0.194,
        1.927,
        1.866
      );
  for (let s of signs) {
    const cradle = part(center, 'I06_Bracket' + s, 'ice', 0, -0.513, s * 4.642, (-s * pi) / 2);
    brakeMesh(cradle, 'I06_Grid' + s, 0, 2.084, 4.751, 161);
  }
}
function brakeMesh(parent, name, x, L, W, angle) {
  const brake = part(parent, name, 'ice', x, -0.601, 0);
  // Hinge is tangent to the wing. Mesh stows inboard along -X.
  for (let j of signs) {
    box(brake, 'silk', -L * 0.5, 0, j * (W * 0.5 - 0.05), L, 0.16, 0.101);
    box(brake, 'silk', j < 0 ? -L : 0, 0, 0, 0.112, 0.159, W);
    pipe(brake, 'silver', [0, 0, j * W * 0.49], [0, 0, j * W * 0.26], 0.147, 12);
    box(parent, 'silver', x, -0.413, j * W * 0.435, 0.579, 0.598, 0.237);
  }
  for (let f of signs)
    for (let u = -W / 2 - L; u < W / 2; u += 0.315) {
      let a = Math.max(0, -W / 2 - u),
        b = Math.min(L, W / 2 - u);
      if (b - a > 0.03) beam(brake, 'silk', [-a, 0, f * (u + a)], [-b, 0, f * (u + b)], 0.039, 0.093);
    }
  for (let x of [0.333, 0.666]) box(brake, 'silver', -L * x, 0, 0, 0.07, 0.17, W);
  move('ice', [brake], (q) => (brake.rotation.z = angle * rad * tween(q * 3, 1.018, 2.381)));
}
function wing(mid, j) {
  const code = 'I0' + (j + 2),
    isSide = j % 2 === 0,
    L = isSide ? 7.01 : 5.885,
    W = isSide ? 12.343 : 13.804;
  const anchor = part(mid, code + '_Rails', 'ice', 0, 0, 0, (j * pi) / 2);
  const x0 = isSide ? 7.497 : 5.322,
    drop = isSide ? 1.736 : 2.239,
    stride = isSide ? 2.21 : 2.034;
  const f = part(anchor, code + '_Wing', 'ice', x0, -drop, 0);
  deck(f, 'rim', L * 0.478, -0.012, 0, L * 0.917, 0.613, 1.733, 0.257, 0.081);
  for (let s of signs) {
    const g = group(f, '半翼');
    g.scale.z = s;
    let a = W / 2,
      pts = [
        [0.073, 2.866],
        [L, 2.866],
        [L, a - 1.246],
        [L - 1.51, a],
        [0.839, a],
        [0.073, a - 0.684],
      ];
    for (let n = 0; n < pts.length; n++)
      for (let k of signs) {
        let [x, z] = pts[n],
          [x1, z1] = pts[(n + 1) % pts.length];
        beam(g, 'rim', [x, k * 0.317, z], [x1, k * 0.317, z1], 0.206, 0.211);
      }
    for (let n = 0; n < 6; n++) {
      let x = 0.214 + (n * (L - 1.662)) / 5,
        y = 0.214 + ((n + 1) * (L - 1.662)) / 5;
      let b = 2.899,
        c = a - 0.1;
      box(g, 'iron', x, 0, (b + c) / 2, 0.129, 0.619, c - b);
      if (n < 5) {
        beam(g, 'edge', [x, 0, b], [y, 0, c], 0.124, 0.266);
        beam(g, 'iron', [x, 0, c], [y, 0, b], 0.112, 0.201);
      }
    }
    for (let x of [0.292, L - 1.45, L - 0.337]) box(g, 'rim', x, -0.018, 3.705, 0.171, 0.74, 1.756);
    for (let z of [3.33, 4.166, 4.957]) box(g, 'iron', L * 0.481, 0.01, z, L * 0.905, 0.137, 0.113);
    deck(g, 'silk', L * 0.498, 0.045, 2.616, L + 0.136, 0.922, 0.536, 0.107, 0.064);
    deck(g, 'edge', L * 0.448, 0.036, 2.616, L * 0.61, 0.939, 0.292, 0.084);
    for (let x of [0.358, L - 0.313]) deck(g, 'gold', x, 0, 2.616, 0.299, 0.998, 0.591, 0.062);
    box(g, 'edge', L * 0.5, -0.055, 1.51, L - 0.629, 0.494, 0.242);
    for (let i = 0; i < 4; i++) {
      beam(
        g,
        'iron',
        [0.418 + (i * (L - 1.1)) / 4, -0.114, 0.777],
        [0.984 + (i * (L - 1.1)) / 4, -0.114, 2.41],
        0.11,
        0.142
      );
    }
    for (let x of [0.432, L - 0.461]) pipe(g, 'rod', [x, 0, 0.16], [x, 0, 2.896], 0.133);
    pipe(g, 'gold', [0.441, 0.24, 1.222], [L - 0.729, 0.24, 1.222], 0.052);
    box(g, 'rim', L - 0.313, 0, 1.248, 0.527, 0.846, 2.623);
  }
  move('ice', [f], (q) => {
    const t = q * 3,
      d = tween(t, 0.15, 1.174);
    f.position.set(x0 + stride * d, -drop - (isSide ? 2.046 : 1.497) * d, 0);
    f.rotation.z = (isSide ? 33 : 31) * rad * tween(t, 0.304, 1.216);
  });
  for (let s of signs) {
    let a = x0 - 2.46;
    for (let u of [1.435, 2.123]) {
      let z = s * u;
      box(anchor, 'iron', a, -0.292, z, 0.71, 0.784, 0.446);
      actuator(
        anchor,
        'ice',
        code + '_Ram' + s + '_' + u,
        [a, -0.459, z],
        f,
        [0.55, 0.308, z],
        0.163,
        2.942,
        2.942,
        'iron'
      );
    }
  }
  brakeMesh(f, code + '_Grid', L - 0.11, 2.37, 4.721, 134);
}
