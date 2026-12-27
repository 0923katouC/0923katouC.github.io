import {
  pi,
  tau,
  mix,
  clamp,
  ease,
  pow,
  v,
  group,
  mesh,
  material,
  box,
  ball,
  axle,
  ring,
  pipe,
  plate,
  surface,
  shell,
  blade,
  stations,
  seeded,
} from './geometry.js';

function nose(car, M) {
  let g = group(car, 'Nose cone | monocoque and pitot tubes');
  const profile = [
    [-1.164, 0.218, 0.181, 0.052, 0.71],
    [-1.157, 0.231, 0.173, 0.066, 0.61],
    [-1.12, 0.254, 0.17, 0.084, 0.58],
    [-1.016, 0.296, 0.174, 0.102, 0.61],
    [-0.858, 0.359, 0.193, 0.113, 0.61],
    [-0.69, 0.414, 0.224, 0.118, 0.54],
    [-0.481, 0.477, 0.25, 0.124, 0.52],
    [-0.271, 0.532, 0.28, 0.132, 0.52],
    [-0.048, 0.578, 0.288, 0.143, 0.55],
    [0.152, 0.618, 0.272, 0.166, 0.58],
    [0.39, 0.647, 0.238, 0.194, 0.55],
    [0.565, 0.658, 0.202, 0.213, 0.52],
    [0.716, 0.663, 0.183, 0.227, 0.51],
    [0.922, 0.67, 0.15, 0.251, 0.51],
    [1.056, 0.668, 0.141, 0.279, 0.518],
  ];
  const shape = stations(profile);
  // Keep the parting line on the side of the survival cell, below the decals.
  function section(x, t) {
    const [, hi, lo, w, e] = shape(x);
    const mid = mix(lo, hi, 0.42 + 0.286 * ease(-0.851, 0.54, x));
    return [x, mid + (Math.cos(t) > 0 ? hi - mid : mid - lo) * pow(Math.cos(t), e), w * pow(Math.sin(t), e)];
  }
  surface(g, M.red, 112, 58, (u, t) => section(mix(-1.164, 1.056, u), mix(-pi / 2, pi / 2, t)));
  surface(g, M.carbon, 96, 40, (u, t) => section(mix(-1.164, 1.056, u), mix(pi / 2, pi * 1.5, t)));
  for (const [x, mat] of [
    [-1.164, M.red],
    [1.056, M.black],
  ]) {
    surface(
      g,
      mat,
      2,
      56,
      (u, t) => {
        let [, h, l] = shape(x),
          [, y, z] = section(x, t * tau);
        return [x, mix((h + l) * 0.5, y, u), u * z];
      },
      x > 0,
      true
    );
  }
  const top = (x, z, offset = 0.001) => {
    let [, h, l, w, e] = shape(x),
      t = Math.asin(pow(clamp(z / w, -0.99999, 0.99999), 1 / e));
    return [x, section(x, t)[1] + offset, z];
  };
  const side = (x, y, s, d = 0.001) => {
    let [, h, l, w, e] = shape(x),
      mid = mix(l, h, 0.42 + 0.286 * ease(-0.851, 0.54, x));
    let t = Math.acos(pow(clamp((y - mid) / (y > mid ? h - mid : mid - l), -1, 1), 1 / e));
    return [x, y, s * (section(x, t)[2] + d)];
  };
  for (let [key, x, width, len] of [
    ['crest', -1.114, 0.032, 0.04],
    ['uni2', -0.899, 0.181, 0.124],
    ['genesys', -0.778, 0.151, 0.025],
    ['pirelli', -0.719, 0.185, 0.044],
    ['whoop', -0.641, 0.181, 0.029],
    ['bing', -0.566, 0.172, 0.04],
    ['ibm', -0.46, 0.168, 0.072],
    ['shell', -0.268, 0.204, 0.213],
    ['16', -0.008, 0.247, 0.169],
    ['ZYN', 0.19, 0.259, 0.093],
    ['ib', 0.36, 0.274, 0.042],
  ])
    M.mark(g, key, (u, t) => top(x + (t - 0.5) * len, (u - 0.5) * width, 0.0017), 30, 14);
  for (let s of [1, -1]) {
    for (let [key, x, y, w, h] of [
      ['crest', 0.87, 0.594, 0.053, 0.068],
      ['richard', 0.622, 0.579, 0.327, 0.029],
      ['uni', -0.618, 0.335, 0.275, 0.064],
      ['silver', 0.657, 0.466, 0.158, 0.069],
    ])
      M.mark(
        g,
        key,
        (u, t) => {
          let X = x + s * (u - 0.5) * w;
          return side(X, y + (t - 0.5) * h + (X - x) * (x < 0 ? 0.296 : 0.036), s, 0.0018);
        },
        28,
        12
      );
  }
  // Nested pinstripes at the front of the cockpit.
  for (let [a, w, mat, d] of [
    [0.577, 0.974, M.white, 0.0009],
    [0.588, 0.916, M.red, 0.0018],
    [0.606, 0.86, M.white, 0.0027],
  ]) {
    surface(g, mat, 29, 42, (u, t) => {
      let q = 2 * t - 1,
        front = a + 0.025 * q * q + 0.16 * Math.pow(Math.abs(q), 6);
      let x = mix(front, 1.059, u);
      return top(x, q * w * (0.161 + 0.092 * ease(0.6, 0.972, x)), d);
    });
  }
  M.mark(g, 'peroniB', (u, t) => top(0.743 + (t - 0.5) * 0.141, (u - 0.5) * 0.26, 0.004), 26, 14);
  for (const x of [-0.818, -0.136, 0.096, 0.447, 0.572]) {
    let pts = [];
    for (let i = 0; i <= 44; i++) {
      let t = mix(-1.61, 1.61, i / 44);
      pts.push(section(x, t));
    }
    pipe(g, M.gun, pts, 0.00069, 48, 4);
  }
  for (let x of [-0.148, 0.123, 0.541])
    for (let s of [1, -1]) {
      let p = top(x, shape(x)[3] * 0.72 * s);
      ball(g, M.gun, p, [0.0046, 0.0019, 0.0046], 10);
    }
  for (let s of [-1, 1]) {
    const base = top(-0.128, 0.024 * s);
    pipe(
      g,
      M.gun,
      [base, [-0.131, 0.637, 0.021 * s], [-0.126, 0.67, 0.014 * s], [-0.125, 0.696, 0.003 * s]],
      0.0023,
      15,
      5
    );
  }
  axle(g, M.gun, [-0.125, 0.69, 0], [-0.125, 0.776, 0], 0.0024, 0.0016, 8);
  for (let y of [0.723, 0.771]) axle(g, M.metal, [-0.202, y + 0.004, 0], [-0.125, y, 0], 0.0015, 0.0026, 8);
  ball(g, M.black, top(0.476, 0), [0.021, 0.009, 0.018]);
  axle(g, M.satin, top(0.476, 0), [0.464, 0.836, 0], 0.0031, 0.0009, 8);
  ball(g, M.metal, top(0.545, 0), [0.011, 0.004, 0.009], 14);
  return { top, side };
}

