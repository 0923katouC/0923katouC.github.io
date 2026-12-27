import * as T from './three.mjs';
import { D, H0, CW, clamp, smooth, mix, display } from './flight.mjs';
import { rise, rackRadius } from './datum.js';
export const DEG = Math.PI / 180;
const V = (...q) => new T.Vector3(...q);
// [screen second, azimuth, elevation, range (m), vertical field (deg),
//  centre displacement in half-frame units right/up, roll (deg)]
// Positive pitch looks down toward the Earth. The camera never detaches in the one-take mode.
export const keys = [
  [0, 18.8, 22.2, 83, 39.7, -0.022, -0.028, 0],
  [2, 20.7, 20.6, 79, 40, 0, -0.022, 0],
  [4.35, 29.5, 26, 66.5, 48.5, 0.035, -0.031, 0.35],
  [8.5, 38.4, 30.2, 74, 48, 0.062, -0.078, 1.3],
  [10.9, 44, 36, 79, 48, 0.078, -0.057, 1.9],
  [16.5, 52, 49, 162, 44, 0.144, -0.14, 2.8],
  [23, 66, 58, 143, 43, 0.054, -0.11, 2.3],
  [32, 91, 41, 99, 41, -0.147, -0.064, 0.55],
  [46, 125, 13, 89, 37, -0.18, 0.028, -2.7],
  [58, 147, 4, 80, 36, -0.045, -0.04, -1.28],
  [65, 157, -6.2, 85, 38, 0.056, -0.163, 0],
  [76, 176, -14.1, 111, 42, 0.18, -0.244, 0.74],
  [90, 205, -7.2, 125, 39.5, 0.212, -0.179, 1.76],
  [104, 223, 2.8, 122, 38, 0.147, -0.15, 2.45],
  [123, 239, 16, 107, 37.5, -0.012, -0.107, 1.3],
  [143, 255, 25, 97, 40, -0.179, -0.156, -1.97],
  [160, 277, 18, 118, 41, -0.209, -0.122, -3.05],
  [179, 309, 2.8, 137, 39, -0.084, -0.08, -1.32],
  [196, 342, 11.7, 96, 39, 0.056, -0.015, 0],
  [214, 369, 21.1, 75, 38, 0.13, 0.001, 1.88],
  [232, 396, 27.8, 102, 37, 0.119, -0.03, 4.21],
  [251, 417, 40.7, 135, 40, -0.117, -0.018, 4.41],
  [269, 424, 55.4, 162, 41, -0.29, -0.188, 6.44],
  [292, 411, 64.2, 178, 43, -0.39, -0.338, 17.6],
  [313, 388, 70.4, 183, 45, -0.594, -0.509, 38.6],
  [329, 369, 69.1, 196, 43, -0.635, -0.397, 59.1],
  [346, 359, 67.7, 194, 40, -0.672, -0.362, 66.4],
  [358, 352, 70.4, 172, 38.5, -0.476, -0.401, 40.2],
  [370, 327, 48.3, 114, 42, 0.015, -0.108, 9],
  [383, 293, 23.4, 86, 42, 0.02, 0.004, 0],
  [396, 262, 14.4, 86, 42, -0.131, 0.075, 1.33],
  [411, 230, 11.3, 100, 37, -0.186, 0.116, 1.92],
  [421, 208, 2, 107, 35, -0.067, 0.119, 1.53],
  [432, 178, -26.3, 134, 35, 0.12, 0.219, -0.73],
  [442, 142, -62.2, 183, 34, 0.24, 0.311, -2.05],
  [451, 114, -79.6, 273, 33, 0.32, 0.31, -2.04],
  [457, 91, -77.3, 418, 39, 0.296, 0.327, -0.37],
  [463, 61, -66.4, 562, 49, 0.115, 0.319, 1.49],
  [471, 34, -52.6, 489, 48, -0.12, 0.31, 1.21],
  [482, 21, -41.7, 236, 47, -0.197, 0.255, 0.49],
  [494, 9, -30, 122, 46, -0.115, 0.17, -1.07],
  [508, -16, -14.9, 87, 42, 0.08, 0.165, -2.34],
  [519, -32, 1.2, 94, 40, 0.233, 0.065, -1.05],
  [532, -46, 23.7, 121, 42, 0.203, 0.023, 0.46],
  [542, -38, 43.8, 115, 42, 0.201, 0.032, 1.05],
  [552, -16, 42.3, 89, 40, 0.027, 0.137, 0.82],
  [561, 6, 29, 82, 41, -0.116, 0.154, 0.39],
  [570, 18, 20, 81, 42, -0.155, 0.155, 0.24],
  [578, 23, 17.5, 80, 41, -0.124, 0.155, 0.09],
  [586, 17, 14.1, 81, 40, -0.075, 0.145, 0.04],
  [594, 8, 10.6, 89, 40, 0.025, 0.133, 0],
  [600, 4, 9.2, 101, 40, 0, 0.167, 0],
];
// Monotone cubic Hermite interpolation preserves extrema without corner cuts or oscillation.
function velocity(j, k) {
  const b = keys[j],
    a = keys[j - 1],
    c = keys[j + 1];
  if (!a || !c) return 0;
  const l = b[0] - a[0],
    r = c[0] - b[0],
    m = (b[k] - a[k]) / l,
    n = (c[k] - b[k]) / r;
  if (m * n <= 0) return 0;
  return (3 * (l + r)) / ((2 * r + l) / m + (r + 2 * l) / n);
}
export function track(s) {
  let j = 0;
  while (j < keys.length - 2 && s > keys[j + 1][0]) j++;
  const a = keys[j],
    b = keys[j + 1],
    dt = b[0] - a[0],
    u = clamp((s - a[0]) / dt);
  return a.slice(1).map((p, l) => {
    let k = l + 1;
    return (
      mix(p, b[k], u * u * (3 - 2 * u)) +
      dt * u * (1 - u) * ((1 - u) * velocity(j, k) - u * velocity(j + 1, k))
    );
  });
}
export const views = [
  ['film', '一镜到底', '随飞行进度跟拍'],
  ['orbit', '自由环绕', '拖动观察轿厢'],
  ['window', '舷窗外', '沿舱壁看向地球'],
  ['crew', '乘客舱', '座椅与约束架'],
  ['roof', '对接平台', '顶盖和磁吸梁'],
  ['pad', '始发站', '加蓬海上发射场'],
  ['ark', '方舟全景', '空间站与建造船坞'],
  ['berth', '02 号泊位', '地球侧接驳架'],
  ['cw', '顶部配重', '距地表 90,000 km'],
  ['line', '全线总览', '地球 · 方舟 · 配重'],
  ['hoist', '顶部牵引机', '02 号泊位 · 对转轮组'],
];
export const initialOrbit = () => ({ theta: 0, phi: 0, scale: 1, panX: 0, panY: 0 });
export function viewPose(f, id, aspect, user = initialOrbit()) {
  let anchor = f.alt,
    origin = V(0, 0, rackRadius(f.h));
  let tuple = track(display(f.t));
  let focusShift = V(),
    fixed = false,
    near = 0.18,
    far = 240000;
  switch (id) {
    case 'orbit':
      tuple = user.freeze || [27, 19, 88, 40, 0, 0, 0];
      break;
    case 'roof':
      tuple = [28, 22, 36, 37, 0, 0, 0];
      focusShift.y = 7.45;
      break;
    case 'pad':
      anchor = 0;
      origin = V(0, 928, 0);
      tuple = [21, 17, 5130, 39, 0, 0, 0];
      break;
    case 'ark':
      anchor = rise;
      origin = V(0, 467, 0);
      tuple = [29, -21, 4800, 41, 0, 0, 0];
      break;
    case 'berth':
      anchor = rise;
      origin = V(0, 6, 232);
      tuple = [18, 12, 131, 38, 0, 0, 0];
      break;
    case 'hoist':
      anchor = rise;
      origin = V(16.955, 18.62, 243.58);
      tuple = [56, -11, 15.6, 40, 0, 0, 0];
      near = 0.045;
      break;
    case 'cw':
      anchor = CW;
      origin = V(0, 404, 0);
      tuple = [34, -19, 1570, 41, 0, 0, 0];
      break;
    case 'line':
      anchor = 33000000;
      origin = V(0, 0, 0);
      tuple = [37, 1, 215000000, 44, 0, 0, 0];
      near = 1000;
      far = 480000000;
      break;
    case 'window':
      fixed = true;
      near = 0.032;
      tuple = [-165, 23 + smooth(500000, 8500000, f.h) * 44, 1, 66, 0, 0, 0];
      focusShift.set(-2.22, 2.578, 16.17);
      break;
    case 'crew':
      fixed = true;
      near = 0.015;
      tuple = [78, 7.1, 1, 65, 0, 0, 0];
      focusShift.set(6.09, 2.56, 13.074);
      break;
  }
  if (!tuple) tuple = track(0);
  let [az, el, d, fov, x, y, bank] = tuple;
  const follow = id === 'film' || (id === 'orbit' && user.freeze);
  const adjust = id === 'line' ? 1 : follow ? clamp(1.61 / aspect, 1, 2.88) : clamp(1.36 / aspect, 1, 2.44);
  const tele = follow
    ? 1 + (adjust - 1) * Math.max(1 - smooth(1950, 3400, f.h), smooth(1.15, 2.28, adjust))
    : 1;
  if (tele > 1) fov = (2 * Math.atan(tele * Math.tan((fov * DEG) / 2))) / DEG;
  d *= user.scale * (fixed ? 1 : adjust / tele);
  az += user.theta;
  el = clamp(el + user.phi, -89.8, 89.8);
  let line = V().setFromSphericalCoords(d, (90 - el) * DEG, az * DEG);
  let side = V(Math.cos(az * DEG), 0, -Math.sin(az * DEG)),
    up = line.clone().cross(side).normalize();
  up.applyAxisAngle(line.clone().normalize(), bank * DEG);
  side.crossVectors(up, line).normalize();
  let eye = origin.clone().add(focusShift),
    target = eye.clone();
  if (fixed) {
    target.sub(line);
    fov = clamp(fov * user.scale, 26, 96);
  } else {
    target.addScaledVector(side, user.panX * d).addScaledVector(up, user.panY * d);
    eye.copy(target).add(line);
    const frame = d * Math.tan((fov * DEG) / 2);
    target.addScaledVector(side, (x * frame * aspect) / 1.77).addScaledVector(up, y * frame);
  }
  if (id === 'pad' || anchor < 3000) eye.y = Math.max(eye.y, -anchor + 2);
  return { anchor, eye, target, up, near, far, fov, d, az, el, id, origin };
}
export function applyPose(cam, q) {
  cam.position.copy(q.eye);
  cam.up.copy(q.up);
  cam.lookAt(q.target);
  cam.near = q.near;
  cam.far = q.far;
  cam.fov = q.fov;
  cam.updateMatrixWorld(true);
  cam.updateProjectionMatrix();
}
