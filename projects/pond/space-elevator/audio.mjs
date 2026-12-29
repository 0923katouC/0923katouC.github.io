import {
  smooth,
  state,
  drives,
  SONIC,
  SUBSONIC,
  EJECT,
  CLOUD_TOP,
  HANDOFF,
  PULSES,
  RETURN_IGNITION,
  RETURN_HANDOFF,
  ROCKET,
  FLIP,
  REVERSE,
} from './flight.mjs?v=20261229c';
// Original non-musical mechanical ambience. A virtual contact microphone inside the cabin.
// Each layer is filtered noise, with no recordings or outside dependencies.
const layers = [
  [28, 94],
  [77, 270],
  [360, 4200],
  [33, 620],
  [140, 308],
  [522, 2990],
  [32, 190],
  [190, 1650],
];
// Noise envelopes are tied to physical time. The short double impact and
// release decay are a cinematic cabin mix, not an external acoustic prediction.
const launchCues = [
  [0.06, 0.8, 0.54],
  [1.04, 0.41, 1.14],
  [SONIC, 1.18, 0.34],
  [SONIC + 0.145, 0.77, 0.72],
  [EJECT, 0.61, 0.54],
  [CLOUD_TOP, 0.25, 0.36],
  [ROCKET, 0.72, 1.15],
  [HANDOFF - 0.13, 0.4, 0.62],
  [4067, 0.14, 0.87],
  [4095.8, 0.15, 0.51],
  [4167, 0.17, 0.42],
  [4192, 0.23, 0.41],
  [4194, 0.31, 0.42],
  [4197.9, 0.38, 0.4],
  [4199.48, 0.63, 0.29],
];
const returnCues = [
  [0.14, 0.36, 0.18],
  [1.22, 0.65, 0.26],
  [1.91, 0.28, 0.15],
  [2.69, 0.47, 0.18],
  ...PULSES.map(([start, , g]) => [start + 0.069, 0.41 + g * 0.065, 0.21]),
  [RETURN_IGNITION + 0.16, 0.78, 0.76],
  [RETURN_HANDOFF - 0.26, 0.39, 0.64],
  [4016, 0.36, 0.76],
  [4052, 0.61, 0.58],
  [4077, 0.32, 0.7],
  [4100, 0.31, 1.64],
  [4113, 0.39, 0.55],
  [4123, 0.37, 0.65],
  [4130, 0.51, 0.6],
  [4143, 0.47, 0.6],
  [4151, 0.29, 0.6],
  [SUBSONIC, 0.57, 0.47],
  [4198.97, 0.44, 0.5],
  [4199.71, 0.61, 0.3],
];
const turnover = [
  [FLIP, 0.56, 1.78],
  [REVERSE - 1, 0.81, 1.12],
  [REVERSE + 11, 0.6, 2.3],
];
export function mixLevels(t, down = false) {
  const f = state(t, down),
    z = drives(t, down, f);
  const window = (a, b, duration = 0.7) => smooth(a, a + duration, t) * (1 - smooth(b - duration, b, t));
  const envelope = (dt, tau) => (dt < 0 ? 0 : Math.exp(-dt / tau) * Math.min(1, dt * 290));
  const wind = smooth(20, 350, Math.abs(f.v)) * (1 - smooth(5000, 49000, f.h));
  let punch = 0,
    click = 0;
  for (const group of [turnover, down ? returnCues : launchCues]) {
    for (const [time, gain, tau] of group) {
      punch += gain * envelope(t - time, tau);
      click += gain * envelope(t - time, 0.055);
    }
  }
  const machinery =
    window(FLIP, REVERSE, 6) +
    (down
      ? window(0, 2.7, 0.28) + window(4016, 4053) + window(4129, 4143)
      : window(4066, 4096) + window(4167, 4195) + window(4195, 4199.75));
  return [
    0.024 + 0.008 * Math.sin(0.216 * t) + 0.137 * z.fan + 0.213 * z.boost + 0.036 * z.pull + 0.138 * f.heat,
    0.096 * z.fan + 0.051 * z.boost + 0.25 * z.impulse + 0.092 * f.heat,
    0.075 * wind + 0.019 * z.fan + 0.023 * z.boost + 0.074 * f.heat,
    0.139 * z.boost + 0.067 * wind + 0.085 * z.impulse + 0.153 * f.heat,
    0.027 * z.pull * (1 - 0.51 * window(1300, 2900, 200)) + 0.049 * machinery,
    0.006 * z.pull +
      0.035 * machinery +
      0.026 * z.frost +
      0.085 * z.spray +
      0.081 * z.vapor * (0.84 + 0.16 * Math.sin(32 * t)),
    0.48 * punch,
    0.31 * click,
  ];
}
export function makeBed(i, rate, n, seed) {
  const [min, max] = layers[i];
  const k = 1 - Math.exp((-Math.PI * 2 * min) / rate),
    q = 1 - Math.exp((-Math.PI * 2 * max) / rate);
  const x = new Float32Array(n);
  let u = 0,
    v = 0,
    w = 0,
    rms = 0;
  for (let j = 0; j < n; j++) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    const r = seed / 2147483648 - 1;
    u += (r - u) * q;
    v += (u - v) * q;
    w += (v - w) * k;
    x[j] = (v - w) * Math.min(1, j / (0.023 * rate), (n - j) / (0.023 * rate));
    rms += x[j] * x[j];
  }
  const gain = 0.442 / Math.sqrt(rms / n);
  for (let j = 0; j < n; j++) x[j] *= gain;
  return x;
}
export function engineSound() {
  let ctx,
    filter = [],
    gate,
    active = false;
  function activate() {
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    gate = ctx.createGain();
    gate.gain.value = 0;
    gate.connect(ctx.destination);
    for (let i = 0; i < layers.length; i++) {
      let rate = 24000,
        n = Math.floor(rate * (8.8 + 0.884 * i));
      const bed = ctx.createBuffer(2, n, rate);
      for (let j = 0; j < 2; j++) bed.copyToChannel(makeBed(i, rate, n, 4087 + 871 * i + 51 * j), j);
      let src = ctx.createBufferSource(),
        vol = ctx.createGain();
      src.buffer = bed;
      src.loop = true;
      src.connect(vol);
      vol.connect(gate);
      vol.gain.value = 0;
      src.start(0, (n * 0.23) / rate);
      filter.push(vol);
    }
  }
  function update(t, play, down = false) {
    if (!ctx) return;
    const now = ctx.currentTime,
      values = mixLevels(t, down);
    const target = active && play ? 0.713 : 0;
    gate.gain.setTargetAtTime(target, now, 0.042);
    filter.forEach((o, i) => o.gain.setTargetAtTime(values[i], now, 0.02));
  }
  return {
    enable(on) {
      if (on) {
        activate();
        ctx.resume();
      }
      active = on;
    },
    update,
    get active() {
      return active;
    },
  };
}