function sidepods(car, M) {
  // Stations measured along the side view. Width, crown, outer shoulder, widest point,
  // underside and the returning undercut are all independent controls.
  const profile = stations([
    [0.925, 0.578, 0.636, 0.639, 0.579, 0.392, 0.299],
    [0.974, 0.615, 0.649, 0.645, 0.568, 0.371, 0.283],
    [1.086, 0.661, 0.654, 0.65, 0.553, 0.344, 0.267],
    [1.235, 0.694, 0.651, 0.642, 0.521, 0.297, 0.249],
    [1.434, 0.712, 0.641, 0.62, 0.483, 0.265, 0.235],
    [1.716, 0.714, 0.637, 0.595, 0.441, 0.245, 0.223],
    [1.957, 0.693, 0.636, 0.574, 0.411, 0.235, 0.217],
    [2.14, 0.662, 0.638, 0.551, 0.393, 0.23, 0.202],
    [2.338, 0.606, 0.637, 0.535, 0.386, 0.228, 0.19],
    [2.51, 0.536, 0.621, 0.534, 0.4, 0.235, 0.173],
    [2.646, 0.46, 0.603, 0.539, 0.446, 0.277, 0.169],
    [2.78, 0.364, 0.6, 0.552, 0.477, 0.36, 0.148],
    [2.895, 0.317, 0.608, 0.563, 0.5, 0.426, 0.136],
    [3.096, 0.306, 0.617, 0.571, 0.512, 0.442, 0.09],
    [3.345, 0.294, 0.613, 0.565, 0.51, 0.43, 0.04],
  ]);
  function cubic(points, t) {
    let j = clamp(Math.floor(t), 0, points.length - 2),
      f = t - j;
    let a = points[Math.max(0, j - 1)],
      b = points[j],
      c = points[j + 1],
      d = points[Math.min(j + 2, points.length - 1)];
    return b.map(
      (q, i) =>
        q +
        0.5 *
          f *
          (c[i] - a[i] + f * (2 * a[i] - 5 * q + 4 * c[i] - d[i] + f * (3 * (q - c[i]) + d[i] - a[i])))
    );
  }
  for (let s of [-1, 1]) {
    let g = group(car, 'Sidepod | ' + (s > 0 ? 'left' : 'right') + ' intake, undercut and coke bottle');
    function shape(x, t, extra = 0) {
      let [, w, h, l, y, b, z] = profile(x),
        a = ease(2.41, 2.94, x);
      let input = ease(1.38, 0.938, x),
        r = 1 - a;
      const half = mix(0.213, 0.056, a);
      const pts = [
        [half, h - 0.028],
        [mix(half, w, 0.275), h],
        [w - 0.123 * r - 0.046 * a, l],
        [w - 0.039 * r - 0.013 * a, l * 0.84 + y * 0.16],
        [w, y],
        [w - 0.055 * r - 0.007 * a, mix(y, b, 0.647)],
        [mix(z, w, 0.65), b + 0.002],
        [z + 0.078 * r, b - 0.012],
        [z, b + 0.056],
        [z - 0.018, b + 0.159],
        [half, h - 0.028],
      ];
      let [zz, yy] = cubic(pts, t);
      yy += 0.024 * ease(2.46, 2.94, x) * ease(3, 0, t);
      const f = (0.058 * (zz - 0.245)) / 0.4 + 0.099 * ease(3, 6.6, t) + 0.049 * ease(2.2, 0, t);
      let xx = x + input * f;
      return [xx, yy + extra * Math.cos((t - 1.74) * 0.645), s * (zz + extra * Math.sin((t - 1.74) * 0.645))];
    }
    // The aperture's leading edge is an inset annulus, open into a black duct.
    surface(g, M.red, 91, 52, (u, t) => shape(mix(0.925, 3.345, u), t * 6.95), s < 0);
    surface(g, M.carbon, 63, 21, (u, t) => shape(mix(0.925, 3.345, u), mix(6.95, 10, t)), s < 0);
    let centre = [0.975, 0.524, 0.412 * s];
    const inner = (q, t) => {
      let a = shape(0.925, t * 10);
      const dist = Math.abs(a[2]) - 0.246,
        top = a[1] > 0.557;
      let inner = [a[0] + 0.015, mix(a[1], centre[1], top ? 0.119 : 0.156), mix(a[2], centre[2], 0.095)];
      return a.map((p, j) => mix(p, inner[j], q));
    };
    surface(g, M.red, 6, 68, (u, t) => inner(u, t), s > 0, true);
    // Internal return and lower carbon lip join the inlet to the monocoque.
    const innerLip = Array.from({ length: 46 }, (_, i) => inner(0.94, i / 46));
    pipe(g, M.satin, innerLip, 0.0047, 88, 7, true);
    shell(
      g,
      M.black,
      [
        [0.94, 0.619, 0.198, 0.062, 0.68, 0.216 * s],
        [1.084, 0.607, 0.147, 0.081, 0.63, 0.248 * s],
        [1.336, 0.629, 0.128, 0.117, 0.62, 0.249 * s],
        [1.672, 0.631, 0.116, 0.147, 0.6, 0.234 * s],
        [2.086, 0.596, 0.115, 0.124, 0.68, 0.217 * s],
        [2.665, 0.529, 0.141, 0.077, 0.62, 0.185 * s],
      ],
      { steps: 36, sides: 30 }
    );
    for (let i = 0; i < 4; i++)
      blade(
        g,
        M.satin,
        [
          [1.119, 0.446 + 0.031 * i, 0.278 * s],
          [1.12, 0.464 + 0.026 * i, 0.357 * s],
          [1.109, 0.471 + 0.03 * i, 0.489 * s],
        ],
        0.019,
        0.0023,
        [1, 0, 0],
        8
      );
    surface(
      g,
      M.black,
      11,
      68,
      (u, t) => {
        let [x, y, z] = inner(1, t);
        return [x + u * 0.294, mix(y, 0.498, u * 0.78), mix(z, 0.34 * s, u * 0.56)];
      },
      s > 0,
      true
    );
    surface(
      g,
      M.black,
      4,
      68,
      (u, t) => {
        let [x, y, z] = inner(1, t);
        return [x + 0.187 * u, mix(y, 0.501, u), mix(z, 0.399 * s, u)];
      },
      s > 0,
      true
    );
    blade(
      g,
      M.carbon,
      [
        [1.013, 0.58, 0.597 * s],
        [1.055, 0.567, 0.505 * s],
        [1.079, 0.537, 0.39 * s],
        [1.087, 0.416, 0.303 * s],
      ],
      0.054,
      0.006,
      [1, 0, 0]
    );
    surface(
      g,
      M.black,
      3,
      78,
      (u, t) => {
        let [x, y, z] = shape(3.345, t * 10);
        return [x - 0.025 * u, mix(y, 0.476, u), mix(z, 0.157 * s, u)];
      },
      s < 0,
      true
    );
    for (let [key, x, t, len, span] of [
      ['shell', 1.67, 4.021, 0.249, 1.956],
      ['ceva', 2.128, 4.445, 0.387, 1.038],
      ['uni', 2.879, 3.93, 0.404, 1.46],
      ['puma', 1.34, 3.46, 0.113, 0.669],
    ])
      M.mark(g, key, (a, b) => shape(x + (a - 0.5) * s * len, t - (b - 0.5) * span, 0.0021), 32, 21);
    // Fine upper service hatches, rivets and the outer shoulder turning vane.
    let panel = [
      [1.424, 1.95],
      [1.44, 2.11],
      [1.672, 2.19],
      [1.983, 2.22],
      [2.245, 2.18],
      [2.458, 2.09],
      [2.53, 1.963],
      [2.467, 1.828],
      [2.232, 1.827],
      [1.837, 1.83],
      [1.53, 1.794],
      [1.429, 1.816],
    ].map(([x, q]) => shape(x, q, 0.0014));
    pipe(g, M.gun, panel, 0.00079, 70, 5, true);
    for (let i = 0; i < panel.length; i++) ball(g, M.gun, panel[i], [0.003, 0.0017, 0.003], 8);
    const lip = [
      [1.008, 0.627, 0.587 * s],
      [1.079, 0.666, 0.582 * s],
      [1.201, 0.674, 0.563 * s],
      [1.312, 0.629, 0.534 * s],
    ];
    blade(g, M.red, lip, 0.017, 0.004, [0, 1, 0]);
    for (let k = 0; k < 5; k++) {
      let x0 = 1.796 + k * 0.018;
      blade(
        g,
        M.satin,
        [shape(x0, 1.023, 0.006), shape(x0 + 0.02, 1.22, 0.008), shape(x0 + 0.048, 1.396, 0.007)],
        0.005,
        0.0021,
        [1, 0, 0]
      );
    }
    const duct = shape(1.785, 1.225, 0.006);
    pipe(g, M.black, [shape(1.867, 1.01, 0.008), duct, shape(1.825, 1.414, 0.009)], 0.01, 12, 8);
  }
}

