import {
  pi,
  tau,
  group,
  mix,
  clamp,
  ease,
  pow,
  box,
  ball,
  pipe,
  surface,
  blade,
  plate,
  axle,
} from '../geometry.js';

// Spanwise variation in sweep, camber, chord and thickness. Sample the actual
// airfoil surface again for the artwork so it follows both twist and bending.
function foil(parent, mat, z0, z1, profile, steps = 33, offset = [0, 0]) {
  function point(z, t, sign = 1) {
    const [x0, x1, y0, y1, bend, radius] = profile(Math.abs(z));
    const t0 = clamp(t),
      full = 4 * t0 * (1 - t0);
    const y = mix(y0, y1, t0) + bend * full + sign * radius * (Math.sqrt(full) * (1.46 - 0.97 * t0) + 0.048);
    return [mix(x0, x1, t0) - offset[0], y - offset[1], z];
  }
  surface(
    parent,
    mat,
    38,
    steps,
    (u, t) => point(mix(z0, z1, t), 0.5 - 0.5 * Math.cos(u * tau), u > 0.5 ? -1 : 1),
    z1 < z0,
    false,
    true
  );
  for (let z of [z0, z1])
    surface(
      parent,
      mat,
      21,
      2,
      (u, t) => {
        const p = point(z, u);
        p[1] = mix(point(z, u, -1)[1], p[1], t);
        return p;
      },
      z > 0
    );
  return point;
}
function lettering(g, M, key, fn, z, w, a, b, back = false) {
  M.mark(
    g,
    key,
    (u, t) => {
      let p = fn(z + (u - 0.5) * w * (back ? -1 : 1), mix(a, b, t), back ? -1 : 1);
      p[1] += back ? -0.0018 : 0.0015;
      return p;
    },
    29,
    10
  );
}
function frontShape(D, k, z) {
  const w = D.frontSpan,
    t = z / w;
  let x = D.tip,
    h = 0.08,
    profile;
  if (D.ferrari) {
    x += 0.125 * t ** 1.66;
    h = 0.095 + 0.078 * ease(0.132, 0.487, z) - 0.052 * ease(0.511, 0.706, z);
    profile = [
      [0, 0.207, h, h + 0.016, -0.018, 0.009],
      [0.191, 0.293, h + 0.022, h + 0.061, -0.011, 0.0069],
      [0.276, 0.378, h + 0.07, h + 0.111, -0.009, 0.007],
    ];
  } else if (D.rb7 || D.w06) {
    const b = ease(0.205, 0.61, z),
      c = ease(0.656, w, z);
    x += 0.115 * t ** 1.5 - 0.039 * c;
    h = 0.076 + 0.014 * b - 0.013 * c;
    profile = [
      [0, 0.195, h, h + 0.018, -0.018, 0.012],
      [0.184, 0.304, h + 0.027, h + 0.04 + b * 0.025, -0.008, 0.0085],
      [0.292, 0.397, h + 0.052 + b * 0.029, h + 0.098 + b * 0.031 - c * 0.029, -0.01, 0.007],
      [0.376, 0.481, h + 0.092 + b * 0.05 - c * 0.022, h + 0.134 + b * 0.073 - c * 0.035, -0.012, 0.007],
      [0.465, 0.537, h + 0.156 + b * 0.067 - c * 0.048, h + 0.193 + b * 0.089 - c * 0.057, -0.012, 0.0051],
    ];
  } else if (D.w11) {
    x += 0.182 * t ** 1.31 - 0.044 * ease(0.741, 0.991, z);
    h = 0.08 + 0.026 * ease(0.147, 0.523, z) - 0.025 * ease(0.644, 0.941, z);
    let a = 0.051 * ease(0.119, 0.388, z) - 0.081 * ease(0.484, 0.928, z);
    profile = [
      [0, 0.216, h, h + 0.011, -0.015, 0.011],
      [0.203, 0.321, h + 0.021, h + 0.061 + a * 0.1, -0.012, 0.008],
      [0.31, 0.398, h + 0.062 + a * 0.11, h + 0.103 + a * 0.32, -0.007, 0.0071],
      [0.384, 0.465, h + 0.107 + a * 0.35, h + 0.144 + a * 0.61, -0.009, 0.006],
      [0.45, 0.545, h + 0.152 + a * 0.69, h + 0.195 + a, -0.008, 0.0065],
    ];
  } else {
    x += (D.rb21 ? 0.231 : 0.209) * t ** 1.47 - (D.rb21 ? 0.03 : 0.019) * ease(0.7, w, z);
    h = (D.rb21 ? 0.063 : 0.082) + 0.041 * ease(0.13, 0.636, z) - 0.027 * ease(0.699, 0.938, z);
    const a = (D.rb21 ? 0.084 : 0.064) * ease(0.115, 0.552, z) - 0.087 * ease(D.rb21 ? 0.54 : 0.61, 0.936, z);
    const us = D.mcl ? 0.054 : 0.029;
    profile = [
      [0, 0.196, h, h + 0.019, -0.014, 0.011],
      [0.187, 0.32, h + 0.03, h + 0.058 + a * 0.125, -0.011, 0.009],
      [0.305, 0.439, h + 0.073 + a * 0.14, h + 0.111 + a * 0.42, -0.013, 0.008],
      [0.416, 0.539 + us * (1 - t), h + 0.117 + a * 0.44, h + 0.166 + a, -0.014, 0.007],
    ];
  }
  const [a, b, c, d, e, f] = profile[k];
  return [x + a, x + b, c, d, e, f];
}
function highCascade(parent, M, D, s) {
  const z = D.frontSpan,
    inside = D.rb7 ? 0.372 : 0.46;
  for (let k = 0; k < (D.rb7 ? 2 : 3); k++) {
    const plane = foil(
      parent,
      D.rb7 ? M.base : k === 0 ? M.satin : M.carbon,
      s * (inside + k * 0.048),
      s * (z - 0.027),
      (v) => {
        const q = (v - inside) / (z - inside),
          a = D.tip + 0.048 + 0.085 * k + 0.06 * q;
        return [a, a + 0.101, 0.176 + 0.032 * k + 0.027 * q, 0.196 + 0.044 * k + 0.032 * q, -0.008, 0.005];
      },
      21
    );
    if (k === 0 && D.rb7)
      lettering(parent, M, s < 0 ? 'red' : 'bullword', plane, 0.646 * s, 0.274, 0.015, 0.981);
  }
  const x = D.tip + 0.089;
  plate(
    parent,
    M.carbon,
    [
      [x - 0.047, 0.127],
      [x + 0.023, 0.217],
      [x + 0.145, 0.282],
      [x + 0.237, 0.284],
      [x + 0.199, 0.1],
      [x + 0.039, 0.086],
    ],
    [0, 0, s * inside],
    0.004,
    0.001
  );
  for (let k = 0; k < 3; k++) {
    const zz = inside + 0.113 * k;
    blade(
      parent,
      M.satin,
      [
        [x + 0.026, 0.087, zz * s],
        [x + 0.046, 0.16, zz * s],
        [x + 0.117, 0.256, zz * s],
      ],
      0.013,
      0.004,
      [1, 0, 0]
    );
  }
}
function tips(parent, M, D, s) {
  const z = D.frontSpan,
    start = D.tip,
    accent = D.mcl ? M.accent : D.ferrari ? M.red : D.rb7 ? M.base : M.carbon;
  let pts;
  if (D.ferrari)
    pts = [
      [0.099, 0.074],
      [0.12, 0.266],
      [0.153, 0.283],
      [0.246, 0.245],
      [0.374, 0.259],
      [0.452, 0.187],
      [0.501, 0.091],
      [0.38, 0.066],
    ];
  else if (D.rb7 || D.w06)
    pts = [
      [0.051, 0.059],
      [0.075, 0.253],
      [0.164, 0.26],
      [0.29, 0.25],
      [0.494, 0.209],
      [0.542, 0.172],
      [0.559, 0.066],
      [0.307, 0.051],
    ];
  else if (D.w11)
    pts = [
      [0.125, 0.073],
      [0.136, 0.269],
      [0.222, 0.274],
      [0.32, 0.292],
      [0.56, 0.272],
      [0.653, 0.222],
      [0.681, 0.076],
      [0.446, 0.053],
    ];
  else
    pts = [
      [0.164, 0.093],
      [0.224, 0.129],
      [0.263, 0.184],
      [0.294, 0.276],
      [0.345, 0.336],
      [0.402, 0.383],
      [0.526, 0.39],
      [0.683, 0.424],
      [0.698, 0.147],
      [0.633, 0.105],
      [0.338, 0.077],
    ];
  const world = pts.map(([x, y]) => [x + start, y]);
  const skin = D.ferrari ? M.red : D.rb7 ? M.base : M.carbon;
  plate(parent, skin, world, [0, 0, s * (z - 0.016)], 0.008, 0.002);
  const centre = start + (D.ferrari ? 0.259 : D.rb7 || D.w06 ? 0.25 : D.w11 ? 0.374 : 0.482);
  const key = D.ferrari ? '+vodafone' : D.rb7 ? 'total' : D.mercedes ? 'iwc' : D.mcl ? 'workday' : 'mobil';
  const h = D.modern ? 0.278 : D.w11 ? 0.173 : 0.181;
  if (D.mcl) {
    plate(
      parent,
      accent,
      [
        [start + 0.229, 0.133],
        [start + 0.355, 0.319],
        [start + 0.428, 0.365],
        [start + 0.684, 0.395],
        [start + 0.677, 0.217],
        [start + 0.538, 0.175],
      ],
      [0, 0, s * (z - 0.008)],
      0.003,
      0.002
    );
  }
  M.mark(
    parent,
    key,
    (u, t) => [
      centre + (u - 0.5) * s * (D.ferrari ? 0.207 : D.w11 ? 0.306 : 0.256),
      h + (t - 0.5) * (D.w11 ? 0.098 : 0.064),
      s * (z - 0.001),
    ],
    19,
    7
  );
  if (D.modern)
    M.mark(
      parent,
      D.rb21 ? 'bull' : 'mc',
      (u, t) => [start + 0.539 + s * (u - 0.5) * 0.113, 0.155 + (t - 0.5) * 0.035, s * (z - 0.003)],
      12,
      4
    );

  for (let k = 0; k < (D.modern ? 2 : 1); k++)
    blade(
      parent,
      skin,
      [
        [world[0][0], world[0][1] + 0.004 + k * 0.034, s * (z - 0.016)],
        [centre, 0.062 + k * 0.071, s * (z - 0.01)],
        [world.at(-2)[0], 0.086 + 0.097 * k, s * z],
      ],
      0.012,
      0.004,
      [0, 0, 1]
    );
  if (D.modern) {
    // Swept return from the mainplane to the raised endplate.
    surface(
      parent,
      M.carbon,
      34,
      12,
      (u, t) => {
        const x = start + 0.168 + 0.507 * u + 0.016 * t;
        return [
          x,
          0.082 + 0.063 * (1 - Math.cos(pi * t * 0.5)) + 0.023 * u,
          s * (z - 0.126 + 0.112 * Math.sin(pi * t * 0.5)),
        ];
      },
      s < 0
    );
  }
  if (D.ferrari) {
    pipe(
      parent,
      M.red,
      [
        [start + 0.102, 0.087, (z - 0.028) * s],
        [start + 0.14, 0.236, (z - 0.028) * s],
        [start + 0.214, 0.266, (z - 0.028) * s],
        [start + 0.307, 0.246, (z - 0.028) * s],
        [start + 0.321, 0.18, (z - 0.028) * s],
      ],
      0.013,
      24,
      8
    );
    blade(
      parent,
      M.red,
      [
        [start + 0.128, 0.074, 0.642 * s],
        [start + 0.26, 0.073, 0.714 * s],
        [start + 0.462, 0.076, 0.726 * s],
      ],
      0.057,
      0.008
    );
  }
}
export function forewing(car, M, D) {
  const g = group(car, 'Front wing | ' + D.frontBlades + ' elements and fences'),
    z = D.frontSpan;
  const base = foil(
    g,
    D.ferrari ? M.white : D.rb7 ? M.base : D.w06 ? M.turq : M.carbon,
    -z + 0.014,
    z - 0.014,
    (x) => frontShape(D, 0, x),
    84
  );
  for (const s of [1, -1]) {
    const elements = [base];
    for (let i = 1; i < D.frontBlades; i++) {
      const z0 = D.ferrari ? 0.068 : D.rb7 || D.w06 ? 0.224 : D.w11 ? 0.194 : 0.09;
      const mat = D.ferrari ? M.white : D.rb7 ? M.base : D.w06 && i >= 2 ? M.silver : M.carbon;
      let f = foil(g, mat, z0 * s, (z - 0.017) * s, (l) => frontShape(D, i, l));
      elements.push(f);
      if (D.mercedes || D.modern) {
        let t = i / (D.frontBlades - 1);
        const a = Array.from({ length: 27 }, (_, j) => f(mix(z0 + 0.004, z - 0.021, j / 26) * s, 0.96));
        pipe(g, D.w11 && t === 1 ? M.turq : D.mcl && i === 2 ? M.accent : M.satin, a, 0.0022, 36, 5);
      }
    }
    if (D.ferrari) {
      lettering(g, M, ':vodafone', elements[2], 0.435 * s, 0.299, 0.064, 0.89);
      lettering(g, M, ':Bridgestone', elements[1], 0.403 * s, 0.294, 0.147, 0.78);
    } else if (D.rb7) {
      lettering(g, M, s < 0 ? 'red' : 'bullword', base, 0.537 * s, 0.562, 0.043, 0.91);
      lettering(g, M, 'twins', elements[3], 0.419 * s, 0.294, 0.084, 0.92);
    } else if (D.mercedes) {
      lettering(g, M, D.w06 ? ':PETRONAS' : '+PETRONAS', elements.at(-1), 0.421 * s, 0.326, 0.122, 0.84);
      lettering(g, M, D.w06 ? ':SYNTIUM' : '+SYNTIUM', elements.at(-2), 0.418 * s, 0.296, 0.165, 0.862);
    } else if (D.rb21) {
      lettering(g, M, s < 0 ? 'red' : 'bullword', base, 0.544 * s, 0.626, 0.052, 0.837);
      lettering(g, M, '+VISA', elements[2], 0.484 * s, 0.387, 0.065, 0.85);
    } else {
      lettering(g, M, 'chromeWord', base, 0.508 * s, 0.313, 0.118, 0.814);
      lettering(g, M, 'okx', elements[2], 0.524 * s, 0.332, 0.01, 0.956);
      lettering(g, M, 'master', base, 0.788 * s, 0.112, 0.153, 0.838);
    }
    tips(g, M, D, s);
    if (D.rb7 || D.w06) highCascade(g, M, D, s);
    // Thin flap spacers and the small adjustable pivots.
    for (let k = 0; k < 3; k++) {
      const a = (D.frontSpan - 0.103 - 0.187 * k) * s;
      const bottom = base(a, 0.796),
        top = elements.at(-1)(a, 0.806);
      const b = elements[1](a, 0.583);
      blade(g, M.gun, [bottom, b, top], 0.012, 0.0031, [1, 0, 0], 7);
      axle(g, M.metal, [top[0], top[1], a - 0.006], [top[0], top[1], a + 0.006], 0.0058, 0.0058, 8);
    }
    const tip = D.nose[0][0],
      fix = D.rb7 ? 0.096 : D.ferrari ? 0.091 : D.modern ? 0.056 : 0.066;
    let Y = D.nose[3][2] + (D.modern ? 0.021 : 0.049);
    const lower = base(s * (D.modern ? 0.088 : 0.116), D.modern ? 0.684 : 0.475);
    blade(
      g,
      D.ferrari ? M.red : D.w06 ? M.silver : M.carbon,
      [lower, [lower[0] + 0.009, mix(lower[1], Y, 0.59), s * fix], [tip + 0.125, Y, fix * s]],
      D.modern ? 0.047 : 0.059,
      0.011,
      [1, 0, 0],
      11
    );
    if (D.modern) {
      surface(
        g,
        M.carbon,
        27,
        16,
        (u, q) => {
          const w = 0.077 + 0.026 * u + 0.034 * q;
          const x = tip - 0.018 + 0.173 * u;
          return [x, 0.197 - 0.096 * q + 0.061 * u, s * w * Math.sin(pi * 0.5 * q)];
        },
        s < 0
      );
      pipe(
        g,
        M.satin,
        [
          [tip - 0.016, 0.164, 0.052 * s],
          [tip + 0.017, 0.107, 0.109 * s],
          [tip + 0.159, 0.123, 0.135 * s],
        ],
        0.007,
        19,
        7
      );
    }
    if (D.ferrari) {
      blade(
        g,
        M.red,
        [
          [tip + 0.085, 0.064, 0.204 * s],
          [tip + 0.121, 0.179, 0.197 * s],
          [tip + 0.153, 0.197, 0.177 * s],
        ],
        0.048,
        0.006
      );
      foil(g, M.satin, 0, 0.206 * s, (x) => [D.tip + 0.018, D.tip + 0.142, 0.046, 0.063, -0.006, 0.006], 19);
    }
    if (D.w11 || D.w06) {
      for (let i = 0; i < (D.w06 ? 3 : 1); i++) {
        let a = z - 0.067 - 0.059 * i;
        const x = D.tip + 0.219;
        plate(
          g,
          M.carbon,
          [
            [x, 0.083],
            [x + 0.123, 0.218],
            [x + 0.245, 0.271],
            [x + 0.311, 0.229],
            [x + 0.326, 0.066],
          ],
          [0, 0, a * s],
          0.003,
          0.0007
        );
      }
    }
  }
}
function rearPanel(g, M, D, s) {
  const w = D.rearSpan,
    T = D.base + D.rearOver,
    H = D.rearTop;
  const mat = D.ferrari ? M.red : D.rb7 ? M.base : D.w06 ? M.silver : M.carbon;
  const key = D.ferrari
    ? '+Bridgestone'
    : D.rb7
      ? 'total'
      : D.mcl
        ? ':Dropbox Team'
        : D.rb21
          ? 'mobil'
          : D.w06
            ? ':EPSON'
            : '+EPSON';
  if (!D.modern) {
    const pts = [
      [T - 0.53, H - 0.031],
      [T - 0.457, H - 0.009],
      [T - 0.306, H + 0.008],
      [T - 0.225, H - 0.047],
      [T - 0.014, H - 0.018],
      [T - 0.013, H - 0.266],
      [T - 0.074, H - 0.4],
      [T - 0.114, 0.264],
      [T - 0.348, 0.244],
      [T - 0.444, 0.346],
      [T - 0.483, H - 0.307],
    ];
    if (D.rb7 || D.ferrari)
      pts.splice(
        0,
        5,
        [T - 0.461, H - 0.024],
        [T - 0.401, H + 0.003],
        [T - 0.199, H - 0.052],
        [T - 0.027, H - 0.018],
        [T - 0.008, H - 0.015]
      );
    if (D.w11) {
      const x = T - 0.024;
      pts.splice(
        0,
        6,
        [T - 0.511, H - 0.033],
        [T - 0.384, H - 0.009],
        [T - 0.296, H - 0.061],
        [T - 0.05, H - 0.016],
        [T - 0.008, H - 0.021],
        [T - 0.073, H - 0.283]
      );
    }
    plate(g, mat, pts, [0, 0, w * s], 0.009, 0.003);
    if (D.rb7 || D.w11) {
      const skin = D.w11 ? M.wine : M.red;
      plate(
        g,
        skin,
        [
          [T - 0.435, H - 0.07],
          [T - 0.047, H - 0.082],
          [T - 0.05, H - 0.158],
          [T - 0.435, H - 0.183],
        ],
        [0, 0, (w + 0.008) * s],
        0.002,
        0.001
      );
    }
    for (let k = 0; k < (D.ferrari ? 1 : 4); k++) {
      let y = H - 0.049 - k * 0.021;
      const a = T - 0.437,
        b = T - 0.226;
      blade(
        g,
        D.w06 ? M.gun : M.satin,
        [
          [a, y - 0.016, (w + 0.011) * s],
          [a + 0.101, y, (w + 0.011) * s],
          [b, y + 0.002, (w + 0.011) * s],
        ],
        0.006,
        0.003,
        [0, 1, 0],
        7
      );
    }
    if (D.w11)
      for (let k = 0; k < 6; k++) {
        const x = T - 0.418 + k * 0.054;
        blade(
          g,
          M.carbon,
          [
            [x, H - 0.258, (w - 0.02) * s],
            [x - 0.018, H - 0.398, (w - 0.028) * s],
            [x + 0.022, 0.232, (w - 0.041) * s],
          ],
          0.026,
          0.006,
          [1, 0, 0]
        );
      }
    if (D.rb7)
      for (let [j, color] of [M.red, M.blue, M.silver].entries()) {
        const y = H - 0.292 - j * 0.028;
        blade(
          g,
          color,
          [
            [T - 0.432, y - 0.071, (w + 0.009) * s],
            [T - 0.205, y - 0.017, (w + 0.009) * s],
            [T - 0.03, y + 0.042, (w + 0.009) * s],
          ],
          0.01,
          0.002,
          [0, 1, 0]
        );
      }
  } else {
    const flank = (a, t) => {
      let b = ease(0.03, 0.659, t),
        x0 = T - 0.36 - 0.201 * b + 0.04 * ease(0.79, 1, t),
        x1 = T - 0.164 + 0.151 * b;
      let z = s * (0.376 + (w - 0.376) * b);
      return [mix(x0, x1, a), mix(0.275, H - 0.026, t) + 0.022 * a - 0.046 * (1 - a) ** 2, z];
    };
    surface(g, M.carbon, 38, 38, flank, s < 0);
    surface(
      g,
      D.mcl ? M.accent : M.base,
      32,
      20,
      (u, t) => {
        let [x, y, z] = flank(u, 0.627 + 0.373 * t);
        return [x, y, z + 0.002 * s];
      },
      s < 0
    );
    const lead = Array.from({ length: 24 }, (_, j) => flank(0.009, j / 23));
    pipe(g, M.satin, lead, 0.007, 36, 7);
    for (let k = 0; k < 2; k++) {
      const cz = s * (w + 0.005);
      blade(
        g,
        M.satin,
        [
          [T - 0.389, H - 0.222, cz],
          [T - 0.286, H - 0.25, cz],
          [T - 0.031, H - 0.245, cz],
        ],
        0.008,
        0.003,
        [0, 1, 0]
      );
    }
    if (D.rb21)
      M.mark(g, '+HONDA', (u, t) => [
        T - 0.289 + 0.218 * s * (u - 0.5),
        H - 0.209 + 0.028 * (t - 0.5),
        s * (w + 0.008),
      ]);
  }
  const x = D.modern ? T - 0.268 : D.w06 ? T - 0.177 : T - 0.238;
  const y = H - (D.rb7 ? 0.125 : D.w06 ? 0.183 : D.ferrari ? 0.152 : D.w11 ? 0.138 : 0.127);
  M.mark(
    g,
    key,
    (u, t) => [
      x + (u - 0.5) * (D.ferrari ? 0.36 : D.w06 ? 0.27 : D.mcl ? 0.319 : 0.298) * s,
      y + (t - 0.5) * (D.mcl ? 0.042 : 0.066),
      s * (w + (D.modern ? 0.006 : 0.016)),
    ],
    19,
    7
  );
  if (D.w11)
    M.mark(g, '+CROWDSTRIKE', (u, t) => [
      T - 0.249 + 0.306 * s * (u - 0.5),
      H - 0.215 + 0.031 * (t - 0.5),
      s * (w + 0.015),
    ]);
  if (D.ferrari)
    M.mark(g, '+vodafone', (u, t) => [
      T - 0.223 + 0.244 * s * (u - 0.5),
      H - 0.254 + (t - 0.5) * 0.049,
      s * (w + 0.013),
    ]);
  if (D.w11 || D.modern) {
    box(g, M.black, [T - 0.02, H - 0.148, s * (w - 0.006)], [0.027, 0.191, 0.029], 0.007);
    for (let i = 0; i < 16; i++)
      box(g, M.led, [T - 0.004, H - 0.217 + i * 0.0095, s * (w - 0.006)], [0.006, 0.005, 0.016]);
  }
}
export function rearwing(car, M, D) {
  const g = group(car, 'Rear wing | beam and endplates'),
    T = D.base + D.rearOver,
    H = D.rearTop,
    w = D.rearSpan;
  const hinge = [T - 0.031, H - 0.012];
  const flap = group(g, D.name + ' | upper flap');
  flap.position.set(hinge[0], hinge[1], 0);
  const span = (z) => ease(0.097, w, z);
  const tint = D.ferrari ? M.white : D.rb7 ? M.base : D.mcl ? M.accent : D.mercedes ? M.turq : M.carbon;
  const primary = foil(
    g,
    D.ferrari ? M.white : D.rb7 ? M.base : M.carbon,
    -w,
    w,
    (z) => {
      const u = span(z);
      let rise = D.modern ? u * (D.mcl ? 0.089 : 0.061) : D.w11 ? 0.031 * u : 0.013 * u;
      return [
        T - (D.modern ? 0.525 : 0.456) + 0.041 * u,
        T - 0.16,
        D.rearLow + rise,
        H - 0.112 + 0.025 * u,
        -0.034,
        0.014,
      ];
    },
    65
  );
  const upper = foil(
    flap,
    tint,
    -w + 0.009,
    w - 0.009,
    (z) => {
      const u = span(z);
      return [
        T - 0.21 + u * (D.modern ? 0.012 : 0),
        T - 0.014,
        H - 0.124 + (D.modern ? 0.033 : 0.011) * u,
        H - 0.006,
        -0.012,
        0.0094,
      ];
    },
    61,
    hinge
  );
  const word = D.ferrari
    ? 'redStripe'
    : D.w06 || D.w11
      ? '+PETRONAS'
      : D.mcl
        ? 'okxB'
        : D.rb21
          ? 'oracle'
          : 'rb';
  lettering(flap, M, word, upper, 0, 1.796 * w, 0.051, 0.962);
  lettering(flap, M, word, upper, 0, 1.764 * w, 0.049, 0.937, true);
  if (D.rb7) lettering(g, M, 'twins', primary, 0, 0.491, 0.137, 0.851);
  if (D.ferrari) lettering(g, M, ':Bridgestone', primary, 0, 0.676, 0.279, 0.716);
  if (D.rb21) lettering(g, M, '+GATE', primary, 0, 0.651, 0.15, 0.712);
  if (D.mcl) lettering(g, M, '+Google', primary, 0, 0.473, 0.179, 0.688);
  for (let s of [-1, 1]) {
    rearPanel(g, M, D, s);
    if (!D.rb7) {
      const z = D.w06 ? 0.024 : D.mcl ? 0.027 : 0.102;
      blade(
        g,
        M.carbon,
        [
          [D.base + 0.105, 0.25, s * z],
          [T - 0.366, 0.46, s * z],
          [T - 0.365, 0.648, s * z],
          [T - 0.399, D.rearLow + 0.061, s * z],
        ],
        (u) => 0.049 + 0.014 * u,
        0.007
      );
    }
    const pivotZ = (w - 0.017) * s;
    axle(
      g,
      M.gun,
      [T - 0.035, H - 0.023, pivotZ - 0.016],
      [T - 0.035, H - 0.023, pivotZ + 0.016],
      0.012,
      0.012,
      14
    );
    if (D.modern || D.rb7 || D.ferrari) {
      const span = D.modern ? 0.437 : w;
      for (let k = 0; k < (D.modern ? 2 : 1); k++)
        foil(
          g,
          M.carbon,
          0,
          s * span,
          (z) => [
            T - 0.412 + 0.054 * k,
            T - 0.153 + 0.019 * k,
            0.314 + 0.078 * k + 0.057 * z,
            0.392 + 0.084 * k + 0.079 * z,
            -0.021,
            0.012,
          ],
          23
        );
    }
  }
  if (!D.ferrari) {
    const post = T - 0.371;
    plate(
      g,
      M.satin,
      [
        [post - 0.042, D.rearLow],
        [post - 0.028, H - 0.027],
        [post + 0.038, H - 0.01],
        [post + 0.064, D.rearLow],
      ],
      [0, 0, 0],
      0.014,
      0.003
    );
    blade(
      g,
      M.carbon,
      [
        [post - 0.044, H - 0.032, 0],
        [post + 0.086, H - 0.031, 0],
        [T - 0.157, H - 0.044, 0],
      ],
      0.012,
      0.022,
      [0, 0, 1]
    );
    axle(g, M.metal, [post + 0.072, H - 0.035, 0], [T - 0.151, H - 0.062, 0], 0.0035, 0.0035, 8);
    for (let z of [-0.16, 0.16]) {
      let seat = primary(z, 0.791);
      axle(g, M.gun, seat, [T - 0.188, H - 0.075, z], 0.0041, 0.0049, 9);
    }
  }
  return D.ferrari ? [] : [{ g: flap, deflection: D.rb7 ? -0.351 : D.w11 ? -0.43 : -0.414 }];
}
