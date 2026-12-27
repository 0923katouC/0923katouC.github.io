import {
  pi,
  tau,
  mix,
  clamp,
  ease,
  pow,
  v,
  group,
  box,
  ball,
  axle,
  ring,
  pipe,
  plate,
  surface,
  shell,
  blade,
} from './geometry.js';

// The local x axis runs from nose to exhaust. Each function returns a chord section
// [leading x, trailing x, leading height, trailing height, camber, half-thickness].
function wing(g, mat, start, end, profile, offset = [0, 0, 0], n = 64) {
  const point = (z, t, upper = 1) => {
    let [a, b, h0, h1, cam, thick] = profile(Math.abs(z));
    let h =
      mix(h0, h1, t) +
      cam * 4 * t * (1 - t) +
      upper * thick * (Math.sqrt(Math.max(0, 4 * t * (1 - t))) * (1.38 - 0.85 * t) + 0.045);
    return [mix(a, b, t) - offset[0], h - offset[1], z - offset[2]];
  };
  surface(
    g,
    mat,
    44,
    n,
    (u, q) => {
      let t = 0.5 - 0.5 * Math.cos(tau * u);
      let z = mix(start, end, q);
      let p = point(z, t, u > 0.5 ? -1 : 1);
      return [...p, u * 1.4, q * 2.6];
    },
    false,
    false,
    true
  );
  return point;
}
function wingMark(parent, M, key, fn, zc, w, t0, t1, angle = 0) {
  M.mark(
    parent,
    key,
    (u, q) => {
      const z = zc + (u - 0.5) * w,
        t = mix(t0, t1, q) + angle * (u - 0.5);
      let [x, y, b] = fn(z, t, 1);
      return [x, y + 0.00085, b];
    },
    20,
    9
  );
}
export function wings(car, M) {
  const front = group(car, 'Front wing | main plane and endplates');
  const rear = group(car, 'Rear wing | central pylons and endplates');
  const pivots = [];
  function hinge(parent, name, offset, deflection) {
    const g = group(parent, name);
    g.position.set(...offset);
    pivots.push({ g, deflection });
    return g;
  }
  const sweep = (z) => ease(0.027, 0.67, z);
  const leading = wing(front, M.carbon, -0.681, 0.681, (z) => {
    const r = sweep(z),
      l = z / 0.68;
    return [
      -1.198 + 0.215 * (0.67 * l + 0.33 * r),
      -0.862 + 0.15 * l,
      0.076 + 0.053 * r,
      0.099 + 0.052 * r,
      -0.012,
      0.013 - 0.004 * r,
    ];
  });
  for (let s of [1, -1]) {
    const base = [-0.835, 0.123, 0];
    const g = hinge(front, 'Front wing | movable pair ' + s, base, -0.158);
    let mid = wing(
      g,
      M.carbon,
      0.105 * s,
      0.646 * s,
      (z) => {
        let t = (z - 0.105) / 0.541;
        return [-0.867 + 0.153 * t, -0.723 + 0.157 * t, 0.117 + 0.048 * t, 0.156 + 0.061 * t, -0.013, 0.009];
      },
      base,
      28
    );
    let flap = wing(
      g,
      M.carbon,
      0.111 * s,
      0.641 * s,
      (z) => {
        let t = (z - 0.111) / 0.53;
        return [
          -0.742 + 0.143 * t,
          -0.595 + 0.152 * t,
          0.169 + 0.067 * t,
          0.203 + 0.109 * ease(0.12, 0.46, z) - 0.043 * ease(0.457, 0.635, z),
          -0.011,
          0.0085,
        ];
      },
      base,
      30
    );
    wingMark(front, M, 'ray', leading, s * 0.39, 0.341, 0.126, 0.835, 0.02 * s);
    wingMark(g, M, 'vpower', mid, s * 0.381, 0.398, 0.165, 0.84);
    wingMark(g, M, 'hp', flap, s * 0.343, 0.102, 0.088, 0.908);
    for (let k = 0; k < 4; k++) {
      const z = s * (0.214 + k * 0.096);
      const f = leading(z, 0.885, 1);
      axle(front, M.gun, [f[0], f[1], f[2]], [f[0], f[1] + 0.002, f[2]], 0.0038, 0.0039, 8);
    }
    const z0 = 0.618;
    // Endplate curls outward into the crescent at ground level.
    const outline = [
      [-0.992, 0.117],
      [-0.982, 0.188],
      [-0.962, 0.217],
      [-0.928, 0.24],
      [-0.828, 0.272],
      [-0.72, 0.298],
      [-0.63, 0.317],
      [-0.55, 0.303],
      [-0.473, 0.318],
      [-0.435, 0.332],
      [-0.45, 0.178],
      [-0.448, 0.097],
      [-0.558, 0.081],
      [-0.841, 0.088],
    ];
    plate(front, M.carbon, outline, [0, 0, z0 * s], 0.009, 0.003);
    M.mark(
      front,
      'uni',
      (u, t) => [
        -0.718 + s * (u - 0.5) * 0.324,
        0.188 + 0.079 * (t - 0.5) + 0.036 * s * (u - 0.5),
        s * (z0 + 0.008),
      ],
      14,
      4
    );
    wing(
      front,
      M.carbon,
      0.621 * s,
      0.894 * s,
      (z) => {
        let t = (z - 0.621) / 0.273,
          b = 0.088 + 0.067 * Math.exp(-Math.pow((t - 0.75) / 0.199, 2)) - 0.014 * ease(0.9, 1, t);
        return [-0.981 + 0.066 * t, -0.39 + 0.013 * t, b, b - 0.003, -0.006, 0.006];
      },
      [0, 0, 0],
      26
    );
    surface(
      front,
      M.carbon,
      32,
      11,
      (u, t) => {
        let x = mix(-0.974, -0.449, u),
          y = 0.087 + 0.055 * (1 - Math.sin((t * pi) / 2)),
          z = 0.62 + 0.056 * (1 - Math.cos((t * pi) / 2));
        return [x, y, z * s];
      },
      s < 0
    );
    blade(
      front,
      M.satin,
      [
        [-0.939, 0.12, s * 0.704],
        [-0.727, 0.114, s * 0.713],
        [-0.533, 0.132, s * 0.734],
        [-0.429, 0.164, s * 0.75],
      ],
      0.016,
      0.005,
      [0, 1, 0]
    );
    pipe(
      front,
      M.gun,
      [
        [-0.93, 0.235, s * 0.614],
        [-0.814, 0.279, s * 0.614],
        [-0.697, 0.308, s * 0.614],
        [-0.625, 0.318, s * 0.614],
        [-0.551, 0.304, s * 0.614],
        [-0.445, 0.331, s * 0.614],
      ],
      0.003,
      25,
      6
    );
    let p = plate(
      front,
      M.carbon,
      [
        [-1.128, 0.069],
        [-1.115, 0.151],
        [-1.065, 0.222],
        [-0.922, 0.275],
        [-0.914, 0.19],
        [-1.025, 0.123],
        [-1.034, 0.072],
      ],
      [0, 0, 0.132 * s],
      0.014,
      0.006
    );
    p.rotation.x = -s * 0.31;
    p.position.z = 0.159 * s;
    ball(front, M.gun, [-1.06, 0.084, 0.139 * s], [0.027, 0.007, 0.012]);
    for (let k = 0; k < 3; k++) {
      const z = [0.487, 0.572, 0.603][k] * s,
        x = -0.746 + 0.089 * k;
      blade(
        front,
        M.gun,
        [
          [x, 0.157, z],
          [x + 0.036, 0.222, z],
          [x + 0.071, 0.269, z],
        ],
        0.013,
        0.004,
        [0, 0, 1]
      );
      axle(front, M.metal, [x + 0.069, 0.268, z - 0.008], [x + 0.069, 0.268, z + 0.008], 0.007, 0.007, 10);
    }
    blade(
      front,
      M.satin,
      [
        [-0.885, 0.129, 0.578 * s],
        [-0.766, 0.193, 0.577 * s],
        [-0.605, 0.293, 0.576 * s],
      ],
      0.022,
      0.0035,
      [1, 0, 0]
    );
    box(front, M.metal, [-0.564, 0.29, 0.593 * s], [0.081, 0.006, 0.011], 0.002, [0, 0, 0.197]);
    axle(front, M.satin, [-0.572, 0.296, 0.594 * s], [-0.574, 0.33, 0.594 * s], 0.0032);
    ball(front, M.black, [-0.574, 0.331, 0.594 * s], [0.009, 0.006, 0.007], 12);
  }
  // The centre section of the rear wing projects forward. The two flaps pivot about the span.
  const lift = (z) => ease(0.117, 0.562, z);
  wing(rear, M.carbon, -0.579, 0.579, (z) => [
    3.537 + 0.088 * lift(z),
    3.821 + 0.032 * lift(z),
    0.78 + 0.058 * lift(z),
    0.811 + 0.05 * lift(z),
    -0.033,
    0.014,
  ]);
  const axis = [3.754, 0.843, 0],
    active = hinge(rear, 'Rear wing | movable pair', axis, -0.42);
  let second = wing(
    active,
    M.carbon,
    -0.57,
    0.57,
    (z) => [3.718 + 0.117 * lift(z), 3.926, 0.809 + 0.062 * lift(z), 0.9 + 0.018 * lift(z), -0.028, 0.012],
    axis,
    56
  );
  let top = wing(
    active,
    M.carbon,
    -0.567,
    0.567,
    (z) => [3.907, 4.055, 0.903 + 0.025 * lift(z), 0.964, -0.011, 0.007],
    axis,
    56
  );
  for (let s of [1, -1]) {
    wingMark(active, M, 'hp', second, 0.345 * s, 0.123, 0.096, 0.935);
    // Carbon uprights taper into the rear crash structure.
    blade(
      rear,
      M.satin,
      [
        [3.701, 0.311, 0.076 * s],
        [3.705, 0.427, 0.073 * s],
        [3.722, 0.574, 0.098 * s],
        [3.702, 0.732, 0.1 * s],
        [3.684, 0.778, 0.1 * s],
      ],
      (u) => 0.068 - 0.022 * u,
      0.008,
      [1, 0, 0]
    );
    blade(
      rear,
      M.carbon,
      [
        [3.597, 0.331, 0.385 * s],
        [3.69, 0.492, 0.423 * s],
        [3.731, 0.661, 0.555 * s],
        [3.74, 0.72, 0.582 * s],
        [3.747, 0.86, 0.58 * s],
      ],
      (u) => 0.066 + 0.11 * u,
      0.009
    );
    let outline = [
      [3.49, 0.863],
      [3.511, 0.912],
      [3.537, 0.941],
      [3.611, 0.953],
      [3.884, 0.965],
      [4.075, 0.962],
      [4.079, 0.792],
      [4.045, 0.71],
      [3.97, 0.628],
      [3.887, 0.557],
      [3.833, 0.538],
      [3.8, 0.659],
      [3.642, 0.71],
      [3.514, 0.818],
    ];
    surface(
      rear,
      M.satin,
      38,
      25,
      (u, t) => {
        const base = 0.42 + 0.166 * ease(0.047, 0.485, t);
        const x = mix(
          3.664 - 0.172 * ease(0, 0.765, t) + 0.046 * ease(0.875, 1, t),
          3.887 + 0.193 * ease(0.05, 0.691, t),
          u
        );
        return [x, 0.434 + t * (0.525 - 0.027 * (1 - u) ** 4), s * base];
      },
      s > 0
    );
    plate(
      rear,
      M.carbon,
      outline.slice(0, 8).concat([
        [3.879, 0.654],
        [3.67, 0.654],
        [3.544, 0.775],
      ]),
      [0, 0, 0.586 * s],
      0.007,
      0.003
    );
    M.mark(
      rear,
      'vpower',
      (u, t) => [3.789 + s * 0.426 * (u - 0.5), 0.874 + 0.121 * (t - 0.5), s * 0.5932],
      18,
      6
    );
    M.mark(
      rear,
      'peroni',
      (u, t) => [3.791 + s * 0.244 * (u - 0.5), 0.723 + 0.098 * (t - 0.5), s * 0.594],
      16,
      8
    );
    box(rear, M.black, [4.079, 0.874, 0.578 * s], [0.013, 0.174, 0.042], 0.005);
    box(rear, M.red, [4.087, 0.874, 0.578 * s], [0.006, 0.156, 0.024], 0.002);
    for (let k = 0; k < 18; k++)
      box(rear, M.led, [4.091, 0.806 + k * 0.0081, 0.578 * s], [0.004, 0.0045, 0.016]);
    for (let i = 0; i < 2; i++) {
      let z = (0.206 + 0.337 * i) * s;
      plate(
        active,
        M.gun,
        [
          [0.064, -0.004],
          [0.075, 0.061],
          [0.154, 0.112],
          [0.186, 0.104],
          [0.156, 0.01],
        ],
        [0, 0, z],
        0.004,
        0.001
      );
      axle(active, M.metal, [0.131, 0.063, z - 0.012], [0.131, 0.063, z + 0.012], 0.009, 0.009, 10);
    }
  }
  // Blue trailing face and a split rear wordmark follow the changing flap angle.
  const back = (z, t) => {
    let y = 0.805 + 0.055 * lift(Math.abs(z));
    return [mix(3.818, 4.055, t) - axis[0], mix(y, 0.964, t) - axis[1] - 0.018 * Math.sin(t * pi), z];
  };
  surface(active, M.blue, 24, 54, (u, t) => back((t - 0.5) * 1.088, u), true);
  M.mark(
    active,
    'ibm',
    (u, t) => {
      let p = back(-0.302 * (u - 0.5), mix(0.154, 0.962, t));
      p[0] += 0.002;
      return p;
    },
    22,
    12
  );
  plate(
    active,
    M.satin,
    [
      [-0.048, -0.038],
      [0.07, 0.072],
      [0.18, 0.116],
      [0.147, 0.018],
      [0.058, -0.039],
    ],
    [0, 0, 0],
    0.012,
    0.002
  );
  return pivots;
}
