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

export function cockpit(car, M) {
  const g = group(car, 'Cockpit | rim, headrest and seat');
  box(g, M.black, [1.339, 0.27, 0], [0.651, 0.223, 0.461], 0.068);
  box(g, M.satin, [1.611, 0.477, 0], [0.079, 0.431, 0.334], 0.035, [0, 0, -0.285]);
  const edge = stations([
    [0.878, 0, 0.206, 0.665, 0.65],
    [0.953, 0.107, 0.239, 0.667, 0.65],
    [1.04, 0.157, 0.274, 0.669, 0.656],
    [1.159, 0.17, 0.312, 0.68, 0.658],
    [1.35, 0.169, 0.362, 0.72, 0.645],
    [1.561, 0.162, 0.393, 0.754, 0.643],
    [1.69, 0.14, 0.403, 0.752, 0.634],
    [1.784, 0.021, 0.398, 0.779, 0.632],
  ]);
  function rim(x, t, s, d = 0) {
    const [, a, b, y, h] = edge(x);
    let z = mix(a, b, t),
      H = mix(y, h, Math.pow(t, 2.03)) + 0.012 * Math.sin(pi * t);
    return [x, H + d, s * z];
  }
  for (let s of [1, -1]) {
    surface(g, M.white, 58, 24, (u, t) => rim(mix(0.878, 1.784, u), t, s), s < 0);
    surface(
      g,
      M.black,
      60,
      8,
      (u, t) => {
        let x = mix(0.878, 1.784, u),
          [, a, b, y, h] = edge(x);
        return [x, mix(y, 0.338, t), s * (a + 0.015 * Math.sin(t * pi))];
      },
      s > 0
    );
    surface(
      g,
      M.white,
      60,
      8,
      (u, t) => {
        let x = mix(0.878, 1.784, u),
          [, a, b, y, h] = edge(x);
        return [x, mix(h, 0.588, t), s * (b - 0.023 * t)];
      },
      s < 0
    );
    for (let t of [0.014, 0.947]) {
      pipe(
        g,
        t < 0.1 ? M.black : M.red,
        Array.from({ length: 40 }, (_, i) => rim(0.898 + (i * 0.886) / 39, t, s, 0.0015)),
        0.0041,
        60,
        6
      );
    }
    M.mark(
      g,
      'zynB',
      (u, t) => rim(1.615 + 0.136 * (u - 0.5) * s, 0.775 - 0.219 * (t - 0.5), s, 0.0029),
      16,
      9
    );
    M.mark(
      g,
      'ambB',
      (u, t) => rim(1.351 + 0.126 * (u - 0.5) * s, 0.294 - 0.102 * (t - 0.5), s, 0.0032),
      14,
      6
    );
    shell(
      g,
      M.belt,
      [
        [1.011, 0.413, 0.4, 0.018, 0.53, 0.148 * s],
        [1.145, 0.506, 0.348, 0.05, 0.59, 0.161 * s],
        [1.441, 0.55, 0.316, 0.058, 0.72, 0.149 * s],
        [1.681, 0.665, 0.363, 0.056, 0.7, 0.13 * s],
      ],
      { steps: 20, sides: 22 }
    );
    const strap = (a, t) => {
      let x = 1.206 + 0.341 * t,
        y = 0.461 + 0.233 * t * t;
      return [x, y, s * (0.036 + 0.039 * clamp(t * 2) + 0.047 * (a - 0.5))];
    };
    surface(g, M.belt, 5, 32, strap, s > 0);
    for (let edge of [0.015, 0.985])
      pipe(
        g,
        M.black,
        Array.from({ length: 20 }, (_, k) => strap(edge, k / 19)),
        0.0018,
        27,
        5
      );
    ball(g, M.black, [1.369, 0.384, 0.017 * s], [0.205, 0.062, 0.097]);
    blade(
      g,
      M.belt,
      [
        [1.179, 0.433, 0.122 * s],
        [1.195, 0.457, 0.078 * s],
        [1.221, 0.46, 0.032 * s],
      ],
      0.026,
      0.0035,
      [1, 0, 0],
      10
    );
    M.mark(
      g,
      'sabelt',
      (u, t) => {
        let [x, y, z] = strap(0.5 + 0.72 * (u - 0.5) * s, 0.754 + 0.246 * (t - 0.5));
        return [x, y + 0.0018, z];
      },
      5,
      12
    );
    box(g, M.gun, [1.332, 0.495, 0.07 * s], [0.048, 0.012, 0.06], 0.004, [0, 0, 0.138]);
    box(g, M.belt, [1.332, 0.502, 0.07 * s], [0.032, 0.009, 0.044], 0.002, [0, 0, 0.138]);
  }
  ball(g, M.white, [1.697, 0.714, 0], [0.099, 0.107, 0.177]);
  ball(g, M.black, [1.621, 0.714, 0], [0.037, 0.063, 0.121]);
  M.mark(
    g,
    'hp',
    (a, t) => {
      let y = (t - 0.5) * 0.045 + 0.775,
        z = (a - 0.5) * 0.046;
      return [
        1.696 - 0.099 * Math.sqrt(Math.max(0, 1 - ((y - 0.714) / 0.107) ** 2 - (z / 0.177) ** 2)),
        y,
        z,
      ];
    },
    12,
    12
  );
  ball(g, M.red, [1.23, 0.464, 0], [0.038, 0.009, 0.043], 16);
  axle(g, M.gun, [1.23, 0.46, 0], [1.23, 0.477, 0], 0.024, 0.022, 12);
  steeringAssembly(g, M);

  const halo = group(car, 'Halo | carbon fairings and mirrors');
  const orbit = stations([
    [0.871, 0.683, 0],
    [0.908, 0.721, 0.0001],
    [1.022, 0.812, 0.036],
    [1.12, 0.85, 0.174],
    [1.211, 0.856, 0.248],
    [1.327, 0.843, 0.285],
    [1.484, 0.813, 0.296],
    [1.676, 0.778, 0.299],
    [1.756, 0.762, 0.289],
  ]);
  // Single post, bifurcated halo and thin raised aero strip.
  blade(
    halo,
    M.carbon,
    [
      [0.856, 0.657, 0],
      [0.908, 0.713, 0],
      [0.987, 0.784, 0],
      [1.073, 0.835, 0],
    ],
    (u) => 0.011 + 0.021 * u,
    0.024,
    [0, 0, 1],
    20
  );
  ball(halo, M.satin, [0.858, 0.671, 0], [0.064, 0.014, 0.029]);
  for (let s of [1, -1]) {
    const pt = (x, t, d = 0) => {
      const [, h, z] = orbit(x),
        a = 0.023 + 0.012 * ease(1.33, 1.074, x),
        b = 0.024 + 0.004 * ease(1.57, 1.1, x);
      return [x, h + Math.cos(t) * (b + d), s * (z + Math.sin(t) * (a + d))];
    };
    surface(halo, M.carbon, 67, 23, (u, t) => pt(mix(1.009, 1.754, u), tau * t), s < 0, true);
    ball(halo, M.carbon, [1.727, 0.753, 0.292 * s], [0.055, 0.042, 0.023]);
    pipe(
      halo,
      M.satin,
      Array.from({ length: 30 }, (_, i) => pt(1.102 + (0.434 * i) / 29, 0.02, 0.009)),
      0.0043,
      44,
      7
    );
    M.mark(halo, 'dxc', (u, t) => pt(1.283 + 0.103 * s * (u - 0.5), 1.386 - 0.72 * (t - 0.5), 0.0019), 14, 8);
    M.mark(halo, 'ib', (u, t) => pt(1.576 + 0.132 * s * (u - 0.5), 1.46 - 0.696 * (t - 0.5), 0.0015), 18, 7);
    M.mark(
      halo,
      'richard',
      (u, t) => pt(1.471 + 0.213 * s * (u - 0.5), 0.156 - 0.553 * (t - 0.5), 0.0019),
      18,
      7
    );
    // Wing mirror with inner and outer stays, plus a reflective rear face.
    blade(
      halo,
      M.red,
      [
        [0.971, 0.672, 0.21 * s],
        [0.986, 0.672, 0.369 * s],
        [0.994, 0.686, 0.527 * s],
      ],
      0.042,
      0.008
    );
    blade(
      halo,
      M.red,
      [
        [1.154, 0.626, 0.534 * s],
        [1.085, 0.661, 0.539 * s],
        [0.995, 0.711, 0.549 * s],
      ],
      0.021,
      0.007
    );
    M.mark(halo, 'bing', (u, t) => [0.98 + (t - 0.5) * 0.038, 0.683, 0.356 * s + (u - 0.5) * 0.136], 12, 4);
    box(halo, M.red, [1.001, 0.716, 0.566 * s], [0.088, 0.064, 0.195], 0.014, [0, s * -0.156, 0.023]);
    box(halo, M.black, [1.043, 0.716, 0.576 * s], [0.009, 0.053, 0.176], 0.004, [0, -0.156 * s, 0.023]);
    box(halo, M.metal, [1.048, 0.717, 0.577 * s], [0.005, 0.043, 0.163], 0.002, [0, -0.156 * s, 0.023]);
    M.mark(
      halo,
      'ZYN',
      (u, t) => [0.955 - s * (u - 0.5) * 0.0166, 0.716 + (t - 0.5) * 0.032, 0.57 * s + (u - 0.5) * 0.106],
      12,
      5
    );
    M.mark(
      halo,
      'ZYN',
      (u, t) => [1.003 + (t - 0.5) * 0.036 - s * (u - 0.5) * 0.017, 0.749, 0.566 * s + (u - 0.5) * 0.103],
      12,
      5
    );
  }
  ball(halo, M.carbon, [1.057, 0.823, 0], [0.072, 0.028, 0.114]);
  M.mark(
    halo,
    'hp',
    (u, t) => {
      let a = 0.079 * (u - 0.5),
        d = 0.08 * (t - 0.5),
        j = 0.99 * Math.sqrt(1 - (a / 0.123) ** 2 - (d / 0.084) ** 2);
      return [1.057 - 0.053 * j + 0.68 * d, 0.829 + 0.025 * j + 0.32 * d, a];
    },
    24,
    18
  );
}

