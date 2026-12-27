import {
  group,
  pi,
  tau,
  box,
  ball,
  axle,
  ring,
  pipe,
  blade,
  plate,
  shell,
  surface,
  stations,
  material,
  mix,
  clamp,
} from '../geometry.js';
import { steeringAssembly } from '../cockpit.js';

function instrumentPanel(g, M, D) {
  const centre = D.seat - 0.187,
    Y = D.rimHeight - 0.095;
  if (!D.ferrari && !D.rb7) {
    const panel = steeringAssembly(g, M);
    panel.position.set(centre, Y, 0);
    if (D.w06) panel.scale.set(0.94, 0.921, 0.956);
    if (D.w11) panel.scale.set(1.06, 1.008, 1.058);
    if (D.mcl) panel.rotation.z = -0.019;
    return;
  }
  const p = group(g, 'Wheel | LCD and shift lamps');
  p.position.set(centre, Y + 0.014, 0);
  p.rotation.z = 0.138;
  axle(p, M.satin, [-0.157, 0, 0], [0.004, 0, 0], 0.027, 0.022);
  box(p, M.carbon, [0, 0, 0], [0.029, 0.105, 0.201], 0.017);
  box(p, M.gun, [0.008, 0.023, 0], [0.027, 0.04, 0.129], 0.009);
  box(p, M.black, [0.022, 0.024, 0], [0.005, 0.03, 0.111], 0.002);
  const key = [M.red, M.white, M.blue, M.yellow, M.turq, M.gold];
  for (let s of [1, -1]) {
    pipe(
      p,
      M.black,
      [
        [0, 0.053, 0.078 * s],
        [0, 0.061, 0.107 * s],
        [0, 0.062, 0.128 * s],
        [0, 0.022, 0.134 * s],
        [0.009, -0.017, 0.134 * s],
        [0.003, -0.062, 0.109 * s],
        [0, -0.055, 0.051 * s],
        [0.002, -0.042, 0],
      ],
      0.015,
      43,
      9
    );
    box(p, M.satin, [-0.023, 0, 0.105 * s], [0.007, 0.089, 0.054], 0.003);
    for (let k = 0; k < 4; k++)
      axle(
        p,
        key[k + (s > 0 ? 1 : 0)],
        [0.015, 0.034 - k * 0.022, 0.083 * s],
        [0.023, 0.034 - k * 0.022, 0.083 * s],
        0.007,
        0.0061,
        10
      );
  }
  for (let k = 0; k < 11; k++) ball(p, key[Math.floor(k / 3)], [0.016, 0.046, (k - 5) * 0.009], 0.0024, 9);
  for (let k = 0; k < 3; k++) {
    const z = (k - 1) * 0.049;
    axle(p, M.gun, [0.011, -0.023, z], [0.021, -0.023, z], 0.019, 0.019, 15);
    axle(p, key[k * 2], [0.02, -0.023, z], [0.027, -0.023, z], 0.013, 0.012, 11);
    box(p, M.black, [0.028, -0.023, z], [0.005, 0.022, 0.007], 0, [0.984 * k, 0, 0]);
  }
}
function halo(car, M, D) {
  const g = group(car, 'Halo | titanium frame with aerodynamic fairing'),
    c = D.seat,
    h = D.rimHeight;
  const shape = stations([
    [-0.356, 0.078, 0.006],
    [-0.273, 0.133, 0.058],
    [-0.183, 0.174, 0.164],
    [-0.093, 0.185, 0.247],
    [0.002, 0.164, 0.289],
    [0.201, 0.132, 0.297],
    [0.422, 0.094, 0.276],
  ]);
  const colour = D.w11 ? M.satin : M.base;
  blade(
    g,
    M.satin,
    [
      [c - 0.432, h - 0.012, 0],
      [c - 0.364, h + 0.068, 0],
      [c - 0.246, h + 0.161, 0],
    ],
    (t) => 0.011 + 0.028 * t,
    0.032,
    [0, 0, 1],
    16
  );
  ball(g, colour, [c - 0.237, h + 0.143, 0], [0.085, 0.031, 0.118]);
  for (let sign of [-1, 1]) {
    const sample = (x, a, d = 0) => {
      const [p, y, z] = shape(x),
        b = 0.023 + 0.003 * Math.cos(a * 2),
        n = x < -0.18 ? 0.04 : 0.024;
      return [x + c, h + y + (b + d) * Math.cos(a), sign * (z + (n + d) * Math.sin(a))];
    };
    surface(g, colour, 58, 18, (u, t) => sample(mix(-0.331, 0.407, u), tau * t), sign < 0, true);
    ball(g, M.satin, sample(0.397, pi), [0.059, 0.039, 0.028], 18);
    for (let a of [0, 0.74])
      pipe(
        g,
        M.carbon,
        Array.from({ length: 24 }, (_, i) => sample(-0.188 + i * 0.022, a, 0.006)),
        0.0049,
        39,
        6
      );
    const word = D.mcl ? '+Google' : D.rb21 ? '+inter.mx' : '+TIBCO';
    M.mark(
      g,
      word,
      (u, t) => sample(0.013 + 0.18 * sign * (u - 0.5), 1.24 - 0.784 * (t - 0.5), 0.0021),
      20,
      7
    );
    if (D.w11)
      pipe(
        g,
        M.turq,
        Array.from({ length: 22 }, (_, i) => sample(-0.185 + i * 0.023, 1.938, 0.0006)),
        0.0027,
        36,
        6
      );
  }
  if (D.mcl)
    M.mark(
      g,
      'chrome',
      (u, t) => [c - 0.263 + (t - 0.5) * 0.058, h + 0.177 + 0.011 * (t - 0.5), 0.059 * (u - 0.5)],
      12,
      10
    );
  else if (D.rb21)
    M.mark(
      g,
      'twins',
      (u, t) => [c - 0.258 + (t - 0.5) * 0.053, h + 0.177 + 0.012 * (t - 0.5), 0.134 * (u - 0.5)],
      18,
      9
    );
}
function mirrors(g, M, D) {
  const [x, y, z] = D.mirror;
  for (let s of [1, -1]) {
    const size = D.modern ? 0.192 : 0.147,
      thick = D.modern ? 0.049 : 0.065;
    const cap = D.w11 ? M.satin : D.mcl ? M.blue : M.base;
    if (D.ferrari || D.rb7 || D.w06) {
      blade(
        g,
        M.base,
        [
          [x + 0.031, 0.552, s * 0.213],
          [x + 0.018, y - 0.065, s * (z - 0.111)],
          [x, y - 0.012, s * (z - 0.021)],
        ],
        0.021,
        0.009
      );
      blade(
        g,
        M.base,
        [
          [x + 0.055, 0.601, s * 0.235],
          [x + 0.041, 0.613, s * 0.304],
          [x + 0.03, y - 0.017, s * z],
        ],
        0.017,
        0.006
      );
    } else {
      blade(
        g,
        M.satin,
        [
          [x - 0.056, 0.664, 0.244 * s],
          [x - 0.031, y - 0.049, 0.38 * s],
          [x, y - 0.037, z * s],
        ],
        0.054,
        0.007
      );
      blade(
        g,
        M.base,
        [
          [x + 0.127, 0.589, (z - 0.028) * s],
          [x + 0.104, 0.662, (z - 0.028) * s],
          [x, y - 0.021, z * s],
        ],
        0.019,
        0.007
      );
      if (D.modern) {
        blade(
          g,
          M.satin,
          [
            [x - 0.056, y - 0.037, (z - 0.146) * s],
            [x - 0.04, y - 0.034, (z - 0.071) * s],
            [x + 0.03, y - 0.035, (z + 0.103) * s],
          ],
          0.04,
          0.005
        );
      }
    }
    box(g, cap, [x, y, s * z], [0.073, thick, size], 0.012, [0, -s * 0.095, 0]);
    box(g, M.black, [x + 0.036, y, s * (z + 0.004)], [0.008, thick - 0.007, size - 0.018], 0.003, [
      0,
      -s * 0.095,
      0,
    ]);
    box(g, M.metal, [x + 0.041, y, s * (z + 0.005)], [0.004, thick - 0.013, size - 0.025], 0.002, [
      0,
      -s * 0.095,
      0,
    ]);
    if (D.w11 || D.w06)
      box(g, M.turq, [x - 0.037, y - 0.004, s * z], [0.002, 0.017, size * 0.9], 0, [0, -s * 0.095, 0]);
    if (D.rb21 || D.mcl || D.ferrari)
      M.mark(
        g,
        D.rb21 ? 'twins' : D.mcl ? '+allwyn' : 'vodafone',
        (u, v) => {
          let w = (D.ferrari ? 0.047 : 0.12) * (u - 0.5);
          return [x - 0.0379 - 0.095 * w * s, y + (v - 0.5) * 0.029, s * z + w];
        },
        14,
        7
      );
  }
}
export function driverCell(car, M, D) {
  const g = group(car, 'Cockpit | seat, harness, controls and mirrors'),
    c = D.seat,
    y = D.rimHeight;
  box(g, M.black, [c + 0.047, 0.294, 0], [0.68, 0.246, 0.43], 0.051);
  box(g, M.belt, [c + 0.245, y - 0.158, 0], [0.107, 0.409, 0.315], 0.034, [0, 0, -0.239]);
  for (let s of [1, -1]) {
    const p = group(g, 'Bolster and shoulder belt ' + s);
    shell(
      p,
      M.belt,
      [
        [c - 0.231, 0.442, 0.321, 0.028, 0.63, s * 0.146],
        [c - 0.084, 0.511, 0.349, 0.049, 0.7, 0.146 * s],
        [c + 0.127, 0.522, 0.369, 0.05, 0.7, 0.141 * s],
        [c + 0.297, y + 0.005, 0.47, 0.051, 0.72, 0.139 * s],
      ],
      { steps: 28, sides: 24 }
    );
    const strap = (a, t) => [
      c - 0.076 + 0.314 * t,
      0.438 + (y - 0.398) * t * t,
      s * (0.036 + 0.041 * clamp(t * 2) + 0.052 * (a - 0.5)),
    ];
    const strapMat = D.ferrari ? M.red : D.rb7 ? M.blue : M.belt;
    surface(p, strapMat, 5, 32, strap, s > 0);
    for (let a of [0, 1])
      pipe(
        p,
        M.black,
        Array.from({ length: 18 }, (_, i) => strap(a, i / 17)),
        0.00145,
        23,
        5
      );
    const [X, Y, Z] = strap(0.5, 0.453);
    box(p, M.metal, [X, Y, Z], [0.041, 0.008, 0.058], 0.002, [0, 0, 0.49]);
    box(p, M.belt, [X, Y + 0.004, Z], [0.032, 0.007, 0.046], 0.002, [0, 0, 0.49]);
    M.mark(
      p,
      '+Sabelt',
      (u, t) => {
        let [x, h, z] = strap(0.5 + (u - 0.5) * 0.625 * s, 0.742 + (t - 0.5) * 0.234);
        return [x, h + 0.002, z];
      },
      6,
      10
    );
    blade(
      p,
      M.black,
      [
        [c - 0.101, 0.428, 0.026 * s],
        [c - 0.133, 0.422, 0.087 * s],
        [c - 0.169, 0.42, 0.151 * s],
      ],
      0.024,
      0.005
    );
    pipe(
      p,
      M.satin,
      [
        [c - 0.19, y, 0.156 * s],
        [c + 0.076, y + 0.024, 0.171 * s],
        [c + 0.22, y + 0.067, 0.146 * s],
        [c + 0.29, y + 0.069, 0.042 * s],
      ],
      0.011,
      26,
      8
    );
  }
  ball(g, M.red, [c - 0.058, 0.448, 0], [0.034, 0.01, 0.037]);
  axle(g, M.gun, [c - 0.058, 0.449, 0], [c - 0.058, 0.457, 0], 0.024, 0.024, 12);
  ball(g, M.base, [c + 0.337, y + 0.065, 0], [0.089, 0.088, 0.201]);
  ball(g, M.black, [c + 0.253, y + 0.051, 0], [0.04, 0.056, 0.147]);
  instrumentPanel(g, M, D);
  mirrors(g, M, D);
  if (D.halo) halo(car, M, D);
}
