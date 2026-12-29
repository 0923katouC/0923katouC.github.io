import * as T from './three.mjs';
import { CW, clamp, smooth, mix, display } from './flight.mjs?v=20261229d';
import { rise, rackRadius } from './datum.js?v=20261229d';
import { east, south } from './earth/origin.mjs?v=20261230pe1';
export const DEG = Math.PI / 180;
const V = (...q) => new T.Vector3(...q);
// [screen second, azimuth, elevation, range (m), vertical field (deg),
//  centre displacement in half-frame units right/up, roll (deg)]
// Positive pitch looks down toward the Earth. The camera never detaches in the one-take mode.
export const keys = [
  [0, 18.8, 22.2, 83, 39.7, -0.022, -0.028, 0],
  [1.35, 18.5, 18, 74, 39.2, -0.02, -0.016, 0],
  [3.6, 19.3, 15, 70, 43, -0.02, 0.028, -0.7],
  [7.1, 23, 8, 65, 52, -0.01, -0.05, -2.8],
  [9.8, 31, 13, 85, 56, 0.06, -0.08, -3.7],
  [12, 38, 22, 122, 54, 0.065, -0.12, -1.2],
  [14.35, 44, 18, 109, 46, 0.034, -0.21, 1.6],
  [16, 50, 4, 101, 43, -0.06, -0.25, 1.9],
  [18.09, 59, 20, 132, 52, -0.027, -0.117, 0.91],
  [19.87, 61, 21, 123, 49, -0.071, -0.185, 1.02],
  [22.5, 53, 8.3, 108, 46, -0.095, -0.266, 2.2],
  [24.6, 43, 45, 170, 49, -0.063, -0.245, 3.1],
  [26.3, 36, 76, 245, 50, 0.038, -0.317, 4.7],
  [27.9, 31, 81, 228, 48, 0.082, -0.27, 6.8],
  // The cable and the rim of the planetary engine cross the same altitude.
  [32, 26, 7, 155, 47, 0.33, -0.25, 2.8],
  [34.3, 27, 2, 149, 47, 0.34, -0.29, 0.2],
  [37.5, 25, 7, 165, 46, 0.27, -0.34, -1.3],
  [41, 24, 6, 170, 46, 0.12, -0.366, -2.2],
  [48.3, 29, -13, 171, 43, -0.09, -0.39, -0.9],
  [60, 76, -7.5, 158, 45, -0.085, -0.369, 1.87],
  [75, 162, 11, 168, 45, -0.14, -0.36, 1.44],
  [89, 249, 27, 171, 46, 0.11, -0.35, 3.6],
  [99, 307, 14, 165, 43, 0.084, -0.376, 0.45],
  [108.3, 346, -3, 157, 46, 0.03, -0.364, -1.3],
  [112, 359, 2, 141, 43, -0.04, -0.26, -1.7],
  [116.3, 372, 14, 92, 38, -0.064, -0.052, -1.72],
  [129, 408, 32, 102, 39.5, -0.197, 0.012, -2.45],
  [150, 460, 58, 153, 40, 0.177, -0.14, 4.3],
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
  [373.2, 477, 12, 93, 40, 0.045, 0.04, -2.8],
  [384, 453, 19, 111, 41, -0.01, 0.066, -3.44],
  [401, 397, 5.1, 104, 41, -0.122, 0.126, 0.6],
  [420, 324, -7, 110, 42, 0.07, 0.117, 2.37],
  [434, 224, -29, 141, 40, 0.192, 0.147, 0.72],
  [442, 142, -62.2, 195, 36, 0.24, 0.124, -2.05],
  [451, 114, -79.6, 273, 33, 0.32, 0.256, -2.04],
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
  [1.2, 6, 6, 94, 39, -0.022, 0.118, -0.36],
  [2.74, 10, 1, 94, 41, -0.04, 0.137, -0.4],
  [3.9, 14, -2.8, 108, 43, -0.05, 0.207, -0.71],
  [5.18, 19, -5.3, 128, 44, -0.066, 0.283, -1.3],
  [6.24, 22, -8.1, 158, 47, -0.07, 0.322, -1.82],
  [7.93, 18, -21, 175, 47, -0.032, 0.303, -2.24],
  [9.95, 7, -42, 188, 46, 0.021, 0.256, -0.8],
  [12.5, -19, -67, 214, 44, 0.145, 0.241, 1.16],
  [15.45, -42, -70, 227, 42, 0.086, 0.15, 3.66],
  [20, -68, -31, 172, 43, -0.094, 0.314, 2.62],
  [26, -89, -6, 163, 46, -0.13, 0.34, 1.18],
  [37, -114, 16, 172, 43, -0.091, 0.34, -0.75],
  [51, -151, 26, 178, 45, -0.042, 0.331, -2.1],
  [61, -182, 9, 169, 43, 0.078, 0.341, -2.96],
  [66.2, -197, 2, 161, 46, 0.1, 0.33, -2.5],
  [70, -208, 5, 133, 45, 0.086, 0.249, -1.8],
  [74.2, -218, 11, 97, 42, 0.047, -0.036, -0.65],
  [94, -251, 25, 86, 39, -0.1, 0.037, 1.04],
  [126, -297, 52, 148, 42, -0.17, -0.22, 4.4],
  [150, -328, 33, 106, 39, -0.12, -0.156, 2.83],
  [179, -356, 6, 87, 39, 0.038, 0.02, -0.75],
  [210, -389, -12, 78, 42, -0.137, 0.072, -2.9],
  [238, -402, 19, 106, 42, 0.023, 0.11, 0.93],
  [270, -361, 47, 138, 39, 0.14, -0.137, -1.5],
  [292, -331, 28, 112, 42, 0.086, -0.04, -2.8],
  [315, -356, 61, 155, 42, -0.21, -0.285, -14.2],
  [338, -379, 68, 179, 41, -0.57, -0.422, -42.4],
  [355, -414, 37, 132, 41, -0.062, -0.09, -14.5],
  [365.6, -441, 5, 81, 38, 0.06, 0.013, -1.4],
  [368, -450, -2, 78, 39, 0.045, -0.012, 0.62],
  [370.65, -458, -4, 101, 44, -0.023, -0.1, 1.2],
  [374, -470, -9, 95, 42, -0.09, -0.088, 2.6],
  [402, -524, 12, 111, 41, 0.084, -0.144, 4.74],
  [432, -583, 26, 117, 42, 0.04, -0.09, 1.09],
  [447, -620, 7, 142, 43, -0.06, -0.148, -2.3],
  [455, -682, -22, 88, 39, -0.018, -0.12, -1.5],
  [462, -701, -42, 74, 42, 0.036, -0.184, 1.7],
  [469, -720, -58, 99, 43, 0.004, -0.18, 4.2],
  [477, -736, -36, 108, 43, 0.028, -0.177, 1.94],
  [484, -744, -26, 112, 44, 0.02, -0.135, -0.9],
  [491, -740, -44, 111, 45, -0.045, -0.131, -2.78],
  [496, -734, -39, 120, 46, -0.059, -0.077, -3.5],
  [501, -749, -10, 159, 46, -0.06, 0.152, -3.02],
  [506, -789, 9, 182, 46, -0.08, 0.235, -2.4],
  [510, -809, -5, 155, 45, -0.011, 0.149, -0.4],
  [516, -823, -34, 124, 44, 0.051, -0.022, 1.2],
  [523, -880, -45, 111, 43, 0.08, -0.117, 2.86],
  [532, -971, -26, 107, 44, 0.024, -0.13, 2],
  [539, -1051, 4, 147, 47, 0.27, -0.14, -0.7],
  [542, -1053, -2, 142, 46, 0.29, -0.14, -0.7],
  [550, -1056, -13, 137, 46, 0.22, -0.04, -1.52],
  [554, -1068, -42, 160, 46, 0.035, 0.07, -2.9],
  [559, -1066, -8, 120, 47, 0.064, -0.04, -1.34],
  [567, -1050, 26, 113, 44, 0.08, -0.157, -0.06],
  [579, -1046, 37, 99, 42, -0.077, -0.167, 2.3],
  [589, -1056, 29, 85, 42, -0.055, -0.132, 0.7],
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
  ['film', '一镜到底', '随飞行进度跟拍', '1'],
  ['orbit', '自由环绕', '拖动观察轿厢', '2'],
  ['planet', '行星发动机', '加蓬沿岸 · PE–01', 'P'],
  ['nozzle', '行星喷口', '磁约束喷流与卷云', 'N'],
  ['window', '舷窗外', '沿舱壁看向地球', '3'],
  ['crew', '乘客舱', '座椅与约束架', '4'],
  ['roof', '对接平台', '顶盖和磁吸梁', '5'],
  ['pad', '始发站', '加蓬海上发射场', '6'],
  ['ark', '方舟全景', '空间站与建造船坞', '7'],
  ['berth', '02 号泊位', '地球侧接驳架', '8'],
  ['cw', '顶部配重', '距地表 90,000 km', '9'],
  ['line', '全线总览', '地球 · 方舟 · 配重', '0'],
  ['hoist', '顶部牵引机', '02 号泊位 · 对转轮组', 'W'],
  ['engine', '动力舱', '涡轮、喷口与翻转轴', 'E'],
  ['shield', '冰盾下方', '防护翼、冰层与烧蚀', 'I'],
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
      tuple = [8, -54, 86, 45, 0, 0, 0];
      focusShift.y = -12;
      break;
    case 'roof':
      tuple = [28, 22, 36, 37, 0, 0, 0];
      focusShift.y = 7.45;
      break;
    case 'planet':
      anchor = 0;
      origin = V(east, 3960, south + 4120);
      tuple = [49, 13, 43000, 42, 0, -0.1, 0];
      near = 2;
      break;
    case 'nozzle':
      anchor = 0;
      origin = V(east, 10520, south);
      tuple = [-24, 33, 15100, 43, 0, -0.08, 0];
      near = 1;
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
  if (id === 'planet' || id === 'nozzle') adjust = clamp((id === 'planet' ? 1.32 : 1.05) / aspect, 1, 2.85);
  const narrow = 1 - smooth(0.67, 1.695, aspect);
  const pass =
    (f.down
      ? smooth(532, 538, s) * (1 - smooth(550, 556, s))
      : smooth(29, 32, s) * (1 - smooth(38.5, 44, s))) * narrow;
  if (follow && pass > 0) {
    az -= pass * (f.down ? 16 : 15.8);
    x = mix(x, 0.51, pass);
  }
  // Keep a complete exhaust train between the navigation and instrument
  // bands on portrait displays. Leave the wider cloud and station shots open.
  if (follow && aspect < 1.19) {
    const short = 1 - smooth(500, 765, viewportHeight);
    const shot = (a, b, c, end) => smooth(a, b, s) * (1 - smooth(c, end, s));
    const boost = f.down
      ? shot(1.4, 4.8, 76, 87)
      : shot(13.4, 15.5, 16.5, 17.9) + shot(19.5, 21, 23.4, 25.1) + shot(30, 35, 109, 118);
    const retro = shot(360, 367, 448, 461);
    const descent = f.down ? shot(449, 458, 546, 554) : 0;
    const portrait = (1 - smooth(0.71, 1.19, aspect)) * (boost + retro + descent);
    const span = 2 * d * Math.tan(0.5 * fov * DEG);
    const width = mix(mix(87, 80, descent), 118, pass);
    const rocketShot = f.down ? 0 : shot(34, 41, 105, 116);
    const height =
      mix(177 + 12 * rocketShot, 140, Math.max(retro, descent * (1 - smooth(474, 492, s)))) *
      (1 + 0.24 * short);
    const fit = clamp(Math.max(width / aspect, height) / span, 1, adjust);
    adjust = mix(adjust, fit, portrait);
    y = mix(y, 0.58 * y - 0.087 - 0.128 * short - 0.025 * rocketShot, portrait);
    if (f.down) y += short * (0.028 * shot(5, 6, 7, 9) - 0.072 * shot(577, 586, 599, 600));
    else y -= short * 0.065 * shot(436, 445, 456, 468);
  }
  const tele =
    id === 'planet' || id === 'nozzle'
      ? Math.pow(adjust, 0.79)
      : follow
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