export function steeringAssembly(g, M) {
  const steer = group(g, 'Steering wheel | display, switches and paddles');
  steer.position.set(1.108, 0.583, 0);
  steer.rotation.z = 0.104;
  axle(steer, M.satin, [-0.126, 0, 0], [0.014, 0, 0], 0.029, 0.022);
  box(steer, M.carbon, [0, 0, 0], [0.032, 0.142, 0.224], 0.017);
  box(steer, M.gun, [0.016, 0.013, 0], [0.011, 0.087, 0.124], 0.005);
  box(steer, M.black, [0.023, 0.013, 0], [0.008, 0.078, 0.113], 0.004);
  const mats = [M.red, M.gold, M.blue, M.white, material('Switch | green', 0x13cb7a, 0.21, 0.29)];
  for (let s of [-1, 1]) {
    pipe(
      steer,
      M.black,
      [
        [0, 0.05, 0.091 * s],
        [0.005, 0.057, 0.124 * s],
        [0.005, 0.042, 0.138 * s],
        [0.003, -0.046, 0.125 * s],
        [0, -0.059, 0.092 * s],
      ],
      0.016,
      24,
      10
    );
    box(steer, M.gun, [-0.03, 0, 0.095 * s], [0.006, 0.117, 0.046], 0.002);
    for (let i = 0; i < 5; i++) {
      let pos = [0.014, 0.047 - 0.021 * i, (i < 2 ? 0.09 : 0.079) * s];
      axle(steer, M.gun, pos, [0.023, pos[1], pos[2]], 0.009, 0.009, 12);
      axle(steer, mats[i], [0.023, pos[1], pos[2]], [0.027, pos[1], pos[2]], 0.006, 0.006, 10);
    }
  }
  for (let i = 0; i < 3; i++) {
    let z = (i - 1) * 0.047;
    axle(steer, M.metal, [0.016, -0.047, z], [0.02, -0.047, z], 0.017, 0.017, 20);
    axle(steer, mats[(i + 1) % 3], [0.02, -0.047, z], [0.028, -0.047, z], 0.013, 0.013, 12);
    box(steer, M.black, [0.03, -0.047, z], [0.008, 0.021, 0.006], 0.001, [0.3 + i * 1.48, 0, 0]);
  }
  for (let i = 0; i < 15; i++)
    ball(steer, mats[Math.floor(i / 5)], [0.017, 0.065, (i - 7) * 0.007], 0.0023, 8);

  return steer;
}
