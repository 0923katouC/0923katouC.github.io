import * as T from './three.mjs';
import { CW, clamp, smooth, mix, display } from './flight.mjs?v=20261229';
import { rise, rackRadius } from './datum.js?v=20261229';
export const DEG = Math.PI / 180;
const V = (...q) => new T.Vector3(...q);
// [screen second, azimuth, elevation, range (m), vertical field (deg),
//  centre displacement in half-frame units right/up, roll (deg)]
// Positive pitch looks down toward the Earth. The camera never detaches in the one-take mode.
export const keys = [
  [0, 18.8, 22.2, 83, 39.7, -0.022, -0.028, 0],
  [0.65, 19.3, 17, 72, 42, -0.02, 0.028, -0.7],
  [1.6, 23, 8, 65, 52, -0.01, -0.05, -2.8],
  [2.6, 31, 13, 85, 56, 0.06, -0.08, -3.7],
  [3.45, 38, 22, 122, 54, 0.065, -0.12, -1.2],
  [4.5, 44, 24, 131, 48, 0.034, -0.225, 1.6],
  [6.5, 58, 3.1, 107, 45.5, -0.06, -0.326, 1.9],
  [8, 72, 8.3, 113, 46, -0.095, -0.29, 2.2],
  [9.75, 83, 43, 168, 49, -0.063, -0.245, 3.1],
  [11.25, 95, 76, 245, 50, 0.038, -0.317, 4.7],
  [12.8, 108, 81, 228, 48, 0.082, -0.27, 6.8],
  [15.6, 131, 35, 135, 43, 0.1, -0.26, 2.8],
  [17.5, 146, 1.3, 130, 45, 0.087, -0.328, 0],
  [21, 158, -7.5, 153, 46, 0.028, -0.376, -2.2],
  [30, 202, -15, 169, 42, -0.09, -0.39, -0.9],
  [40, 242, -4.5, 164, 44, -0.14, -0.39, 1.87],
  [51, 287, 13, 157, 46, 0.11, -0.376, 3.6],
  [60, 316, 24, 165, 43, 0.084, -0.376, 0.45],
  [68, 349, 14, 92, 38, -0.064, -0.052, -1.72],
  [90, 386, 4, 77, 39.5, -0.197, 0.012, -2.45],
  [115, 421, 25, 122, 38, -0.06, -0.101, -1.2],
  [146, 460, 58, 153, 40, 0.177, -0.14, 4.3],
  [174, 501, 43, 141, 41, 0.082, -0.13, 1.2],
  [196, 522, 11.7, 96, 39, 0.056, -0.015, 0],
  [214, 549, 21.1, 75, 38, 0.13, 0.001, 1.88],
  [232, 576, 27.8, 102, 37, 0.119, -0.03, 4.21],
  [251, 597, 40.7, 135, 40, -0.117, -0.018, 4.41],
  [269, 604, 55.4, 162, 41, -0.29, -0.188, 6.44],
  [292, 591, 64.2, 178, 43, -0.39, -0.338, 17.6],
  [313, 568, 70.4, 183, 45, -0.594, -0.509, 38.6],
  [329, 549, 69.1, 196, 43, -0.635, -0.397, 59.1],
  [346, 539, 67.7, 194, 40, -0.672, -0.362, 66.4],
  [356, 522, 48, 138, 41, -0.18, -0.143, 25],
  [363, 506, 14, 93, 39, -0.01, 0.042, 3.5],
  [365.6, 499, 6, 75, 37, 0.04, 0.058, 0.64],
  [368, 492, 2.5, 76, 40, 0.035, 0.04, 0],
  [370.65, 484, 5, 94, 44, 0.05, 0.135, -1.1],
  [373.2, 477, 12, 157, 47, 0.045, 0.276, -2.8],
  [384, 453, 19, 176, 45, -0.01, 0.31, -3.44],
  [401, 397, 5.1, 169, 42, -0.122, 0.32, 0.6],
  [420, 324, -7, 179, 42, 0.07, 0.345, 2.37],
  [434, 224, -29, 170, 40, 0.192, 0.25, 0.72],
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
// Return camera visits the underside before re-entry, then moves alongside
// the bow shock. The last approach shares the original ground framing.
export const homeKeys = [
  [0, 4, 9.2, 101, 40, 0, 0.167, 0],
  [8, 10, 11, 87, 40, -0.044, 0.16, 0.3],
  [33, 27, 27, 82, 41, -0.11, 0.16, -0.4],
  [58, 36, 46, 119, 42, 0.02, 0.022, -1.25],
  [87, 13, 2, 94, 40, 0.18, 0.09, -0.6],
  [104, -8, -25, 163, 45, 0.11, 0.22, 1.7],
  [120, -21, -42, 250, 46, 0.152, 0.25, 2.1],
  [135, -42, -58, 421, 44, 0.16, 0.31, 0.49],
  [149, -81, -69, 220, 44, 0.095, 0.24, -0.47],
  [161, -121, -21, 108, 40, -0.03, 0.11, -0.82],
  [177, -158, 9, 173, 44, -0.11, 0.303, 1.53],
  [210, -212, 31, 187, 42, -0.137, 0.312, 3.4],
  [238, -256, 19, 177, 42, 0.023, 0.345, 0.93],
  [270, -305, 4, 138, 39, 0.14, 0.255, -1.5],
  [292, -331, 28, 112, 42, 0.086, -0.04, -2.8],
  [315, -356, 61, 155, 42, -0.21, -0.285, -14.2],
  [338, -379, 68, 179, 41, -0.57, -0.422, -42.4],
  [355, -414, 37, 132, 41, -0.062, -0.09, -14.5],
  [365.6, -441, 5, 81, 38, 0.06, 0.013, -1.4],
  [368, -450, -2, 78, 39, 0.045, -0.012, 0.62],
  [370.65, -458, -4, 101, 44, -0.023, -0.1, 1.2],
  [374, -470, -9, 168, 47, -0.09, -0.38, 2.6],
  [402, -524, 12, 174, 44, 0.084, -0.376, 4.74],
  [432, -583, 26, 173, 42, 0.04, -0.376, 1.09],
  [447, -620, 7, 142, 43, -0.06, -0.148, -2.3],
  [455, -682, -22, 88, 39, -0.018, -0.12, -1.5],
  [462, -701, -42, 74, 42, 0.036, -0.184, 1.7],
  [469, -720, -58, 82, 40, 0.004, -0.243, 4.2],
  [477, -736, -36, 92, 42, 0.028, -0.16, 1.94],
  [487, -748, -12, 111, 42, 0.028, -0.04, -0.9],
  [496, -758, 1, 154, 46, -0.073, 0.177, -3.5],
  [505, -786, 9, 182, 46, -0.08, 0.235, -2.4],
  [515, -831, -7, 141, 44, 0.061, 0.145, 1.2],
  [523, -869, -24, 98, 42, 0.08, -0.032, 2.86],
  [533, -904, -37, 87, 41, -0.016, -0.13, 2],
  [542, -944, -25, 101, 42, -0.108, -0.077, -0.7],
  [550, -981, -12, 137, 46, -0.08, -0.04, -1.52],
  [554, -997, -42, 160, 46, 0.035, 0.07, -2.9],
  [559, -1012, -8, 120, 47, 0.064, -0.04, -1.34],
  [567, -1031, 26, 113, 44, 0.08, -0.157, -0.06],
  [579, -1046, 37, 99, 42, -0.077, -0.167, 2.3],
  [589, -1056, 29, 82, 42, -0.055, -0.059, 0.7],
  [600, -1061.2, 22.2, 83, 39.7, -0.022, -0.028, 0],
];
// Monotone cubic Hermite interpolation preserves extrema without corner cuts or oscillation.
function velocity(keys, j, k) {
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
export function track(s, down = false) {
  return interpolate(s, down ? homeKeys : keys);
}
function interpolate(s, keys) {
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
      dt * u * (1 - u) * ((1 - u) * velocity(keys, j, k) - u * velocity(keys, j + 1, k))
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
  ['engine', '动力舱', '涡轮、喷口与翻转轴'],
  ['shield', '冰盾下方', '防护翼、冰层与烧蚀'],
];
export const initialOrbit = () => ({ theta: 0, phi: 0, scale: 1, panX: 0, panY: 0 });
export function viewPose(f, id, aspect, user = initialOrbit(), viewportHeight = 760) {
  let anchor = f.alt,
    origin = V(0, 0, rackRadius(f.h));
  const s = user.freezeTime ?? display(f.t);
  let tuple = track(s, f.down);
  let focusShift = V(),
    fixed = false,
    near = 0.18,
    far = 240000;
  switch (id) {
    case 'orbit':
      tuple = user.freeze || [27, 19, 88, 40, 0, 0, 0];
      break;
    case 'engine':
      tuple = [51, 2, 46, 39, 0, 0, 0];
      focusShift.set(19, 0, 14.6);
      break;
    case 'shield':
      tuple = [32, -51, 70, 41, 0, 0, 0];
      focusShift.y = -9;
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
  let adjust = id === 'line' ? 1 : follow ? clamp(1.61 / aspect, 1, 2.88) : clamp(1.36 / aspect, 1, 2.44);
  // Keep a complete exhaust train between the navigation and instrument
  // bands on portrait displays. Leave the wider cloud and station shots open.
  if (follow && aspect < 1.19) {
    const short = 1 - smooth(500, 765, viewportHeight);
    const shot = (a, b, c, end) => smooth(a, b, s) * (1 - smooth(c, end, s));
    const boost = f.down ? shot(150, 167, 272, 292) : shot(4.2, 5.8, 8, 10.3) + shot(13.8, 17, 64, 72);
    const retro = shot(360, 367, 425, 443);
    const descent = f.down ? shot(449, 458, 546, 554) : 0;
    const portrait = (1 - smooth(0.71, 1.19, aspect)) * (boost + retro + descent);
    const span = 2 * d * Math.tan(0.5 * fov * DEG);
    const width = mix(87, 80, descent);
    const height = mix(177, 140, descent * (1 - smooth(474, 492, s))) * (1 + 0.24 * short);
    const fit = clamp(Math.max(width / aspect, height) / span, 1, adjust);
    adjust = mix(adjust, fit, portrait);
    y = mix(y, 0.58 * y - 0.087 - 0.128 * short, portrait);
  }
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
