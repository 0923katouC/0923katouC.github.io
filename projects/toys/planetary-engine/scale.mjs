// Metres, measured upward from the common comparison plane. Only solids count.
export const TYPES = {
  drive: { name: '推进型', id: 'PE–01', height: 11000, diameter: 30000, label: '行星发动机' },
  steer: { name: '转向型', id: 'SE–03', height: 8614, diameter: 32570, label: '苏拉威西三号' },
};
export const SUMMIT = 8848.86,
  EARTH_RADIUS = 12288,
  ENGINE_X = -14400,
  PEAK_X = 16200;
export const EMITTER = (10303 * TYPES.drive.diameter) / TYPES.steer.diameter;
export const SIZE = TYPES.drive.height;
export const AXIS = 8;
// Coastal installation in the Gabon terminal's east/up/south metre frame.
export const GABON = Object.freeze({ east: 17650, south: -8960, power: 0.5 });
export const clamp = (v, lo = 0, hi = 1) => Math.min(Math.max(v, lo), hi);
export const blend = (lo, hi, x) => {
  const q = clamp((x - lo) / (hi - lo));
  return q * q * (3 - 2 * q);
};
export const interpolate = (a, b, t) => a + (b - a) * t;
export function dimensions(id) {
  const model = TYPES[id];
  if (!model) throw new Error('Unknown engine');
  const x = model.diameter / TYPES.drive.diameter,
    y = model.height / SIZE;
  return { ...model, x, y, emitter: x * EMITTER, gap: model.height - SUMMIT, ratio: model.height / SUMMIT };
}
export function runProgram(time) {
  const q = clamp(time, 0, 36);
  return {
    power: blend(3.5, 13.5, q) * (1 - blend(28, 35, q)),
    flaps: blend(0.4, 7.5, q) * (1 - blend(29.5, 36, q)),
    feed: blend(0, 4, q) * (1 - blend(31, 36, q)),
    rpm: blend(0.5, 9, q) * (1 - blend(30, 36, q)),
  };
}
export const sectionNames = [
  ['01', '围护坝与闸口', '环坝、消能坡面、检修廊与八座运输闸口'],
  ['02', '基床与散热井', '基床、环形管道、冷却塔阵列和外围厂房'],
  ['03', '中央承力柱', '底部基座、立柱、密封层和竖直换热管'],
  ['04', '八向支撑腿', '八条放射状变截面桁架、支座和多级液压撑杆'],
  ['05', '进料高架桥', '双向运输道、桥墩、联动传送装置与矿石货车'],
  ['06', '重聚变主机', '分层反应室、设备舱、承力环与竖向换热站'],
  ['07', '发射器外环', '环形装甲、八组径向校准器与中央支撑座'],
  ['08', '磁约束喷口', '径向导流槽、喷口隔热壁、顶部线圈和核心阵列'],
  ['09', '可动散热机构', '升降遮板、外侧散热叶、伸缩推杆和开合导流片'],
];
