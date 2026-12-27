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
  blade,
  stations,
} from '../geometry.js';
import { flank } from './graphics.js';

function markNose(m, d, g, top, side) {
  let stack = [],
    labels = [];
  if (d.ferrari) {
    stack = [
      ['ferrari', -0.887, 0.039, 0.047],
      ['fiat', -0.797, 0.141, 0.059],
      ['B', -0.707, 0.069, 0.061],
      ['+Bridgestone', -0.642, 0.172, 0.025],
      ['vodafone', -0.518, 0.136, 0.122],
      ['shell', -0.333, 0.195, 0.174],
      ['number', -0.128, 0.133, 0.126],
    ];
    labels = [
      ['vodafone', -0.504, 0.369, 0.073, 0.067],
      ['ferrari', 0.455, 0.474, 0.114, 0.139],
    ];
  } else if (d.rb7) {
    stack = [
      ['renault', -0.759, 0.071, 0.095],
      ['+SINGHA', -0.462, 0.154, 0.044],
      ['+CASIO', -0.282, 0.137, 0.034],
      ['+PIRELLI', -0.075, 0.153, 0.047],
      ['number', 0.135, 0.101, 0.104],
      ['+SINGHA', 0.431, 0.164, 0.061],
      ['twins', 0.664, 0.315, 0.092],
    ];
    labels = [['bull', -0.538, 0.498, 0.196, 0.091]];
  } else if (d.w06) {
    stack = [
      ['star', -0.752, 0.129, 0.131],
      [':SYNTIUM', -0.554, 0.183, 0.042],
      [':PETRONAS', -0.493, 0.163, 0.026],
      [':PIRELLI', -0.396, 0.156, 0.032],
      ['number', 0.089, 0.217, 0.146],
      ['petro', 0.538, 0.124, 0.142],
    ];
    labels = [['blackberry', 0.443, 0.494, 0.453, 0.083]];
  } else if (d.w11) {
    stack = [
      ['star', -0.749, 0.129, 0.131],
      ['+PIRELLI', -0.46, 0.149, 0.034],
      ['petro', -0.238, 0.114, 0.147],
      ['number', 0.117, 0.235, 0.167],
      ['+AMD', 0.507, 0.176, 0.042],
      ['star', 0.688, 0.103, 0.095],
    ];
    labels = [['amg', 0.427, 0.591, 0.199, 0.032]];
  } else if (d.rb21) {
    stack = [
      ['+HRC', -1.05, 0.092, 0.028],
      ['+HONDA', -0.598, 0.14, 0.03],
      ['+TAG HEUER', -0.512, 0.116, 0.025],
      ['+VISA', -0.441, 0.102, 0.032],
      ['oracle', -0.359, 0.171, 0.024],
      ['+ROKT', -0.293, 0.139, 0.028],
      ['number', -0.031, 0.148, 0.175],
      ['twins', 0.565, 0.262, 0.112],
      ['+GATE', 0.737, 0.175, 0.042],
    ];
    labels = [
      ['bull', -0.697, 0.339, 0.252, 0.099],
      ['+CARLYLE', 0.429, 0.537, 0.344, 0.039],
      ['+1Password', 0.445, 0.427, 0.309, 0.038],
    ];
  } else {
    stack = [
      ['mc', -1.077, 0.07, 0.034],
      ['chrome', -0.965, 0.071, 0.069],
      [':Hilton', -0.771, 0.165, 0.041],
      [':allwyn', -0.633, 0.152, 0.042],
      [':DEWALT', -0.483, 0.165, 0.055],
      [':FxPro', -0.373, 0.164, 0.042],
      [':webex', -0.261, 0.155, 0.041],
      ['number', 0.043, 0.253, 0.16],
      [':allwyn', 0.483, 0.18, 0.055],
      ['mc', 0.698, 0.161, 0.059],
    ];
    labels = [
      ['+Jack Daniel’s', -0.645, 0.322, 0.231, 0.035],
      [':RICHARD MILLE', 0.37, 0.567, 0.361, 0.031],
      ['+DP WORLD', 0.431, 0.444, 0.336, 0.048],
    ];
  }
  for (let [key, x, w, len] of stack)
    m.mark(g, key, (a, t) => top(x + (t - 0.5) * len, w * (a - 0.5), 0.00165), 28, 14);
  for (let sign of [-1, 1])
    for (let [key, x, y, w, h] of labels) {
      m.mark(
        g,
        key,
        (a, t) => {
          const xx = x + sign * w * (a - 0.5);
          return side(
            xx,
            y + (t - 0.5) * h + (xx - x) * (x < -0.35 ? (d.rb7 ? 0.147 : 0.278) : d.w06 ? 0.06 : 0),
            sign,
            0.00155
          );
        },
        28,
        12
      );
    }
}
export function tub(car, m, d) {
  const g = group(car, 'Survival cell and nose'),
    seat = d.seat,
    Y = d.rimHeight;
  const fore = seat - 0.331,
    aft = seat + 0.38,
    xmin = d.nose[0][0];
  const profile = stations([
    ...d.nose,
    [seat - 0.22, Y + 0.007, 0.121, 0.283, 0.515],
    [seat + 0.029, Y + 0.022, 0.092, 0.311, 0.602],
    [seat + 0.225, Y + 0.071, 0.09, 0.325, 0.669],
    [seat + 0.362, Y + 0.088, 0.106, 0.317, 0.703],
    [seat + 0.58, Y + 0.046, 0.128, 0.283, 0.729],
    [seat + 0.778, Y - 0.022, 0.131, 0.232, 0.76],
  ]);
  const end = seat + 0.664;
  // Open the upper shell along a rounded cockpit boundary. The inner wall
  // and the rolled edge share the same vertices as the outer panel.
  function opening(x) {
    if (x <= fore || x >= aft) return 0;
    const t = (2 * (x - fore)) / (aft - fore) - 1;
    return 0.178 * Math.pow(Math.max(0, 1 - Math.abs(t) ** 3.65), 0.45) * (1 - 0.14 * ease(0.53, 1, t));
  }
  function sample(x, t, s) {
    let [, hi, lo, w, e] = profile(x);
    const q = (1 - Math.cos(t)) * 0.5;
    let y = lo + 0.5 * (hi - lo) * (1 + pow(Math.cos(t), e));
    const z = w * pow(Math.sin(t), e) * s;
    if (d.rb7 || d.w11)
      y +=
        0.011 *
        Math.exp(-(((z / w) ** 2 - 0.56) ** 2) / 0.032) *
        ease(0.25, 0, q) *
        ease(-0.861, -0.25, x) *
        ease(seat, 0.703, x);
    if (d.modern)
      y +=
        0.006 * Math.exp(-((Math.abs(z) - w * 0.54) ** 2) / 0.00077) * ease(0.36, 0, q) * ease(-1, -0.46, x);
    return [x, y, z];
  }
  function theta(x, z) {
    const [, hi, lo, w, e] = profile(x);
    return Math.asin(pow(clamp(Math.abs(z) / w), 1 / e));
  }
  function top(x, z, dy = 0) {
    const p = sample(x, theta(x, z), Math.sign(z) || 1);
    p[1] += dy;
    return p;
  }
  function side(x, y, s, dz = 0) {
    let [, hi, lo, w, e] = profile(x);
    let p = sample(x, Math.acos(pow(clamp((2 * (y - lo)) / (hi - lo) - 1, -0.997, 0.997), 1 / e)), s);
    p[2] += dz * s;
    return p;
  }
  const band = (x) => 1.115 + 0.219 * ease(seat - 0.4, seat, x);
  for (let s of [1, -1]) {
    for (let [a, b, count] of [
      [xmin, xmin + 0.26, 28],
      [xmin + 0.26, fore, 69],
      [fore, aft, 56],
      [aft, end, 17],
    ]) {
      surface(
        g,
        m.nose,
        count,
        18,
        (u, t) => {
          let x = mix(a, b, u),
            start = theta(x, opening(x)),
            p = sample(x, mix(start, band(x), t), s);
          return [...p, (x + 1.23) / 3.03, 0.5 - p[2] / 0.78];
        },
        s < 0
      );
      surface(
        g,
        m.tub,
        count,
        18,
        (u, t) => {
          let x = mix(a, b, u);
          return flank(m.tub, sample(x, mix(band(x), 1.993, t), s));
        },
        s < 0
      );
      surface(
        g,
        m.carbon,
        count,
        16,
        (u, t) => {
          let x = mix(a, b, u);
          return sample(x, mix(1.993, pi, t), s);
        },
        s < 0
      );
    }
    const edge = (t) => {
      let x = mix(fore, aft, t);
      return top(x, s * opening(x), 0);
    };
    pipe(
      g,
      d.ferrari ? m.red : m.satin,
      Array.from({ length: 57 }, (_, i) => edge(i / 56)),
      0.0094,
      93,
      9
    );
    surface(
      g,
      m.black,
      56,
      8,
      (u, t) => {
        let [x, y, z] = edge(u);
        return [x, mix(y, 0.219, t), z * (1 + 0.046 * Math.sin(t * pi))];
      },
      s > 0
    );
    const seamPoints = [d.nose[3][0], d.nose[6][0], 0.322, fore - 0.119];
    for (let x of seamPoints) {
      pipe(
        g,
        m.gun,
        Array.from({ length: 24 }, (_, i) => sample(x, (i * 2.085) / 23, s)),
        0.00092,
        29,
        4
      );
      for (let q of [0.78, 1.15, 1.23]) {
        const p = sample(x + 0.012, q, s);
        ball(g, m.gun, p, 0.0034, 8);
      }
    }
  }
  const [, tipH, tipL] = profile(xmin);
  const cap = d.redbull ? m.accent : d.ferrari ? m.red : d.w06 ? m.silver : m.satin;
  surface(
    g,
    cap,
    8,
    48,
    (u, t) => {
      const [x, y, z] = sample(xmin, tau * t, 1);
      return [x - 0.029 * Math.sqrt(1 - u * u), mix((tipH + tipL) / 2, y, u), z * u];
    },
    false,
    true
  );
  markNose(m, d, g, top, side);
  const pitot = d.ferrari ? 0.173 : d.rb7 ? 0.293 : -0.17;
  const py = top(pitot, 0)[1];
  for (let s of [-1, 1])
    pipe(
      g,
      m.gun,
      [
        [pitot, py, 0.021 * s],
        [pitot + 0.004, py + 0.041, 0.019 * s],
        [pitot + 0.008, py + 0.074, 0],
      ],
      0.0024,
      12,
      6
    );
  axle(g, m.gun, [pitot + 0.008, py + 0.071, 0], [pitot + 0.008, py + 0.124, 0], 0.0025, 0.0017, 8);
  for (let k of [0.087, 0.12])
    axle(g, m.metal, [pitot - 0.044, py + k, 0], [pitot + 0.012, py + k, 0], 0.0017, 0.0021, 8);
  for (let [x, z, height] of [
    [fore - 0.213, 0.016, 0.098],
    [fore - 0.141, -0.027, 0.131],
  ]) {
    let p = top(x, z);
    ball(g, m.satin, p, [0.012, 0.006, 0.011], 12);
    axle(g, m.gun, p, [x + 0.012, p[1] + height, z], 0.002, 0.0008, 7);
  }
  if (d.w11) {
    for (let s of [-1, 1]) {
      let point = (u, t) => {
        let x = mix(-0.757, 0.157, u),
          w = 0.086 + 0.126 * Math.sin(pi * u * 0.873);
        return [x, 0.154 + 0.12 * u + 0.041 * t, w * s * (0.45 + 0.55 * t)];
      };
      surface(g, m.carbon, 42, 14, point, s < 0);
      pipe(
        g,
        m.satin,
        Array.from({ length: 16 }, (_, i) => point(i / 15, 1)),
        0.0036,
        30,
        6
      );
    }
  }
}
