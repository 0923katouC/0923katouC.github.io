// SI units. The clock is referenced to ignition; height is measured from the initial cabin datum.
// An equatorial, co-rotating, spherical model is used for the motion. Local terrain has its own latitude.
export const R = 6378137,
  MU = 3.986004418e14,
  OMEGA = 7.292115e-5,
  G = 9.80665;
export const H0 = 166.1,
  D = 35786000,
  CW = 90000000,
  T = 4200,
  SHOW = 600;
const pi = Math.PI;
export const clamp = (v, l = 0, r = 1) => Math.max(l, Math.min(r, v));
export const mix = (a, b, f) => a + (b - a) * f;
export const smooth = (a, b, v) => {
  const f = clamp((v - a) / (b - a));
  return f * f * (3 - 2 * f);
};
export const ease = (a, b, v) => {
  const f = clamp((v - a) / (b - a));
  return f * f * f * (10 + f * (-15 + 6 * f));
};
export const grav = (h) => MU / (R + H0 + h) ** 2 - OMEGA ** 2 * (R + H0 + h);
const A = 10 * G - grav(0),
  h4 = 4 * A,
  v4 = 2 * A;
const h64 = h4 + 30 * (v4 + 280);
const h180 = h64 + 58 * (280 + 1200);
export const V = (D - h180 - 1200 * 660 - 10 * 690 - 600) / (660 + 1200 + 690);
export const knots = [
  [4, v4],
  [64, 280],
  [180, 1200],
  [1500, V],
  [2700, V],
  [4080, 10],
  [4200, 0],
];
const dist = [h4];
for (let j = 1; j < knots.length; j++) {
  const [b, v] = knots[j],
    [a, u] = knots[j - 1];
  dist.push(dist[j - 1] + ((b - a) * (v + u)) / 2);
}
export const phases = [
  [0, '电磁弹射', '始发站 · 02 号发射位', 'MAGLEV'],
  [4, '涡扇爬升', '跨越对流层', 'TURBOFAN'],
  [64, '火箭推进', '双喷口火箭接力', 'ROCKET'],
  [180, '缆索牵引', '方舟端牵引加速', 'TRACTION'],
  [1500, '匀速巡航', '沿导缆等速上行', 'CRUISE'],
  [2700, '反向制动', '沿缆索减速', 'BRAKING'],
  [4080, '进站接驳', '方舟 · 02 号泊位', 'APPROACH'],
  [4200, '接驳完成', '方舟国际空间站', 'DOCKED'],
];
export function state(t) {
  t = clamp(t, 0, T);
  let h,
    v,
    a,
    k = 0;
  if (t < 4) {
    let u = t / 4,
      z = 2 * pi * u;
    a = A * Math.sin(pi * u) ** 2;
    v = v4 * (u - Math.sin(z) / (2 * pi));
    h = 16 * A * ((u * u) / 4 - (1 - Math.cos(z)) / (8 * pi * pi));
  } else if (t >= T) {
    h = D;
    a = v = 0;
    k = 7;
  } else {
    k = 1;
    while (k < knots.length - 1 && t >= knots[k][0]) k++;
    const [t0, v0] = knots[k - 1],
      [t1, v1] = knots[k],
      dt = t1 - t0,
      u = (t - t0) / dt,
      z = pi * u;
    v = v0 + (v1 - v0) * 0.5 * (1 - Math.cos(z));
    a = (((v1 - v0) * pi) / (2 * dt)) * Math.sin(z);
    h = dist[k - 1] + dt * (v0 * u + (v1 - v0) * 0.5 * (u - Math.sin(z) / pi));
  }
  // The azimuthal component is required to remain on the rotating guide.
  h = clamp(h, 0, D);
  const radial = a + grav(h),
    east = 2 * OMEGA * v,
    n = Math.hypot(radial, east) / G;
  return { t, h, v, a, n, radial, east, k, rem: D - h, alt: H0 + h };
}
// A 60-second raised cosine ramp on the display clock. Integrate the speedup exactly.
export function screen(s) {
  s = clamp(s, 0, SHOW);
  if (s <= 180) return { t: s, rate: 1 };
  if (s >= 480) return { t: s + 3600, rate: 1 };
  if (s >= 240 && s <= 420) return { t: 690 + 16 * (s - 240), rate: 16 };
  let rise = s < 240,
    u = (s - (rise ? 180 : 420)) / 60,
    r0 = rise ? 1 : 16,
    delta = rise ? 15 : -15;
  return {
    t: (rise ? 180 : 3570) + 60 * (r0 * u + delta * 0.5 * (u - Math.sin(pi * u) / pi)),
    rate: r0 + delta * 0.5 * (1 - Math.cos(pi * u)),
  };
}
export function display(t) {
  if (t <= 180) return clamp(t, 0, 180);
  if (t >= 4080) return clamp(t - 3600, 480, 600);
  if (t >= 690 && t <= 3570) return 240 + (t - 690) / 16;
  let a = t < 690 ? 180 : 420,
    b = a + 60;
  for (let i = 0; i < 46; i++) {
    const m = (a + b) / 2;
    if (screen(m).t < t) a = m;
    else b = m;
  }
  return (a + b) / 2;
}
// Controls parameterize mechanisms, independently of the render rate or playback direction.
export function drives(t) {
  const ignition = smooth(0.05, 1.6, t),
    boost = smooth(61, 67, t) * (1 - smooth(172, 180, t));
  const fan = (1 - smooth(61, 72, t)) * (0.32 + 0.68 * ignition);
  const pull = smooth(172, 180, t) * (1 - smooth(4080, 4198, t));
  const speed = state(t).v;
  return {
    impulse: t <= 4 ? Math.sin((t * pi) / 4) ** 2 : 0,
    fan,
    boost,
    burn: Math.max(boost, 0.28 * fan * ignition),
    pull,
    speed,
    dock: clamp((t - 4066) / 30),
    capture: clamp((t - 4167) / 28),
    locks: clamp((t - 4192) / 7.6),
    bridge: clamp((t - 4194) / 6),
    lock: 1 - clamp((t - 4199) / 1),
    // Integral of 1 - smoothstep on [61,72], in equivalent seconds at steady rpm.
    spin: Math.min(t, 61) + 11 * ((u) => u - u ** 3 + 0.5 * u ** 4)(clamp((t - 61) / 11)),
    tilt: smooth(1540, 2660, t) * (1 - smooth(4060, 4197, t)),
  };
}
export function clock(t, long = false) {
  t = Math.floor(t + 1e-7);
  return [long ? Math.floor(t / 3600) : null, Math.floor(t / 60) % (long ? 60 : 10000), t % 60]
    .filter((q) => q !== null)
    .map((n) => ('' + n).padStart(2, '0'))
    .join(':');
}
export function phaseDetail(f) {
  if (f.k === 6) {
    if (f.t >= 4194) return '廊桥伸出 · 锁靴合拢';
    if (f.t >= 4192) return '四组锁靴合拢';
    if (f.t >= 4167) return '八点磁吸梁下放';
    if (f.t < 4096) return '顶部接口展开';
    return '02 号泊位对准';
  }
  if (f.t >= 4066 && f.t < 4080) return '顶部接口展开';
  return phases[f.k][2];
}