function engine(car, M) {
  const g = group(car, 'Engine cover | airbox and serrated dorsal fin');
  const profiles = stations([
    [1.626, 0.725, 0.624, 0.398, 0.196],
    [1.72, 0.781, 0.625, 0.406, 0.188],
    [1.797, 0.916, 0.625, 0.403, 0.115],
    [1.85, 0.99, 0.633, 0.393, 0.088],
    [1.92, 1.006, 0.639, 0.39, 0.078],
    [2.05, 1.003, 0.643, 0.378, 0.068],
    [2.198, 0.99, 0.642, 0.358, 0.052],
    [2.292, 0.974, 0.63, 0.346, 0.039],
    [2.434, 0.938, 0.615, 0.329, 0.024],
    [2.574, 0.893, 0.596, 0.313, 0.016],
    [2.757, 0.815, 0.582, 0.283, 0.012],
    [2.94, 0.731, 0.576, 0.246, 0.009],
    [3.106, 0.672, 0.572, 0.195, 0.005],
    [3.27, 0.639, 0.532, 0.132, 0.004],
    [3.345, 0.603, 0.51, 0.12, 0.004],
  ]);
  function field(x, q, s, offset = 0) {
    const [, h, b, w, n] = profiles(x);
    // From a narrow central spine, flare into the shoulder, then the sidepod deck.
    let t = clamp(q),
      z = n + (w - n) * Math.pow(t, 1.79),
      y = mix(h, b, Math.pow(t, 0.886));
    const l = ease(1.82, 2, x);
    z += 0.016 * Math.sin(t * pi) * (1 - l);
    if (q > 1) {
      let a = q - 1;
      z += 0.013 * Math.sin(a * pi * 3.45);
      y -= 0.203 * a;
    }
    return [x, y + offset * 0.88, (z + offset * 0.83) * s];
  }
  const boundary = (x) =>
    0.635 + 0.034 * ease(1.907, 2.202, x) + 0.16 * ease(2.259, 2.64, x) + 0.139 * ease(2.61, 2.902, x);
  for (let s of [1, -1]) {
    surface(g, M.red, 98, 42, (u, t) => field(mix(1.626, 3.345, u), 1.47 * t, s), s < 0);
    surface(
      g,
      M.red,
      98,
      7,
      (u, t) => {
        let x = mix(1.626, 3.345, u);
        let [, h, b, w, n] = profiles(x);
        return [x, h + 0.005 * (1 - t * t), s * n * t];
      },
      s < 0
    );
    for (let [off, d, mat] of [
      [-0.017, 0.0011, M.white],
      [-0.006, 0.002, M.red],
      [0.008, 0.003, M.white],
    ]) {
      surface(
        g,
        mat,
        69,
        41,
        (u, t) => {
          let x = mix(1.626, 2.864, u),
            [, h, b] = profiles(x);
          let y = boundary(x) + off;
          let end = y > b ? Math.pow(clamp((h - y) / (h - b)), 1 / 0.886) : 1 + (b - y) / 0.203;
          return field(x, t * end, s, d);
        },
        s < 0
      );
    }
    surface(
      g,
      M.white,
      37,
      8,
      (u, t) => {
        let x = mix(1.626, 2.614, u);
        let [, h, b, w, n] = profiles(x);
        return [x, h + 0.005 * (1 - t * t) + 0.003, s * (n + 0.0025) * t];
      },
      s < 0
    );
    // Near-vertical side of the airbox, blended into the upper white fairing.
    const project = (x, y, d = 0.004) => {
      let [, h, b, w, n] = profiles(x);
      let q = y >= b ? Math.pow(clamp((h - y) / (h - b)), 1 / 0.886) : 1 + (b - y) / 0.203;
      return field(x, q, s, d);
    };
    M.mark(
      g,
      'hp',
      (u, t) => project(2.183 + 0.259 * (u - 0.5) * s, 0.842 + 0.232 * (t - 0.5), 0.0052),
      36,
      33
    );
    M.mark(
      g,
      'ibmB',
      (u, t) => project(1.902 + 0.141 * (u - 0.5) * s, 0.708 + 0.047 * (t - 0.5), 0.0055),
      28,
      11
    );
    M.mark(
      g,
      'zcg',
      (u, t) => project(1.919 + 0.117 * (u - 0.5) * s, 0.937 + 0.044 * (t - 0.5), 0.005),
      20,
      7
    );
    M.mark(
      g,
      'emergency',
      (u, t) => project(1.942 + 0.044 * (u - 0.5) * s, 0.843 + 0.045 * (t - 0.5), 0.005),
      15,
      15
    );
    surface(
      g,
      M.black,
      14,
      28,
      (u, t) => {
        let a = t * tau,
          r = u;
        return project(1.875 + 0.059 * Math.cos(a) * r, 0.788 + 0.04 * Math.sin(a) * r, 0.0055);
      },
      s < 0,
      true
    );
    pipe(
      g,
      M.satin,
      Array.from({ length: 24 }, (_, i) =>
        project(1.875 + 0.059 * Math.cos((tau * i) / 24), 0.788 + 0.04 * Math.sin((tau * i) / 24), 0.006)
      ),
      0.003,
      40,
      6,
      true
    );
    blade(
      g,
      M.carbon,
      [
        [1.883, 0.883, 0.081 * s],
        [1.929, 0.886, 0.134 * s],
        [1.971, 0.879, 0.163 * s],
      ],
      0.033,
      0.014
    );
    box(g, M.satin, [1.969, 0.886, 0.135 * s], [0.052, 0.037, 0.046], 0.006);
    box(g, M.white, [1.97, 0.888, 0.159 * s], [0.039, 0.006, 0.001]);
    box(g, M.red, [1.957, 0.888, 0.16 * s], [0.013, 0.006, 0.001]);
  }
  // Exposed spine above the rounded engine cover.
  const fin = [
    [1.922, 0.965],
    [2.021, 1.006],
    [2.135, 0.993],
    [2.135, 1.001],
    [2.231, 0.982],
    [2.231, 0.992],
    [2.326, 0.972],
    [2.326, 0.983],
    [2.422, 0.961],
    [2.422, 0.975],
    [2.515, 0.951],
    [2.515, 0.963],
    [2.609, 0.936],
    [2.609, 0.949],
    [2.704, 0.923],
    [2.704, 0.935],
    [3.162, 0.87],
    [3.249, 0.601],
    [3.32, 0.583],
    [3.317, 0.557],
    [1.929, 0.667],
  ];
  plate(g, M.red, fin, [0, 0, 0], 0.006, 0.001);
  plate(
    g,
    M.white,
    fin.slice(0, 14).concat([
      [2.62, 0.933],
      [2.52, 0.754],
      [2.48, 0.685],
      [2.094, 0.738],
      [1.926, 0.802],
    ]),
    [0, 0, 0],
    0.009,
    0.001
  );
  for (let s of [1, -1]) {
    M.mark(
      g,
      '16',
      (u, t) => {
        let x = 2.991 + (u - 0.5) * 0.277 * s - 0.03 * (t - 0.5);
        let y = 0.816 + (t - 0.5) * 0.134 - 0.113 * (x - 2.97);
        const [, h, b, w, n] = profiles(x);
        let q = Math.pow(clamp((h - y) / (h - b)), 1 / 0.886);
        let z = Math.max(0.006, field(x, q, 1, 0.0015)[2] * ease(h + 0.011, h - 0.001, y));
        return [x, y, s * (z + 0.0018)];
      },
      40,
      24
    );
  }
  // Rounded triangular roll-hoop inlet, retaining a genuine recessed opening.
  let outline = [
    [0, 0.991],
    [0.036, 0.982],
    [0.057, 0.954],
    [0.08, 0.87],
    [0.073, 0.848],
    [0.049, 0.84],
    [0, 0.838],
    [-0.049, 0.84],
    [-0.073, 0.848],
    [-0.08, 0.87],
    [-0.057, 0.954],
    [-0.036, 0.982],
  ];
  let rim = outline.map(([z, y]) => [1.723 + 0.291 * (y - 0.844), y, z]);
  surface(
    g,
    M.white,
    12,
    72,
    (u, t) => {
      const n = Math.floor(t * 12) % 12,
        f = t * 12 - Math.floor(t * 12),
        [x, y, z] = rim[n].map((p, j) => mix(p, rim[(n + 1) % 12][j], f));
      return [x + 0.144 * u, y + 0.009 * u + 0.004 * Math.sin(u * pi), z * (1 + 0.01 * u)];
    },
    false,
    true
  );
  pipe(g, M.white, rim, 0.0127, 68, 12, true);
  pipe(
    g,
    M.satin,
    rim.map(([x, y, z]) => [x - 0.006, 0.91 + (y - 0.91) * 0.934, z * 0.935]),
    0.009,
    64,
    10,
    true
  );
  let loop = stations([...rim, rim[0]].map((r, i) => [i, ...r]));
  surface(
    g,
    M.black,
    6,
    72,
    (u, t) => {
      let [, x, y, z] = loop(t * 12);
      return [x - 0.016 + 0.008 * u, mix(y, 0.904, u), z * (1 - u)];
    },
    false,
    true
  );
  for (let s of [-1, 1]) {
    blade(
      g,
      M.carbon,
      [
        [1.685, 0.725, 0.135 * s],
        [1.703, 0.822, 0.087 * s],
        [1.735, 0.951, 0.053 * s],
      ],
      0.046,
      0.011
    );
  }
  box(g, M.satin, [1.901, 1.028, 0], [0.069, 0.071, 0.061], 0.012);
  blade(
    g,
    M.satin,
    [
      [1.927, 1.066, -0.117],
      [1.91, 1.068, 0],
      [1.927, 1.066, 0.117],
    ],
    0.048,
    0.019
  );
  for (let s of [-1, 1]) {
    box(g, M.gun, [1.914, 1.066, 0.11 * s], [0.081, 0.036, 0.014], 0.006);
    axle(g, M.black, [1.875, 1.067, 0.087 * s], [1.866, 1.067, 0.087 * s], 0.011, 0.01, 12);
  }
  for (let z of [-0.047, 0.047]) axle(g, M.gun, [1.902, 1.074, z], [1.902, 1.101, z], 0.0029, 0.0017, 8);
}
export function body(car, M) {
  const noseGuide = nose(car, M);
  sidepods(car, M);
  engine(car, M);
  return noseGuide;
}
