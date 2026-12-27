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
import { flank } from './graphics.js';

// Smooth interpolation through the crown, outer shoulder, flank and undercut of each section.
function catmull(points, t) {
  const i = clamp(Math.floor(t), 0, points.length - 2),
    f = t - i;
  const a = points[Math.max(i - 1, 0)],
    b = points[i],
    c = points[i + 1],
    d = points[Math.min(i + 2, points.length - 1)];
  return b.map(
    (p, j) =>
      p +
      f * 0.5 * (c[j] - a[j] + f * (2 * a[j] - 5 * p + 4 * c[j] - d[j] + f * (3 * (p - c[j]) + d[j] - a[j])))
  );
}
function panelDecals(g, D, M, point, s) {
  const labels = D.ferrari
    ? [
        ['shell', 1.44, 4.108, 0.343, 2.245],
        ['+vodafone', 1.115, 3.158, 0.421, 0.613],
        ['+AMD', 1.778, 3.178, 0.231, 0.41],
      ]
    : D.rb7
      ? [
          ['rb', 1.616, 3.983, 1.039, 2.54],
          ['+PEPE JEANS', 1.112, 2.34, 0.245, 0.41],
        ]
      : D.w06
        ? [['+PETRONAS', 1.816, 4.027, 0.856, 1.041]]
        : D.w11
          ? [
              ['+PETRONAS', 1.898, 3.931, 0.741, 1.025],
              ['+AMD', 1.645, 2.11, 0.155, 0.266],
            ]
          : D.rb21
            ? [
                ['oracle', 1.846, 4.023, 1.109, 1.49],
                ['+SIEMENS', 1.999, 5.239, 0.242, 0.308],
                ['+HRC', 2.255, 4.976, 0.119, 0.319],
              ]
            : [
                ['okx', 1.956, 4.052, 0.556, 1.41],
                [':VELO', 1.357, 3.716, 0.287, 0.783],
                [':Dropbox Team', 2.725, 3.824, 0.168, 0.432],
              ];
  for (let [key, x, t, w, h] of labels)
    M.mark(g, key, (u, v) => point(x + (u - 0.5) * w * s, t - (v - 0.5) * h, 0.00195), 36, 19);
}
function scoops(g, D, M, s, point) {
  // Sculpted add-on chimneys, shelves and turning vanes of the V10 bodywork.
  const L = D.lip;
  if (D.ferrari) {
    const p = group(g, 'Exhaust fairing and radiator chimney');
    const chimney = (materialPart) =>
      surface(
        p,
        materialPart,
        27,
        24,
        (u, q) => {
          const a = q * tau,
            x = 1.68 + 0.128 * u,
            y = 0.479 + 0.265 * u,
            z = (0.483 + 0.041 * u) * s;
          return [
            x + (0.149 - 0.052 * u) * pow(Math.cos(a), 0.77),
            y + 0.013 * Math.cos(a),
            z + s * (0.049 - 0.009 * u) * pow(Math.sin(a), 0.69),
          ];
        },
        s < 0,
        true
      );
    chimney(M.red);
    ball(p, M.black, [1.808, 0.744, 0.524 * s], [0.092, 0.007, 0.038], 20);
    ball(p, M.satin, [1.804, 0.748, 0.527 * s], [0.065, 0.006, 0.029], 15);
    pipe(
      p,
      M.red,
      [
        [1.713, 0.729, 0.524 * s],
        [1.766, 0.736, 0.485 * s],
        [1.876, 0.748, 0.49 * s],
        [1.901, 0.757, 0.524 * s],
        [1.865, 0.755, 0.562 * s],
        [1.784, 0.745, 0.563 * s],
      ],
      0.0049,
      43,
      6,
      true
    );
    blade(
      p,
      M.red,
      [
        [1.895, 0.402, s * 0.534],
        [1.853, 0.653, s * 0.557],
        [1.9, 0.708, 0.678 * s],
        [1.954, 0.565, 0.751 * s],
      ],
      0.079,
      0.0075
    );
    M.mark(
      p,
      '+vodafone',
      (u, v) => [1.815 + s * 0.16 * (u - 0.5), 0.674 + 0.052 * (v - 0.5), s * 0.571],
      12,
      5
    );
    for (let i = 0; i < 7; i++) {
      const x = 1.856 + i * 0.036;
      blade(
        p,
        M.black,
        [point(x, 1.021, 0.003), point(x + 0.025, 1.405, 0.011), point(x + 0.067, 1.79, 0.003)],
        0.012,
        0.004,
        [1, 0, 0],
        8
      );
    }
    const T = D.base;
    for (let i = 0; i < 2; i++) {
      const x = T - 0.753 + 0.075 * i;
      blade(
        p,
        M.red,
        [
          [x, 0.249, 0.449 * s],
          [x + 0.103, 0.411, 0.419 * s],
          [x + 0.147, 0.541, 0.412 * s],
          [x + 0.153, 0.587, 0.531 * s],
        ],
        0.103 - i * 0.023,
        0.009,
        [1, 0, 0],
        9
      );
    }
    blade(
      p,
      M.red,
      [
        [T - 0.621, 0.616, 0.269 * s],
        [T - 0.635, 0.612, 0.463 * s],
        [T - 0.613, 0.599, 0.704 * s],
      ],
      0.119,
      0.014
    );
    plate(
      p,
      M.red,
      [
        [T - 0.731, 0.596],
        [T - 0.656, 0.646],
        [T - 0.532, 0.613],
        [T - 0.471, 0.535],
        [T - 0.513, 0.438],
        [T - 0.735, 0.47],
      ],
      [0, 0, 0.69 * s],
      0.009,
      0.003
    );
    M.mark(p, 'B', (u, v) => [T - 0.619 + 0.105 * (u - 0.5) * s, 0.541 + (v - 0.5) * 0.064, 0.698 * s], 9, 8);
    blade(
      p,
      M.red,
      [
        [T - 0.589, 0.594, 0.369 * s],
        [T - 0.67, 0.412, 0.491 * s],
        [T - 0.722, 0.253, 0.546 * s],
      ],
      0.074,
      0.009,
      [1, 0, 0]
    );
    axle(p, M.gun, [T - 0.754, 0.333, 0.328 * s], [T - 0.682, 0.459, 0.337 * s], 0.047, 0.047, 28, true);
    ring(p, M.metal, [T - 0.682, 0.459, 0.337 * s], 0.045, 0.002, 'y', 42, 6);
  } else if (D.rb7 || D.w06 || D.w11) {
    const z = D.w11 ? 0.744 : 0.688,
      h = D.w11 ? 0.61 : D.rb7 ? 0.622 : 0.631;
    const x = D.w11 ? 1.222 : D.rb7 ? 0.883 : 1.139;
    const board = (x0, z0, w, d, mat) => {
      const curve = (t) => [
        x0 + 0.056 * (t - 0.4) ** 2 - 0.076 * t,
        0.128 + t * (h - 0.128),
        s * (z0 - d * (t - 0.7) ** 2),
      ];
      surface(
        g,
        mat,
        8,
        31,
        (u, t) => {
          const [x, y, z] = curve(t);
          return [x + w * (u - 0.5), y, z + s * 0.014 * Math.sin(pi * u)];
        },
        s > 0
      );
      pipe(
        g,
        mat,
        Array.from({ length: 11 }, (_, i) => {
          let [x, y, z] = curve(i * 0.1);
          return [x - w * 0.5, y, z];
        }),
        0.004,
        23,
        6
      );
      return (u, t) => {
        const [x, y, z] = curve(t);
        return [x + s * w * (u - 0.5), y, z + s * (0.014 * Math.sin(pi * u) + 0.0015)];
      };
    };
    let label = board(
      x,
      z,
      D.rb7 ? 0.107 : D.w06 ? 0.159 : 0.164,
      D.w11 ? 0.097 : 0.19,
      D.w11 ? M.satin : M.base
    );
    blade(
      g,
      D.rb7 ? M.base : D.w11 ? M.satin : M.silver,
      [
        [x - 0.055, h, z * s],
        [x - 0.122, h + 0.019, 0.559 * s],
        [x - 0.133, h + 0.016, 0.435 * s],
      ],
      0.06,
      0.008
    );
    if (!D.rb7) {
      M.mark(g, 'petro', (u, t) => label(0.5 + (u - 0.5) * 0.677, 0.675 + (t - 0.5) * 0.284), 16, 16);
      if (D.w06) M.mark(g, ':PETRONAS', (u, t) => label(0.5 + (u - 0.5) * 0.8, 0.475 + (t - 0.5) * 0.052));
      if (D.w11) M.mark(g, '+AMD', (u, t) => label(0.5 + (u - 0.5) * 0.797, 0.876 + (t - 0.5) * 0.074));
    } else M.mark(g, 'number', (u, t) => label(0.5 + (u - 0.5) * 0.74, 0.84 + (t - 0.5) * 0.215));
    if (D.w11) {
      for (let k = 0; k < 4; k++)
        board(1.279 - 0.046 * k, 0.636 - 0.043 * k, 0.043, 0.099, k === 2 ? M.turq : M.satin);
      for (let k = 0; k < 9; k++) {
        let x0 = L - 0.469 + 0.041 * k,
          h = 0.38 - 0.013 * k;
        blade(
          g,
          M.carbon,
          [
            [x0, 0.117, s * 0.527],
            [x0 + 0.061, h * 0.674, 0.537 * s],
            [x0 + 0.04, h, 0.597 * s],
          ],
          0.012,
          0.004,
          [1, 0, 0],
          7
        );
      }
    }
    if (D.rb7) {
      for (let i = 0; i < 2; i++) {
        blade(
          g,
          M.base,
          [
            [0.757, 0.153, 0.439 * s],
            [0.969, 0.278, 0.543 * s],
            [1.031, 0.318, 0.616 * s],
          ],
          0.125,
          0.011
        );
      }
      plate(
        g,
        M.base,
        [
          [0.68, 0.139],
          [0.72, 0.284],
          [1.062, 0.368],
          [1.042, 0.125],
        ],
        [0, 0, 0.692 * s],
        0.009,
        0.003
      );
      M.mark(
        g,
        'rauch',
        (u, v) => [0.874 + (u - 0.5) * 0.279 * s, 0.223 + (v - 0.5) * 0.107, 0.701 * s],
        16,
        9
      );
      blade(
        g,
        M.base,
        [
          [1.29, 0.561, 0.548 * s],
          [1.381, 0.623, 0.533 * s],
          [1.559, 0.627, 0.422 * s],
        ],
        0.082,
        0.007
      );
    }
  } else {
    const ridge = D.rb21 ? 1.285 : 1.356;
    for (let i = 0; i < 2; i++)
      blade(
        g,
        M.satin,
        [
          point(ridge - 0.11, 0.434 + 0.12 * i, 0.004),
          point(ridge, 0.691 + 0.121 * i, 0.014),
          point(ridge + 0.128, 1.006 + 0.064 * i, 0.003),
        ],
        0.014,
        0.003,
        [0, 1, 0],
        8
      );
    for (let i = 0; i < 3; i++) {
      let x = L + 0.015 + i * 0.036;
      blade(
        g,
        M.carbon,
        [point(x + 0.137, 5.48, -0.013), [x + 0.134, 0.324, 0.457 * s], [x + 0.208, 0.29, 0.538 * s]],
        0.029,
        0.0056,
        [0, 1, 0],
        8
      );
    }
  }
}
export function sidepods(car, M, D) {
  const sample = stations(D.pods),
    end = D.lip + D.pods.at(-1)[0];
  for (let s of [1, -1]) {
    const g = group(car, (s > 0 ? 'Left' : 'Right') + ' | sculpted pontoon');
    const point = (x, t, gap = 0) => {
      const [, w, h, l, y, b, z] = sample(x - D.lip);
      const progress = ease(D.lip + 1.19, end - 0.04, x);
      let inner = mix(0.206, 0.04, progress);
      const width = w - inner,
        top = mix(0.073, 0.024, progress),
        q = ease(D.lip + 0.354, D.lip, x);
      const opening = D.modern ? D.inlet * q * 0.138 : 0;
      const pts = [
        [inner, h - 0.026],
        [inner + width * 0.348, h + (D.rb7 ? 0.013 : 0.004)],
        [w - top * 1.86, l + opening],
        [w - top * 0.518, l - (l - y) * 0.171 + opening * 0.5],
        [w, y],
        [w - (w - z) * 0.111, mix(y, b, 0.621)],
        [mix(z, w, D.modern ? 0.533 : 0.64), b + 0.014],
        [z + 0.031, b],
        [z, b + 0.043],
        [z - 0.023, b + 0.72 * (h - b)],
        [inner, h - 0.026],
      ];
      let [zz, yy] = catmull(pts, t);
      if (D.modern) {
        const channel = D.rb21 ? 0.051 : 0.038;
        yy -=
          channel *
          Math.exp(-(((t - 1.483) / 0.71) ** 2)) *
          ease(0.09, 0.65, x - D.lip) *
          ease(1.992, 1.15, x - D.lip);
      }
      const shift = (D.inlet * ease(2.67, 6.23, t) + 0.049 * ease(2.51, 0.73, t) + 0.087 * (zz - 0.28)) * q;
      return [
        x + shift,
        yy + gap * Math.cos((t - 1.86) * 0.702),
        s * (zz + gap * Math.sin((t - 1.86) * 0.702)),
      ];
    };
    surface(g, M.pod, 92, 57, (u, t) => flank(M.pod, point(mix(D.lip, end, u), 6.982 * t)), s < 0);
    surface(g, M.carbon, 64, 27, (u, t) => point(mix(D.lip, end, u), mix(6.982, 10, t)), s < 0);
    const centre = [0.434, D.pods[0][4]];
    const aperture = (u, t) => {
      let [x, y, z] = point(D.lip, t * 10);
      return [
        x + 0.023 * u,
        mix(y, centre[1], u * (D.modern ? 0.211 : 0.155)),
        mix(z, centre[0] * s, u * 0.141),
      ];
    };
    surface(g, M.pod, 5, 78, (u, t) => flank(M.pod, aperture(u, t)), s > 0, true);
    surface(
      g,
      M.black,
      12,
      78,
      (u, t) => {
        let [x, y, z] = aperture(1, t);
        return [x + u * 0.285, mix(y, 0.475, u), mix(z, 0.386 * s, u)];
      },
      s > 0,
      true
    );
    pipe(
      g,
      M.satin,
      Array.from({ length: 46 }, (_, i) => aperture(0.98, i / 46)),
      0.004,
      86,
      6,
      true
    );
    for (let i = 0; i < 5; i++) {
      let p = aperture(0.993, 0.421 + 0.026 * i);
      blade(
        g,
        M.black,
        [
          [p[0] + 0.01, p[1], p[2]],
          [p[0] + 0.102, p[1], 0.45 * s],
          [p[0] + 0.105, p[1] - 0.009, 0.312 * s],
        ],
        0.028,
        0.0036
      );
    }
    shell(
      g,
      M.black,
      [
        [D.lip - 0.022, 0.581, 0.193, 0.048, 0.68, 0.213 * s],
        [D.lip + 0.182, 0.594, 0.133, 0.069, 0.685, 0.238 * s],
        [D.lip + 0.568, 0.551, 0.135, 0.094, 0.698, 0.241 * s],
        [end - 0.489, 0.393, 0.138, 0.063, 0.685, 0.171 * s],
        [end, 0.376, 0.241, 0.062, 0.7, 0.103 * s],
      ],
      { steps: 40, sides: 22 }
    );
    surface(
      g,
      M.black,
      4,
      72,
      (u, t) => {
        let [x, y, z] = point(end, t * 10);
        return [x + 0.006 * u, mix(y, 0.44, u), mix(z, 0.121 * s, u)];
      },
      s > 0,
      true
    );
    // Flush service panels, fasteners and cooling outlets.
    const points = [
      [0.38, 2.021],
      [0.497, 2.212],
      [0.772, 2.277],
      [1.08, 2.191],
      [1.252, 2.014],
      [1.169, 1.834],
      [0.858, 1.804],
      [0.495, 1.815],
    ];
    const seam = points.map(([x, q]) => point(D.lip + x, q, 0.0007));
    pipe(g, M.gun, seam, 0.0007, 54, 5, true);
    for (let p of seam) ball(g, M.gun, p, [0.0026, 0.0022, 0.0025], 8);
    panelDecals(g, D, M, point, s);
    scoops(g, D, M, s, point);
  }
}
