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
function inlet(g, M, D) {
  const [a, b, c] = D.scoop,
    x = D.roll;
  const colour = D.rb7 || D.rb21 ? M.accent : D.w11 ? M.wine : D.mcl ? M.satin : M.base;
  const e = D.rb7 || D.ferrari ? 0.97 : 0.772;
  const lip = x - (D.ferrari ? 0.091 : D.w06 ? 0.12 : D.rb7 ? 0.121 : 0.134);
  function throat(q, t) {
    const Y = pow(Math.cos(t * tau), e),
      Z = pow(Math.sin(t * tau), e);
    const expand = q > 1 ? 1 - 0.17 * ease(1, 1.94, q) : 1;
    const r = (q < 0 ? 1 - 0.155 * ease(0, -1, q) : 1) * expand;
    return [
      lip + 0.295 * Math.max(0, q) * 0.5 + 0.026 * Y + 0.008 * Math.min(1, Math.abs(q)),
      c + b * r * Y,
      slope(Z, Y) * r,
    ];
  }
  function slope(Z, Y) {
    return a * Z * (1 + (D.ferrari ? 0.165 : D.rb7 ? 0.072 : -0.137) * Y);
  }
  surface(g, colour, 18, 54, (u, t) => throat(u * 2.43, t), false, true);
  surface(g, colour, 5, 54, (u, t) => throat(-u, t), true, true);
  surface(
    g,
    M.black,
    6,
    54,
    (u, t) => {
      let [ix, y, z] = throat(-1, t);
      return [ix + 0.018 * u, mix(y, c, u), z * (1 - u)];
    },
    true,
    true
  );
  pipe(
    g,
    M.satin,
    Array.from({ length: 36 }, (_, i) => throat(-0.842, i / 36)),
    0.0031,
    62,
    7,
    true
  );
  if (D.w11 || D.modern) {
    for (let s of [-1, 1])
      blade(
        g,
        M.satin,
        [
          [lip - 0.017, c - b * 0.781, s * a * 0.411],
          [lip + 0.009, c, s * a * 0.434],
          [lip + 0.027, c + b * 0.79, s * a * 0.46],
        ],
        0.014,
        0.004
      );
  }
  for (let s of [-1, 1]) {
    blade(
      g,
      colour,
      [
        [lip - 0.023, 0.672, s * 0.137],
        [lip - 0.004, c - 0.113, s * 0.102],
        [lip + 0.033, c - 0.031, s * a * 0.912],
      ],
      0.05,
      0.012
    );
    if (!D.ferrari && !D.rb7) {
      const p = [lip + 0.054, c - 0.122, s * 0.101],
        k = D.w11 ? 0.053 : 0.043;
      ball(g, M.black, p, [k, 0.029, 0.017], 16);
    }
  }
  const y = D.crown;
  box(g, M.satin, [x + 0.052, y + 0.015, 0], [0.067, 0.076, 0.057], 0.009);
  blade(
    g,
    M.black,
    [
      [x + 0.089, y + 0.058, -0.128],
      [x + 0.065, y + 0.059, 0],
      [x + 0.089, y + 0.058, 0.128],
    ],
    0.045,
    0.017
  );
  for (let s of [1, -1]) {
    box(
      g,
      D.mcl ? M.yellow : D.rb7 || D.ferrari ? M.red : M.gun,
      [x + 0.075, y + 0.058, 0.073 * s],
      [0.075, 0.031, 0.105],
      0.007
    );
    box(g, M.black, [x + 0.079, y + 0.058, 0.126 * s], [0.078, 0.034, 0.009], 0.003);
    axle(g, M.gun, [x + 0.031, y + 0.058, 0.075 * s], [x + 0.038, y + 0.058, 0.075 * s], 0.009, 0.009, 12);
  }
  if (D.rb7 || D.mercedes) {
    for (let s of [-1, 1])
      blade(
        g,
        M.satin,
        [
          [x - 0.034, c - 0.065, 0.073 * s],
          [x + 0.026, c - 0.056, 0.158 * s],
          [x + 0.088, c - 0.049, 0.213 * s],
        ],
        0.03,
        0.007
      );
  }
}
function finStations(D) {
  const q = D.base;
  if (D.rb7)
    return [
      [1.744, 0.957],
      [2.132, 0.94],
      [2.45, 0.906],
      [2.784, 0.87],
      [2.831, 0.552],
      [q - 0.138, 0.444],
    ];
  if (D.w11)
    return [
      [2.021, 1.013],
      [2.56, 1.014],
      [2.861, 0.94],
      [3.14, 0.812],
      [3.455, 0.688],
      [q - 0.014, 0.577],
    ];
  if (D.rb21)
    return [
      [2.166, 1.01],
      [2.408, 0.995],
      [2.68, 0.912],
      [3.166, 0.762],
      [3.338, 0.695],
      [3.344, 0.611],
      [q - 0.116, 0.559],
    ];
  if (D.mcl)
    return [
      [2.062, 1.008],
      [2.315, 1.004],
      [2.629, 0.889],
      [2.921, 0.795],
      [3.24, 0.689],
      [3.268, 0.621],
      [q - 0.071, 0.543],
    ];
  return null;
}
export function engineCover(car, M, D) {
  const g = group(car, 'Engine cover | roll hoop and spine');
  const draw = stations(D.cowl),
    start = D.cowl[0][0],
    end = D.cowl.at(-1)[0];
  const dorsal = finStations(D);
  const atFin = dorsal && stations(dorsal);
  const point = (x, q, s, off = 0) => {
    const [, h, w, b, n] = draw(x);
    const t = clamp(q),
      f = ease(0.5, 1.16, t);
    const width = n + (w - n) * t ** 1.62 + Math.sin(t * pi) * 0.017;
    const bulge = D.modern ? 0.035 : D.w11 ? 0.027 : D.w06 ? 0.022 : 0;
    const extra = bulge * Math.exp(-(((t - 0.644) / 0.201) ** 2) - (x - D.roll - 0.657) ** 2 / 0.503);
    let z = width + extra,
      y = mix(h, b, t);
    if (q > 1) {
      y -= 0.244 * (q - 1);
      z += 0.005 * Math.sin((q - 1) * tau * 1.43);
    }
    return [x, y + off * (1 - f) * 0.6, s * (z + off)];
  };
  const project = (x, y, s, offset = 0.0026) => {
    const [, h, w, b, n] = draw(x);
    if (y >= h) {
      let z = mix(0.0045, n, ease(h + 0.009, h, y));
      return [x, y, s * (z + offset)];
    }
    return point(x, y < b ? 1 + (b - y) / 0.244 : (h - y) / (h - b), s, offset);
  };
  for (let s of [-1, 1]) {
    surface(g, M.engine, 105, 52, (u, v) => flank(M.engine, point(mix(start, end, u), v * 1.48, s)), s < 0);
    surface(
      g,
      M.engine,
      105,
      12,
      (u, v) => {
        let x = mix(start, end, u),
          [, h, w, b, n] = draw(x);
        return flank(M.engine, [x, h + 0.005 * (1 - v * v), s * n * v]);
      },
      s < 0
    );
    if (dorsal) {
      const low = dorsal[0][0],
        high = dorsal.at(-1)[0];
      surface(
        g,
        M.engine,
        105,
        14,
        (u, t) => {
          let x = mix(low, high, u),
            y = draw(x)[1],
            h = Math.max(y, atFin(x)[1]);
          return flank(M.engine, [x, mix(y - 0.061, h, t), s * (0.0044 - 0.0015 * t)]);
        },
        s > 0
      );
      if (s === 1)
        pipe(
          g,
          M.base,
          Array.from({ length: 100 }, (_, i) => {
            const x = mix(low, high, i / 99);
            return [x, Math.max(draw(x)[1], atFin(x)[1]), 0];
          }),
          0.0028,
          119,
          6
        );
    }
    function decal(key, x, y, w, h, slant = 0) {
      M.mark(
        g,
        key,
        (u, t) => {
          let X = x + (u - 0.5) * w * s;
          return project(X, y + (t - 0.5) * h + slant * (X - x), s);
        },
        28,
        16
      );
    }
    if (D.redbull) {
      const old = D.rb7;
      const x0 = old ? 1.665 : 1.93,
        x1 = old ? 2.764 : 3.165;
      M.mark(
        g,
        'bull',
        (u, t) => {
          const x = mix(x0, x1, u),
            l = old ? mix(0.657, 0.471, u) : mix(0.688, 0.608, u);
          const h = (old ? mix(0.964, 0.874, u) : mix(1.034, 0.754, u)) - 0.015;
          return project(x, mix(l, h, t), s, 0.0031);
        },
        70,
        27
      );
      if (old) {
        decal('+RENAULT', 2.412, 0.543, 0.353, 0.042, -0.186);
        decal('number', 1.715, 0.663, 0.079, 0.081);
      } else {
        decal('rb', 2.685, 0.593, 0.431, 0.097, 0.124);
        decal('+HONDA', 3.202, 0.585, 0.32, 0.057, 0.008);
        decal('+ROKT', 1.892, 0.638, 0.192, 0.036, -0.059);
      }
    } else if (D.w06) {
      decal('star', 2.178, 0.779, 0.215, 0.188);
      decal('amg', 2.491, 0.713, 0.235, 0.036, -0.113);
      decal('+BOSS', 1.771, 0.68, 0.159, 0.026);
      decal(':PETRONAS', 2.794, 0.568, 0.206, 0.034, -0.078);
      decal(':SYNTIUM', 2.814, 0.524, 0.189, 0.028, -0.078);
    } else if (D.w11) {
      decal('inet', 2.158, 0.922, 0.29, 0.056);
      decal('numSide', 3.123, 0.708, 0.289, 0.128, -0.171);
      decal('+PETRONAS', 3.004, 0.499, 0.203, 0.029, -0.038);
      decal('+PRIMAX', 3.034, 0.464, 0.184, 0.03, -0.036);
      decal('amg', 1.844, 0.711, 0.187, 0.033);
    } else if (D.mcl) {
      decal('chromeWord', 2.364, 0.802, 0.708, 0.132, -0.122);
      decal('+cisco', 1.964, 0.655, 0.195, 0.064, -0.042);
      decal('dell', 2.922, 0.571, 0.21, 0.074, -0.03);
      decal('numSide', 3.169, 0.566, 0.148, 0.136, -0.112);
      decal(':allwyn', 1.951, 0.947, 0.246, 0.051);
    } else {
      decal('+AMD', 2.107, 0.525, 0.205, 0.051, -0.17);
      decal('ferrari', 1.582, 0.726, 0.092, 0.103);
      decal('+vodafone', 1.802, 0.828, 0.272, 0.048, -0.258);
    }
    const gills = D.mcl ? 8 : D.w11 ? 5 : D.w06 ? 4 : D.rb21 ? 6 : 3;
    for (let i = 0; i < gills; i++) {
      const x = D.roll + 0.262 + i * 0.034;
      const t = D.modern ? 0.983 : 0.984;
      blade(
        g,
        M.satin,
        [point(x, t - 0.069, s, 0.002), point(x + 0.024, t, s, 0.004), point(x + 0.068, t + 0.081, s, 0.004)],
        0.006,
        0.002,
        [1, 0, 0],
        6
      );
    }
    if (D.modern || D.w11) {
      const y = D.scoop[2] - 0.003,
        x = D.roll + 0.093;
      blade(
        g,
        M.satin,
        [
          [x - 0.047, y - 0.052, 0.061 * s],
          [x + 0.018, y - 0.041, 0.132 * s],
          [x + 0.062, y - 0.045, 0.176 * s],
        ],
        0.036,
        0.009
      );
      box(g, M.black, [x + 0.022, y - 0.04, 0.126 * s], [0.075, 0.028, 0.047], 0.007);
    }
  }
  surface(
    g,
    M.black,
    14,
    38,
    (u, t) => {
      const [, h, w, b, n] = draw(end);
      return [end - 0.002, mix(0.312, h, t), w * mix(-1, 1, u) * (1 - t * 0.79)];
    },
    true
  );
  inlet(g, M, D);
}
