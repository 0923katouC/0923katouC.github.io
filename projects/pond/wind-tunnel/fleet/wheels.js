import * as T from '../three.mjs';
import {
  pi,
  tau,
  clamp,
  mix,
  ease,
  group,
  material,
  box,
  ball,
  axle,
  ring,
  plate,
  blade,
  pipe,
  surface,
  revolved,
  seeded,
} from '../geometry.js';
import { canvasTexture, circle, type, path } from '../livery.js';

function tyrePrint(D) {
  // Normalised radial coordinates allow each inscription to follow the sidewall.
  return canvasTexture(2048, 2048, (c, w, h) => {
    c.translate(w / 2, h / 2);
    c.scale(w / 2, h / 2);
    const rand = seeded(17 + D.year);
    const rim = D.modern ? 0.64 : 0.5;
    let g = c.createRadialGradient(0, 0, rim, 0, 0, 1);
    for (let [f, col] of [
      [0, '#111216'],
      [0.07, '#242629'],
      [0.31, '#161719'],
      [0.66, '#26262a'],
      [0.94, '#1d1e22'],
      [1, '#121315'],
    ])
      g.addColorStop(f, col);
    c.fillStyle = g;
    c.fillRect(-1, -1, 2, 2);
    function arc(r, t, col, a = 0, b = tau) {
      c.beginPath();
      c.arc(0, 0, r, a, b);
      c.strokeStyle = col;
      c.lineWidth = t;
      c.stroke();
    }
    function curvedText(word, r, start, span, size, color, stretch = 1) {
      c.save();
      c.rotate(start - span * 0.5);
      let n = word.length;
      c.rotate((span * 0.5) / n);
      for (let ch of word) {
        c.save();
        c.translate(0, -r);
        c.transform(0.001, 0, -0.00016, 0.001, 0, 0);
        if (ch !== ' ')
          type(c, ch, 0, 0, (1000 * span * r * stretch) / n, size * 1000, color, '900 100px Arial');
        c.restore();
        c.rotate(span / n);
      }
      c.restore();
    }
    const ink = D.rubber === 'yellow' ? '#ffdd35' : D.ferrari ? '#ccc8bd' : '#e8e8df';
    for (let k = 0; k < 2600; k++) {
      c.save();
      c.rotate(tau * rand());
      c.fillStyle = 'rgba(175,182,184,.086)';
      c.fillRect(-0.002, rim + 0.04 + rand() * (0.885 - rim), 0.0025, 0.015 * rand() + 0.003);
      c.restore();
    }
    for (let [r, t, col] of [
      [rim + 0.02, 0.004, '#393a41'],
      [rim + 0.063, 0.005, '#121216'],
      [rim + 0.085, 0.003, '#414146'],
      [0.756, 0.002, '#393a3d'],
      [0.905, 0.002, '#141516'],
      [0.929, 0.002, '#39393c'],
    ])
      arc(r, t, col);
    if (D.ferrari) {
      curvedText('BRIDGESTONE', 0.816, -0.27, 1.62, 0.116, ink, 0.93);
      curvedText('P O T E N Z A', 0.819, pi - 0.25, 1.52, 0.115, ink, 0.99);
      for (let k = 0; k < 2; k++) {
        c.save();
        c.rotate(pi * k + 1.29);
        c.translate(0, -0.832);
        c.scale(0.00152, 0.00114);
        type(c, 'B', 0, 0, 101, 98, '#efeee4', 'italic 900 100px Arial');
        path(c, 'M-54 -53L-61 -14L-27 -54Z', '#db171b');
        c.restore();
        curvedText('FORMULA ONE', 0.696, pi * k + 0.46, 0.47, 0.029, '#969597', 0.77);
      }
      return;
    }
    for (let k = 0; k < 2; k++) {
      c.save();
      c.rotate(k * pi - 0.26);
      curvedText('P ZERO', 0.861, 0, 0.862, 0.112, ink, 0.956);
      for (let q of [-1, 1]) {
        const a = q === 1 ? 0.529 : -1.161;
        if (!D.rb7) arc(0.853, D.modern ? 0.038 : 0.047, ink, a, a + 0.634);
        else arc(0.851, 0.005, '#292b32', a, a + 0.63);
      }
      c.save();
      c.rotate(pi / 2);
      curvedText('PIRELLI', 0.832, 0, 0.634, 0.074, ink, 0.88);
      arc(0.926, 0.026, ink, -pi / 2 - 0.3, -pi / 2 + 0.286);
      arc(0.905, 0.015, ink, -pi / 2 + 0.225, -pi / 2 + 0.296);
      arc(0.906, 0.015, ink, -pi / 2 - 0.3, -pi / 2 + 0.285);
      c.fillStyle = ink;
      c.rotate(-0.296);
      c.fillRect(0, -0.933, 0.02, 0.07);
      c.restore();
      curvedText('P ZERO  •  F1', D.modern ? 0.762 : 0.685, -0.961, 0.59, 0.027, '#858283', 0.715);
      for (let j = 0; j < 29; j++) {
        c.fillStyle = '#52545a';
        c.fillRect((j - 14) * 0.004, 0.738, 0.002, 0.013 + rand() * 0.008);
      }
      c.restore();
    }
  });
}
function sideCover(D) {
  return canvasTexture(1024, 1024, (c, w) => {
    c.translate(w / 2, w / 2);
    c.scale(w / 2, w / 2);
    circle(c, 0, 0, 1, '#191a20');
    const line = (r, col, thick) => {
      c.beginPath();
      c.arc(0, 0, r, 0, tau);
      c.lineWidth = thick;
      c.strokeStyle = col;
      c.stroke();
    };
    for (const r of [0.94, 0.92, 0.845, 0.79, 0.342, 0.285]) line(r, '#363740', 0.008);
    if (D.mcl) {
      for (let [i, col] of ['#ee3129', '#225cf1', '#05965a', '#ffcb13'].entries()) {
        c.beginPath();
        c.arc(0, 0, 0.64, (i * pi) / 2 + 0.12, ((i + 1) * pi) / 2 + 0.126);
        c.strokeStyle = col;
        c.lineWidth = 0.204;
        c.stroke();
      }
      line(0.288, '#effc22', 0.049);
      line(0.222, '#d4e421', 0.019);
    } else {
      line(0.877, '#f51930', 0.025);
      line(0.312, '#ffda10', 0.038);
      line(0.342, '#a88821', 0.012);
    }
    for (let i = 0; i < 12; i++) {
      const a = (i * tau) / 12;
      circle(c, 0.782 * Math.cos(a), 0.782 * Math.sin(a), 0.024, '#050608');
    }
    line(0.972, '#0d0f15', 0.022);
  });
}
function tyre(D, g, M, r, w) {
  const left = [
    [r - 0.034, -w + 0.009],
    [r - 0.024, -w + 0.012],
    [r - 0.014, -w + 0.018],
    [r - 0.007, -w + 0.026],
    [r - 0.003, -w + 0.036],
    [r - 0.0005, -w + 0.048],
  ];
  const profile = [...left];
  if (D.ferrari) {
    for (let k of [-1.5, -0.5, 0.5, 1.5]) {
      const z = k * (w - 0.049) * 0.476;
      for (let [t, dr] of [
        [-0.009, 0],
        [-0.0065, -0.001],
        [-0.005, -0.006],
        [-0.004, -0.007],
        [0.004, -0.007],
        [0.005, -0.006],
        [0.0065, -0.001],
        [0.009, 0],
      ])
        profile.push([r + dr, z + t]);
    }
  } else {
    profile.push([r, -w * 0.46], [r + 0.00024, 0], [r, 0.46 * w]);
    for (let f of [-0.4, 0.38]) ring(g, M.rubber, [0, 0, w * f], r - 0.0004, 0.00071, 'z', 112, 5);
  }
  profile.push(
    ...left
      .slice()
      .reverse()
      .map(([a, b]) => [a, -b])
  );
  revolved(g, M.tyre, profile, 120, 2, true);
  const rr = D.modern ? 0.23 : 0.166;
  for (let sign of [1, -1]) {
    const outer = r - 0.034,
      mid = mix(rr, outer, 0.54);
    const curve = [
      [rr - 0.002, w - 0.016],
      [rr + 0.004, w - 0.01],
      [rr + 0.009, w - 0.006],
      [rr + 0.018, w - 0.006],
      [rr + 0.025, w - 0.005],
      [mid - 0.013, w - 0.0011],
      [mid + 0.002, w],
      [outer - 0.017, w - 0.0018],
      [outer - 0.006, w - 0.005],
      [outer, w - 0.009],
    ];
    surface(
      g,
      M.wall,
      116,
      curve.length - 1,
      (u, q) => {
        const [a, d] = curve[Math.round((curve.length - 1) * q)],
          x = a * Math.cos(u * tau),
          y = a * Math.sin(u * tau);
        return [x, y, sign * d, 0.5 + (sign * x) / (2 * r), 0.5 + y / (2 * r)];
      },
      sign < 0,
      false,
      true
    );
    for (let [a, b] of [
      [rr + 0.018, w - 0.005],
      [rr + 0.012, w - 0.005],
      [outer - 0.006, w - 0.005],
    ])
      ring(g, M.rubber, [0, 0, b * sign], a, 0.00085, 'z', 86, 5);
  }
  for (let a of [0.72, 2.61, 4.59])
    for (let k of [-1, 1]) {
      let x = r * Math.cos(a),
        y = r * Math.sin(a);
      axle(
        g,
        M.black,
        [x * 0.992, y * 0.992, k * w * 0.51],
        [x * 1.0008, y * 1.0008, k * w * 0.51],
        0.0026,
        0.0021,
        8
      );
    }
}
function hub(g, M, D, r, w) {
  const rr = D.modern ? 0.23 : 0.166;
  revolved(
    g,
    M.rim,
    [
      [rr - 0.019, -w + 0.014],
      [rr - 0.004, -w + 0.007],
      [rr + 0.005, -w + 0.01],
      [rr + 0.005, w - 0.011],
      [rr - 0.002, w - 0.007],
      [rr - 0.009, w - 0.012],
      [rr - 0.015, w - 0.017],
      [rr - 0.014, w - 0.039],
      [rr - 0.016, w - 0.085],
    ],
    88
  );
  axle(g, M.black, [0, 0, -w + 0.014], [0, 0, w - 0.094], rr - 0.005, rr - 0.005, 68);
  ring(g, M.gun, [0, 0, -w + 0.009], rr - 0.005, 0.006);
  for (let t of [rr - 0.01, rr - 0.003, rr + 0.003]) ring(g, M.rim, [0, 0, w - 0.009], t, 0.0036);
  if (D.modern) {
    const radial = [
      [0.036, w - 0.028],
      [0.057, w - 0.031],
      [0.089, w - 0.027],
      [0.15, w - 0.018],
      [0.173, w - 0.012],
      [0.198, w - 0.011],
      [0.217, w - 0.013],
      [0.227, w - 0.016],
    ];
    surface(
      g,
      M.cover,
      112,
      radial.length - 1,
      (u, t) => {
        let [rad, d] = radial[Math.round(t * (radial.length - 1))],
          x = rad * Math.cos(tau * u),
          y = rad * Math.sin(tau * u);
        return [x, y, d, 0.5 + x / 0.456, 0.5 + y / 0.456];
      },
      false,
      false,
      true
    );
    ring(g, M.black, [0, 0, w - 0.014], 0.193, 0.0016);
    for (let j = 0; j < 8; j++) {
      let a = (tau * j) / 8;
      axle(
        g,
        M.black,
        [0.19 * Math.sin(a), 0.19 * Math.cos(a), w - 0.016],
        [0.19 * Math.sin(a), 0.19 * Math.cos(a), w - 0.011],
        0.0038,
        0.0036,
        8
      );
    }
  } else {
    if (D.mercedes) ring(g, M.turq, [0, 0, w - 0.004], rr + 0.002, D.w11 ? 0.006 : 0.005, 'z', 90, 8);
    if (D.rb7) ring(g, M.white, [0, 0, w - 0.003], rr, 0.0042);
    axle(g, M.disc, [0, 0, w - 0.098], [0, 0, w - 0.079], 0.138, 0.138, 68);
    for (let i = 0; i < 5; i++) ring(g, i % 2 ? M.gun : M.disc, [0, 0, w - 0.079], 0.088 + 0.011 * i, 0.002);
    for (let i = 0; i < 39; i++) {
      let a = (i * tau) / 39;
      for (let t of [0.103, 0.125]) {
        let x = t * Math.cos(a),
          y = t * Math.sin(a);
        axle(g, M.black, [x, y, w - 0.08], [x, y, w - 0.077], 0.0037, 0.0037, 6);
      }
    }
    box(g, M.gun, [0.098, 0.023, w - 0.063], [0.051, 0.132, 0.026], 0.01, [0, 0, 0.23]);
    for (let j = 0; j < D.spokes; j++) {
      let a = (tau * j) / D.spokes;
      const rpoint = (a, q, z) => [Math.cos(a) * q, Math.sin(a) * q, z];
      const u = D.rb7 ? 0.077 : D.ferrari ? -0.056 : 0.028;
      const main = [
        rpoint(a, 0.041, w - 0.047),
        rpoint(a + u, 0.086, w - 0.023),
        rpoint(a + 1.54 * u, 0.114, w - 0.016),
        rpoint(a + u, 0.153, w - 0.017),
      ];
      blade(
        g,
        M.rim,
        main,
        (q) => 0.009 + 0.005 * Math.abs(2 * q - 1),
        0.014,
        [Math.sin(a), -Math.cos(a), 0],
        9
      );
      if (D.w06 || D.w11 || D.ferrari)
        blade(
          g,
          M.rim,
          [main[1], rpoint(a - 0.075, 0.127, w - 0.018), rpoint(a - 0.124, 0.155, w - 0.023)],
          0.005,
          0.009,
          [Math.sin(a), -Math.cos(a), 0],
          7
        );
      ball(g, M.rim, main.at(-1), [0.011, 0.011, 0.014], 10);
    }
  }
  let off = w - (D.modern ? 0.027 : 0.041);
  for (let [a, b, r0, r1, mat, n] of [
    [-0.035, -0.006, 0.061, 0.059, M.gun, 36],
    [-0.006, -0.002, 0.052, 0.051, M.rim, 40],
    [-0.003, 0.002, 0.046, 0.042, M.black, 32],
    [0.001, 0.008, 0.037, 0.037, D.rb7 || D.mcl ? M.yellow : D.w11 ? M.turq : M.red, 24],
    [0.008, 0.016, 0.031, 0.03, M.rim, 12],
    [0.016, 0.022, 0.023, 0.022, M.gun, 12],
    [0.022, 0.023, 0.013, 0.013, M.gold, 14],
  ])
    axle(g, mat, [0, 0, off + a], [0, 0, off + b], r0, r1, n);
  for (let j = 0; j < 8; j++) {
    let a = (tau * j) / 8,
      x = 0.046 * Math.cos(a),
      y = 0.046 * Math.sin(a);
    axle(g, M.metal, [x, y, off - 0.003], [x, y, off + 0.001], 0.0032, 0.0032, 6);
  }
  axle(g, M.gun, [rr - 0.018, 0, w - 0.019], [rr - 0.018, 0, w - 0.002], 0.004, 0.003, 8);
}
function turningVane(parent, M, D, s) {
  const distance = D.track[0] - D.tyres[0] / 2 - 0.023;
  const point = (u, q, dy = 0) => {
    const a = mix(-0.598, 1.99, u),
      r = 0.377 + q * 0.038 - 0.017 * ease(0.68, 1, u) + dy;
    return [
      r * Math.sin(a),
      D.radius[0] + r * Math.cos(a),
      s * (distance - 0.054 * clamp(1 - q) ** 1.5 - 0.039 * ease(0.63, 1, u)),
    ];
  };
  surface(parent, M.carbon, 52, 14, (u, q) => point(u, q), s < 0);
  surface(parent, M.carbon, 52, 7, (u, q) => point(u, 1 + 0.042 * q, -0.018 * q), s < 0);
  const edge = Array.from({ length: 26 }, (_, i) => point(i / 25, 0.994, 0.0006));
  pipe(parent, D.mcl ? M.accent : M.satin, edge, 0.0036, 58, 6);
  blade(
    parent,
    M.carbon,
    [
      [0.005, 0.4, s * distance],
      [0.005, 0.601, s * distance],
      [0.017, 0.74, s * distance],
    ],
    0.042,
    0.008
  );
  for (let i = 0; i < 2; i++)
    blade(
      parent,
      M.satin,
      [
        [0.13, 0.245 + 0.019 * i, s * distance],
        [0.253, 0.216 + 0.022 * i, s * distance],
        [0.322, 0.184 + 0.026 * i, s * (distance - 0.035)],
      ],
      0.044,
      0.007,
      [0, 0, 1]
    );
}
function suspension(parent, M, D, j, s) {
  const x = j * D.base,
    r = D.radius[j],
    k = D.track[j] - D.tyres[j] * 0.5 - 0.021;
  let z = k * s;
  axle(
    parent,
    M.satin,
    [x, r, z - s * 0.036],
    [x, r, z + s * 0.034],
    D.modern ? 0.193 : 0.139,
    D.modern ? 0.219 : 0.156,
    48
  );
  ring(parent, M.gun, [x, r, z - s * 0.037], D.modern ? 0.174 : 0.124, 0.006);
  box(parent, M.satin, [x, r, z - 0.036 * s], [0.088, 0.256, 0.043], 0.014);
  const upper = r + (D.ferrari ? 0.085 : 0.114),
    lower = r - 0.099;
  for (let y of [lower, upper]) ball(parent, M.gun, [x, y, z - 0.04 * s], [0.038, 0.019, 0.018], 16);
  const arm = ([a, y0, b], [c, y1, d], A, B) => {
    const start = [x + a, y0, b * s],
      end = [x + c, y1, d * s];
    blade(parent, M.carbon, [start, end], A, B, [1, 0, 0], 12);
    ball(parent, M.satin, start, [A, B * 1.16, B * 1.44], 12);
    ball(parent, M.gun, end, [A * 0.76, B, B], 12);
  };
  if (j) {
    arm([-0.479, 0.23, 0.115], [-0.044, lower, k], 0.047, 0.014);
    arm([0.242, 0.248, 0.088], [0.021, lower, k], 0.049, 0.015);
    arm([-0.36, 0.493, 0.15], [-0.043, upper, k], 0.044, 0.013);
    arm([0.178, 0.467, 0.092], [0.032, upper, k], 0.049, 0.013);
    arm([0.223, 0.323, 0.09], [0.096, r, k], 0.04, 0.012);
    const push = D.modern || D.ferrari;
    arm([-0.242, push ? 0.452 : 0.171, 0.119], [-0.009, push ? lower : upper, k], 0.027, 0.011);
    axle(parent, M.gun, [x, r, 0.071 * s], [x, r, z], 0.021, 0.02, 20);
    for (let n = 0; n < 5; n++)
      axle(
        parent,
        M.black,
        [x, r, z - (0.105 - 0.014 * n) * s],
        [x, r, z - (0.095 - 0.014 * n) * s],
        0.026,
        0.029,
        12
      );
  } else {
    const high = D.rb7 ? 0.56 : D.ferrari ? 0.46 : D.modern ? 0.551 : 0.507,
      low = D.rb7 ? 0.407 : D.ferrari ? 0.285 : 0.315;
    arm([-0.146, low, 0.121], [-0.083, lower, k], 0.043, 0.014);
    arm([0.355, low - 0.047, 0.157], [0.042, lower, k], 0.045, 0.013);
    arm([-0.103, high, 0.124], [-0.057, upper, k], 0.047, 0.013);
    arm([D.modern ? 0.408 : 0.314, high - (D.modern ? 0.112 : 0.024), 0.165], [0.038, upper, k], 0.05, 0.014);
    arm([0.073, high - 0.068, 0.12], [0.087, r + 0.044, k], 0.052, 0.015);
    const pull = D.modern;
    arm([0.217, pull ? 0.29 : high + 0.016, 0.155], [-0.012, pull ? upper : lower, k], 0.028, 0.012);
    if (D.modern) turningVane(parent, M, D, s);
  }
  const bY = r + 0.044;
  plate(
    parent,
    M.carbon,
    [
      [x - 0.151, bY],
      [x - 0.149, bY + 0.072],
      [x - 0.058, bY + 0.081],
      [x + 0.016, bY + 0.044],
      [x + 0.016, bY - 0.028],
    ],
    [0, 0, s * k],
    0.05,
    0.004
  );
  box(parent, M.black, [x - 0.151, bY + 0.032, s * k], [0.011, 0.054, 0.039], 0.004);
  for (let i = 0; i < 3; i++) {
    const y = 0.13 + i * 0.022;
    blade(
      parent,
      M.satin,
      [
        [x - 0.07, y, s * k],
        [x + 0.045, y + 0.012, s * (k - 0.03)],
        [x + 0.125, y + 0.04, s * (k - 0.022)],
      ],
      0.033,
      0.004,
      [0, 0, 1],
      8
    );
  }
}
export function wheels(car, M, D) {
  M.wall = material('Sidewall | ' + D.rubber, 0xffffff, 0.033, 0.68, {
    map: tyrePrint(D),
    side: T.DoubleSide,
  });
  if (D.modern)
    M.cover = material('Wheel face | ' + D.name, 0xffffff, 0.32, 0.375, {
      map: sideCover(D),
      side: T.DoubleSide,
    });
  const gear = group(car, 'Suspension and brake assemblies'),
    rotors = [];
  for (let j = 0; j < 2; j++)
    for (let s of [1, -1]) {
      const g = group(car, (j ? 'Rear' : 'Front') + (s < 0 ? ' right' : ' left') + ' wheel');
      const r = D.radius[j],
        w = D.tyres[j] / 2;
      g.position.set(D.base * j, r - 0.0033, s * D.track[j]);
      if (s < 0) g.rotation.y = pi;
      tyre(D, g, M, r, w);
      hub(g, M, D, r, w);
      suspension(gear, M, D, j, s);
      rotors.push(g);
    }
  return rotors;
}
