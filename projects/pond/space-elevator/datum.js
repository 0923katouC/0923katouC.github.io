import { H0, D, CW, clamp, smooth, mix } from './flight.mjs?v=20261229d';
const DEG = Math.PI / 180,
  S = [-1, 1];
export const rise = D + H0;
export const rackRadius = (h) => mix(488, 232, smooth(0, D, h));
export const portal = (i, h) => {
  const a = (Math.floor(i / 3) * 2 * Math.PI) / 3 + ((i % 3) - 1) * (23 + smooth(0, D, h)) * DEG;
  const r = rackRadius(h);
  return { a, x: r * Math.sin(a), z: r * Math.cos(a) };
};
export const mainStart = 4876,
  mainEnd = rise + 630 - 1197;
export function mainPoint(i, y) {
  const a = ((1 + Math.floor(i / 3) * 2) * Math.PI) / 3,
    t = smooth(mainStart, mainEnd, y);
  const x = ((i % 3) - 1) * mix(68, 29.1, t),
    z = mix(631, 232, t);
  const r = 7.4 - 4.43 * smooth(mainStart, 115000, y) + 3.1 * smooth(mainEnd - 38000, mainEnd, y);
  return [x * Math.cos(a) + z * Math.sin(a), y, z * Math.cos(a) - x * Math.sin(a), r];
}
export const balancePoint = (i) => {
  const a = ((1 + Math.floor(i / 3) * 2) * Math.PI) / 3,
    x = ((i % 3) - 1) * 39.736;
  return [x * Math.cos(a) + 238 * Math.sin(a), rise + 630 + 668.4, 238 * Math.cos(a) - x * Math.sin(a)];
};
export const terminal = (i) => {
  const a = Math.atan2(balancePoint(i)[0], balancePoint(i)[2]);
  return [10.5 * Math.sin(a), CW, 10.5 * Math.cos(a)];
};
