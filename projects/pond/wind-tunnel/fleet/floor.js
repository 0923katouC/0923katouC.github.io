import {
  pi,
  tau,
  mix,
  clamp,
  ease,
  pow,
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
  stations,
} from '../geometry.js';

function powertrain(car, M, D) {
  const g = group(car, 'Gearcase | rear crash structure'),
    L = D.base,
    tail = L + D.rearOver;
  const exhaust = D.ferrari || D.rb7;
  const y = D.modern ? 0.51 : D.w11 ? 0.504 : 0.485;
  shell(
    g,
    M.satin,
    [
      [L - 1.07, 0.386, 0.099, 0.136],
      [L - 0.699, 0.438, 0.128, 0.176],
      [L - 0.45, 0.472, 0.16, 0.192],
      [L - 0.167, 0.485, 0.181, 0.148],
      [L + 0.125, 0.465, 0.188, 0.113],
      [L + 0.305, 0.379, 0.229, 0.086],
    ],
    { steps: 40, sides: 32 }
  );
  shell(
    g,
    M.carbon,
    [
      [L - 0.15, 0.357, 0.139, 0.142],
      [L + 0.109, 0.388, 0.166, 0.104],
      [L + 0.319, 0.354, 0.194, 0.077],
      [tail - 0.122, 0.326, 0.203, 0.067],
      [tail - 0.064, 0.328, 0.203, 0.056],
    ],
    { steps: 23, sides: 23 }
  );
  if (!exhaust) {
    const end = tail - (D.modern ? 0.258 : 0.159);
    axle(g, M.gun, [L - 0.366, y - 0.045, 0], [end, y, 0], 0.069, 0.055, 56, true);
    axle(g, M.black, [end - 0.157, y - 0.009, 0], [end - 0.103, y - 0.007, 0], 0.055, 0.056, 40);
    ring(g, M.metal, [end, y, 0], 0.055, 0.002, 'x', 68, 7);
    for (let s of [-1, 1]) {
      if (!D.w06)
        axle(
          g,
          M.gun,
          [L - 0.103, y - 0.083, 0.036 * s],
          [end - 0.043, y - 0.064, 0.054 * s],
          0.015,
          0.014,
          18
        );
      blade(
        g,
        M.satin,
        [
          [L - 0.19, y - 0.102, 0.119 * s],
          [L + 0.047, y - 0.037, 0.104 * s],
          [L + 0.217, y - 0.027, 0.062 * s],
        ],
        0.041,
        0.009,
        [0, 1, 0]
      );
    }
  }
  if (D.rb7)
    for (const s of [1, -1]) {
      const a = [L - 0.99, 0.219, 0.354 * s],
        b = [L - 0.533, 0.162, 0.527 * s];
      axle(g, M.gun, a, b, 0.054, 0.041, 26, true);
      ball(g, M.black, b, [0.02, 0.043, 0.039], 16);
      plate(
        g,
        M.gun,
        [
          [L - 0.9, 0.494],
          [L - 0.534, 0.531],
          [L - 0.39, 0.478],
          [L - 0.53, 0.447],
        ].map(([x, z]) => [x, z * s]),
        [0, 0.128, 0],
        0.007,
        0.002,
        'xz'
      );
    }
  for (let n = 0; n < 3; n++)
    box(g, M.satin, [L + 0.153 + n * 0.052, 0.295, 0], [0.037, 0.167, 0.214 - 0.031 * n], 0.011);
  box(g, M.black, [tail - 0.07, 0.283, 0], [0.072, 0.148, 0.148], 0.015);
  box(g, M.gun, [tail - 0.03, 0.284, 0], [0.013, 0.134, 0.113], 0.004);
  box(g, M.black, [tail - 0.019, 0.282, 0], [0.01, 0.126, 0.107], 0.003);
  for (let k = 0; k < 5; k++)
    for (let j = 0; j < 3; j++) {
      let z = (j - 1) * 0.031;
      box(g, M.red, [tail - 0.013, 0.233 + 0.025 * k, z], [0.008, 0.02, 0.023], 0.002);
      box(g, M.led, [tail - 0.008, 0.233 + 0.025 * k, z], [0.004, 0.012, 0.015]);
    }
  for (let s of [1, -1]) {
    blade(
      g,
      M.satin,
      [
        [L + 0.069, 0.226, s * 0.109],
        [L + 0.176, 0.217, s * 0.253],
        [L + 0.267, 0.19, s * 0.392],
      ],
      0.048,
      0.012
    );
    blade(
      g,
      M.satin,
      [
        [L + 0.116, 0.337, s * 0.099],
        [L + 0.181, 0.321, s * 0.222],
        [L + 0.225, 0.291, s * 0.391],
      ],
      0.052,
      0.013
    );
  }
}
export function underside(car, M, D) {
  const g = group(car, 'Underfloor | skid, tunnels, fences and diffuser'),
    L = D.base,
    W = D.undertray;
  const front = D.modern ? 0.504 : D.w11 ? 0.556 : D.rb7 ? 0.596 : 0.486,
    rear = L + (D.modern ? 0.49 : 0.39);
  const bottom = (x) => 0.049 + D.rake * clamp((x - front) / (L - front));
  const control = [
    [front, 0.135],
    [front + 0.13, D.ferrari ? 0.342 : 0.217],
    [D.lip + 0.063, D.modern ? W * 0.975 : W * 0.816],
    [D.lip + 0.279, W],
    [L - 1.075, W],
    [L - 0.654, W * (D.modern ? 0.991 : 0.944)],
    [L - 0.417, W * 0.861],
    [L - 0.311, D.track[1] - D.tyres[1] * 0.5 - 0.044],
    [L + 0.028, D.track[1] - D.tyres[1] * 0.5 - 0.033],
    [rear, 0.431],
  ];
  // Explicit edge curvature and a separate guide for the tunnel throat.
  const entry = stations(control);
  const width = (x) => entry(x)[1];
  function floor(x, q, s) {
    const a = width(x),
      z = q * a;
    const rise = D.modern ? 0.141 : D.w11 ? 0.096 : 0.085;
    const Y = bottom(x) + rise * ease(L - (D.modern ? 1.124 : 0.5), rear + 0.018, x);
    const channel = D.modern
      ? 0.128 * Math.exp(-(((q - 0.57) / 0.351) ** 2)) * ease(0.494, 0.91, x) * ease(2.488, 1.103, x)
      : 0;
    const diffuser = (0.029 * Math.cos((q - 0.576) * pi * 2) + 0.023) * ease(L - 0.431, rear, x);
    return [x, Y + channel + diffuser, s * z];
  }
  for (const s of [-1, 1]) {
    surface(g, M.floor, 93, 29, (u, q) => floor(mix(front, rear, u), q, s), s < 0);
    surface(
      g,
      M.carbon,
      93,
      7,
      (u, q) => {
        let [x, y, z] = floor(mix(front, rear, u), 1, s);
        return [x, y + 0.016 * q, z + 0.001 * s * Math.sin(pi * q)];
      },
      s > 0
    );
    surface(
      g,
      M.satin,
      57,
      8,
      (u, q) => {
        let [x, y, z] = floor(mix(front, rear, u), 0.966 + 0.034 * q, s);
        return [x, y + q * 0.016, z];
      },
      s < 0
    );
    const plank = Array.from({ length: 31 }, (_, i) =>
      floor(mix(front + 0.013, L - 0.351, i / 30), 0.994, s)
    );
    pipe(g, M.gun, plank, 0.005, 80, 7);
    // Slender fences at the tunnel exit and the lower central plank.
    const n = D.modern ? 5 : 4;
    for (let k = 0; k < n; k++) {
      const q = (k + 1) / (n + 0.57);
      const x0 = D.modern ? L - 0.96 : L - 0.569;
      surface(
        g,
        M.carbon,
        25,
        4,
        (u, t) => {
          const [x, y, z] = floor(mix(x0, rear - 0.046 * q, u), q, s);
          return [x, mix(y + 0.011, bottom(x) - 0.011, t * ease(0.023, 0.541, u)), z];
        },
        s < 0
      );
      const points = Array.from({ length: 15 }, (_, i) => {
        const [x, y, z] = floor(mix(x0, rear - 0.047 * q, i / 14), q, s);
        return [x, y + 0.003, z];
      });
      pipe(g, M.satin, points, 0.004, 25, 6);
    }
    for (let j = 0; j < 3; j++) {
      const x0 = L - 0.891 + j * 0.099,
        h = 0.054 + 0.019 * j;
      const p = (x) => s * width(x);
      blade(
        g,
        M.satin,
        [
          [x0 - 0.059, bottom(x0) + 0.009, p(x0 - 0.059)],
          [x0, bottom(x0) + h, p(x0) * 0.893],
          [x0 + 0.062, bottom(x0) + h * 0.622, p(x0 + 0.062) * 0.781],
        ],
        0.028,
        0.006
      );
    }
    if (D.modern) {
      // Elevated tunnel inlets. Their local geometry is also used by the worker.
      for (let k = 0; k < 4; k++) {
        const z = 0.266 + k * 0.139;
        const xs = 0.703 + 0.033 * k;
        const outside = k === 3;
        surface(
          g,
          M.carbon,
          33,
          8,
          (u, t) => {
            const x = xs + u * (0.682 - 0.075 * k);
            const y =
              bottom(x) + (0.219 - 0.016 * k + 0.092 * outside) * Math.sin(0.34 + u * 2.67) * (1 - 0.48 * u);
            return [
              x,
              mix(bottom(x), y, t),
              s * (z + 0.088 * ease(0, 0.78, u) - 0.051 * t * Math.sin(u * pi)),
            ];
          },
          s < 0
        );
      }
      const x0 = D.rb21 ? 0.684 : 0.738;
      const z0 = 0.759;
      plate(
        g,
        M.carbon,
        [
          [x0, 0.098],
          [x0 + 0.083, 0.276],
          [x0 + 0.201, 0.316],
          [x0 + 0.274, 0.263],
          [x0 + 0.438, 0.161],
          [x0 + 0.528, 0.11],
        ],
        [0, 0, z0 * s],
        0.009,
        0.002
      );
      M.mark(
        g,
        D.rb21 ? 'rauch' : '+DP WORLD',
        (u, t) => [x0 + 0.198 + (u - 0.5) * 0.208 * s, 0.185 + (t - 0.5) * 0.077, s * (z0 + 0.009)],
        14,
        7
      );
      for (let k = 0; k < 3; k++) {
        let x = x0 + 0.292 + 0.049 * k;
        blade(
          g,
          M.satin,
          [
            [x, 0.088, s * 0.675],
            [x + 0.125, 0.109, s * 0.753],
            [x + 0.237, 0.094, s * 0.791],
          ],
          0.023,
          0.0045,
          [0, 0, 1]
        );
      }
      const flowEdge = Array.from({ length: 19 }, (_, i) => {
        let x = mix(1.212, L - 0.503, i / 18);
        return [
          x,
          bottom(x) + 0.043 + 0.014 * Math.sin(i * 0.63),
          s * (width(x) + 0.009 * Math.sin(i * 0.482)),
        ];
      });
      blade(g, M.carbon, flowEdge, 0.022, 0.008, [0, 0, 1]);
      pipe(g, D.mcl ? M.accent : M.satin, flowEdge, 0.0024, 60, 5);
    } else {
      const q = D.w11 ? 6 : D.w06 ? 3 : 2;
      for (let k = 0; k < q; k++) {
        let x0 = D.lip - (D.ferrari ? 0.249 : 0.387) + 0.063 * k;
        const Z = 0.277 + 0.058 * k,
          h = (D.rb7 ? 0.324 : D.w11 ? 0.367 : 0.294) - k * 0.023;
        const skin = D.ferrari && k === 1 ? M.white : D.rb7 && k === 1 ? M.base : M.carbon;
        const pt = (u, t) => {
          let x = x0 + u * 0.521 + 0.109 * t;
          return [
            x,
            bottom(x) + 0.018 + t * h * (1 - 0.674 * u),
            s * (Z + 0.171 * u - 0.056 * t * Math.sin(pi * u)),
          ];
        };
        surface(g, skin, 27, 11, pt, s < 0);
        pipe(
          g,
          M.satin,
          Array.from({ length: 14 }, (_, j) => pt(j / 13, 1)),
          0.004,
          30,
          5
        );
      }
      if (D.ferrari)
        blade(
          g,
          M.white,
          [
            [0.568, 0.094, 0.299 * s],
            [0.711, 0.249, 0.325 * s],
            [0.778, 0.46, 0.281 * s],
          ],
          0.089,
          0.005,
          [1, 0, 0],
          8
        );
      if (D.w11) {
        for (let k = 0; k < 6; k++) {
          const z = s * (W - k * 0.019);
          blade(
            g,
            M.satin,
            [
              [1.46, 0.083, z],
              [2.055, 0.079, z],
              [2.781, 0.115, z],
            ],
            0.006,
            0.003,
            [0, 0, 1],
            8
          );
        }
        M.mark(
          g,
          '+EQ POWER+',
          (u, t) => [2.308 + 0.41 * s * (u - 0.5), 0.101, s * (0.608 - 0.06 * (t - 0.5))],
          20,
          4
        );
      }
    }
  }
  const centre = (front + L + 0.094) * 0.5;
  box(g, M.black, [centre, 0.034 + D.rake * 0.49, 0], [L + 0.103 - front, 0.026, 0.256], 0.007, [
    0,
    0,
    D.rake / (L - front),
  ]);
  box(g, M.satin, [front + 0.071, 0.146, 0], [0.079, 0.171, 0.044], 0.011);
  shell(
    g,
    M.satin,
    [
      [front, 0.134, 0.066, 0.086],
      [D.lip - 0.018, 0.204, 0.069, 0.162],
      [D.lip + 0.297, 0.296, 0.072, 0.233],
      [L - 0.909, 0.303, 0.087, 0.234],
      [L - 0.398, 0.259, 0.128, 0.153],
      [L + 0.064, 0.253, 0.156, 0.121],
    ],
    { steps: 49, sides: 28 }
  );
  powertrain(car, M, D);
}
