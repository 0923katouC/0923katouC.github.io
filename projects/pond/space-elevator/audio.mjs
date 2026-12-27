import { smooth, clamp } from './flight.mjs';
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
export function mixLevels(t, speed = 1) {
  const on = (a, b) => smooth(a, b, t),
    off = (a, b) => 1 - on(a, b);
  const fans = 0.24 + 0.76 * on(0.15, 3);
  const thrust = on(61.5, 66) * off(171, 180);
  const traction = on(169, 182) * off(4050, 4198);
  const cruise = on(1250, 1500) * off(2700, 2930);
  const wind = on(0.25, 3.6) * off(72, 169);
  const envelope = (dt, tau = 0.18) => (dt < 0 ? 0 : Math.exp(-dt / tau) * Math.min(1, dt * 210));
  const plate = (a, b) => on(a, a + 0.66) * off(b - 0.72, b);
  let punch = 0,
    click = 0;
  for (const [time, gain, tau] of [
    [0.12, 0.59, 0.55],
    [1.06, 0.41, 1.4],
    [3.52, 0.27, 0.32],
    [63.15, 0.54, 1.3],
    [64.6, 0.35, 0.79],
    [178.3, 0.31, 0.7],
    [180, 0.33, 0.74],
    [4067, 0.14, 0.87],
    [4095.8, 0.15, 0.51],
    [4167, 0.17, 0.42],
    [4192, 0.23, 0.41],
    [4194, 0.31, 0.42],
    [4197.9, 0.38, 0.4],
    [4199.48, 0.63, 0.29],
  ]) {
    punch += gain * envelope(t - time, tau);
    click += gain * envelope(t - time, 0.057);
  }
  const machinery = plate(4066, 4096) + plate(4167, 4195) + plate(4192, 4199.75);
  const pulse = Math.sin(Math.PI * clamp(t / 4)) ** 2;
  return [
    0.026 + 0.008 * Math.sin(0.216 * t) + 0.13 * fans * off(62, 79) + 0.193 * thrust + 0.038 * traction,
    0.104 * fans * off(61, 72) + 0.017 * thrust + 0.271 * pulse,
    0.076 * wind + 0.014 * fans * off(56, 73) + 0.022 * thrust,
    0.127 * thrust + 0.059 * wind + 0.084 * pulse,
    0.026 * traction * (1 - 0.47 * cruise) + 0.027 * machinery,
    0.006 * traction + 0.023 * machinery,
    punch * 0.52,
    click * 0.48,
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
  function update(t, play) {
    if (!ctx) return;
    const now = ctx.currentTime,
      values = mixLevels(t);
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
