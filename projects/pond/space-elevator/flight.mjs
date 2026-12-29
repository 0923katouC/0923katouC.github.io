// SI units in the rotating guide frame. h always increases towards Ark, on both trips.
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
export const LAUNCH = 1000,
  ACCEL = 10 * G,
  BOOST_END = 60;
export const EJECT = Math.sqrt((2 * LAUNCH) / ACCEL),
  ROCKET = 17.5;
export const FLIP = 2700,
  REVERSE = 2780;
const release = 8,
  handoff = BOOST_END + release;

// The guide, turbine and rocket share the initial acceleration. After 60 s the
// acceleration (not the velocity) eases to zero. Integrate the cosine analytically.
function boost(t) {
  if (t <= BOOST_END) return [0.5 * ACCEL * t * t, ACCEL * t, ACCEL];
  const dt = t - BOOST_END,
    w = pi / release;
  return [
    ACCEL * (0.5 * BOOST_END ** 2 + BOOST_END * dt + 0.25 * dt ** 2 + (1 - Math.cos(w * dt)) / (2 * w * w)),
    ACCEL * (BOOST_END + 0.5 * (dt + Math.sin(w * dt) / w)),
    0.5 * ACCEL * (1 + Math.cos(w * dt)),
  ];
}
// Each subsequent velocity ramp has mean speed (v0+v1)/2. Solve the total
// distance constraint once, including departure, braking and terminal capture.
function trajectory(start, list) {
  let known = start,
    weight = 0;
  for (let i = 1; i < list.length; i++) {
    const dt = (list[i][0] - list[i - 1][0]) * 0.5;
    for (const [, v] of [list[i - 1], list[i]]) {
      if (v === null) weight += dt;
      else known += dt * v;
    }
  }
  const cruise = (D - known) / weight;
  let x = start;
  const knots = list.map(([t, u], i) => {
    const v = u ?? cruise;
    if (i) x += (v + (list[i - 1][1] ?? cruise)) * 0.5 * (t - list[i - 1][0]);
    return [t, v, x];
  });
  // Refer late segments to the destination to avoid accumulating position error.
  knots.at(-1)[2] = D;
  for (let j = knots.length - 2; knots[j][0] > FLIP; j--) {
    const [t, v] = knots[j],
      [end, w, at] = knots[j + 1];
    knots[j][2] = at - (end - t) * (v + w) * 0.5;
  }
  return { knots, cruise };
}
const [startHeight, startSpeed] = boost(handoff);
const climb = trajectory(startHeight, [
  [handoff, startSpeed],
  [1500, null],
  [FLIP, null],
  [4080, 10],
  [T, 0],
]);
const descent = trajectory(0, [
  [0, 0],
  [120, 10],
  [1500, null],
  [FLIP, null],
  [4080, 3200],
  [4125, 960],
  [4150, 440],
  [4170, 125],
  [4185, 22],
  [T, 0],
]);
export const V = climb.cruise,
  RETURN_V = descent.cruise;
function along(t, down) {
  if (!down && t < handoff) return boost(t);
  if (t >= T) return [D, 0, 0];
  const { knots } = down ? descent : climb;
  let k = 1;
  while (t >= knots[k][0]) k++;
  const [start, v, x] = knots[k - 1],
    [end, w] = knots[k];
  const dt = end - start,
    u = (t - start) / dt,
    z = pi * u;
  return [
    x + dt * (v * u + 0.5 * (w - v) * (u - Math.sin(z) / pi)),
    v + 0.5 * (w - v) * (1 - Math.cos(z)),
    ((0.5 * (w - v) * pi) / dt) * Math.sin(z),
  ];
}
// Simple local sound speed for the lower atmosphere. Suppress Mach readings
// outside our air model. The bow shock is timed from the actual crossing.
export function soundSpeed(alt) {
  const km = alt / 1000;
  const kelvin =
    288.15 -
    6.5 * Math.min(km, 11) +
    clamp(km - 20, 0, 12) +
    2.8 * clamp(km - 32, 0, 15) -
    2.8 * clamp(km - 51, 0, 20) -
    2 * clamp(km - 71, 0, 15);
  return Math.sqrt(1.4 * 287.05 * kelvin);
}
function crossing(down) {
  let lo = down ? 4150 : 0,
    hi = down ? 4170 : EJECT;
  for (let i = 0; i < 48; i++) {
    const m = (lo + hi) * 0.5,
      [x, v] = along(m, down);
    if (v < soundSpeed(H0 + (down ? D - x : x)) !== down) lo = m;
    else hi = m;
  }
  return (lo + hi) * 0.5;
}
export const SONIC = crossing(false),
  SUBSONIC = crossing(true);
export const CLOUD_TOP = Math.sqrt((2 * (6300 - H0)) / ACCEL);
export const phases = [
  [0, '电磁弹射', '电磁导轨 · 弹射行程 1 km', 'MAGLEV'],
  [SONIC, '突破音障', '音爆 · 跨声速凝结云', 'MACH 1'],
  [EJECT, '涡轮接力', '完成千米弹射 · 八喷口点火', 'TURBINE'],
  [8, '穿越云层', '涡轮全推力 · 进入积云', 'CLOUD ENTRY'],
  [CLOUD_TOP, '冲出云层', '云缘扩散 · 凝结尾迹', 'CLOUD BREAK'],
  [ROCKET, '火箭推进', '涡轮关机 · 双喷口火箭接力', 'ROCKET'],
  [BOOST_END, '推力收束', '10 g 加速完成 · 转交牵引', 'CUTOFF'],
  [handoff, '缆索牵引', '方舟端牵引加速', 'TRACTION'],
  [1500, '匀速巡航', '沿导缆等速上行', 'CRUISE'],
  [FLIP, '引擎翻转', '四组动力舱翻转 180°', 'TURNOVER'],
  [REVERSE, '反推制动', '喷口朝向方舟 · 沿缆减速', 'BRAKING'],
  [4080, '进站接驳', '方舟 · 02 号泊位', 'APPROACH'],
  [4167, '磁吸梁下放', '八点捕获 · 对准接口', 'CAPTURE'],
  [4192, '泊位锁定', '锁靴合拢 · 廊桥伸出', 'MOORING'],
  [T, '接驳完成', '方舟国际空间站', 'DOCKED'],
];
export const returnPhases = [
  [0, '空间站解锁', '收回廊桥 · 解除磁吸', 'RELEASE'],
  [34, '离开方舟', '收起顶部接口 · 离开泊位', 'DEPARTURE'],
  [120, '下行加速', '牵引索放缆 · 喷口朝上', 'DESCENT'],
  [1500, '匀速返回', '沿导缆等速下行', 'CRUISE'],
  [FLIP, '引擎翻转', '四组动力舱翻转 180°', 'TURNOVER'],
  [REVERSE, '反推制动', '喷口朝向地球 · 降低入射速度', 'BRAKING'],
  [4016, '冰盾展开', '冷却桁架下放 · 防护翼展开', 'ICE SHIELD'],
  [4060, '冰层凝结', '喷淋冻结 · 迎风面封闭', 'FREEZING'],
  [4080, '大气再入', '弓形激波 · 气动加热', 'REENTRY'],
  [4098, '冰盾烧蚀', '冰层汽化吸热 · 碎冰脱落', 'ABLATION'],
  [4129, '冰盾回收', '热流减弱 · 收拢防护翼', 'RECOVERY'],
  [4143, '涡轮制动', '末段制动 · 进入对流层', 'TURBINE'],
  [4151, '穿云下降', '云顶扰动 · 观察尾迹', 'CLOUD DIVE'],
  [SUBSONIC, '亚声速进场', '涡轮辅助减速', 'SUBSONIC'],
  [4185, '地面回收', '加蓬 · 02 号发射位', 'LANDING'],
  [T, '着陆完成', '支臂锁定 · 加蓬海上始发站', 'LANDED'],
];
export function state(t, down = false) {
  t = clamp(t, 0, T);
  const [x, speed, acc] = along(t, down);
  const h = clamp(down ? D - x : x, 0, D),
    alt = H0 + h;
  const v = down && speed ? -speed : speed,
    a = down && acc ? -acc : acc;
  const radial = a + grav(h),
    east = 2 * OMEGA * v,
    n = Math.hypot(radial, east) / G;
  const list = down ? returnPhases : phases;
  let k = 0;
  while (k + 1 < list.length && t >= list[k + 1][0]) k++;
  const mach = alt < 86000 ? speed / soundSpeed(alt) : null;
  // Relative stagnation heating for a fixed radius, with exponential density.
  // Only used for lighting, ablation and sound. No calibrated temperature scale.
  const heat = down
    ? clamp((Math.exp(-alt / 14400) * (speed / 1000) ** 3 * smooth(850, 1550, speed)) / 0.205)
    : 0;
  return {
    t,
    h,
    v,
    a: a || 0,
    n,
    radial,
    east,
    k,
    rem: D - h,
    alt,
    down,
    phase: list[k],
    mach,
    heat,
    distance: x,
    left: D - x,
  };
}
// A 60-second raised cosine ramp on the display clock. Integrate the speedup exactly.
export function screen(s) {
  s = clamp(s, 0, SHOW);
  if (s <= 180) return { t: s, rate: 1 };
  if (s >= 480) return { t: s + 3600, rate: 1 };
  if (s >= 240 && s <= 420) return { t: 690 + 16 * (s - 240), rate: 16 };
  const rise = s < 240,
    u = (s - (rise ? 180 : 420)) / 60;
  const r0 = rise ? 1 : 16,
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
export function clock(t, long = false) {
  t = Math.floor(t + 1e-7);
  return [long ? Math.floor(t / 3600) : null, Math.floor(t / 60) % (long ? 60 : 10000), t % 60]
    .filter((q) => q !== null)
    .map((n) => String(n).padStart(2, '0'))
    .join(':');
}
export function preciseClock(t, long = false) {
  const centis = Math.round(t * 100);
  return clock(centis / 100, long) + '.' + String(centis % 100).padStart(2, '0');
}
export function phaseDetail(f) {
  if (f.phase[3] === 'TURNOVER') {
    const alpha = Math.round(180 * smooth(0.13, 0.87, clamp((f.t - FLIP) / (REVERSE - FLIP))));
    return alpha === 0
      ? '动力舱向外伸出'
      : alpha === 180
        ? '转轴锁定 · 准备反推'
        : '动力舱转角 ' + alpha + '° / 180°';
  }
  if (!f.down && f.t >= 4066 && f.t < 4096) return '顶部接口展开';
  if (!f.down && f.t >= 3970 && f.t < 4050) return '反推关机 · 引擎复位';
  if (!f.down && f.t >= 4096 && f.t < 4167) return '02 号泊位对准';
  if (f.down && f.t >= 4198 && f.t < T) return '支臂合拢 · 地面接驳';
  return f.phase[2];
}
// Independent actuator tracks allow jumping to any frame without replaying history.
export function drives(t, down = false) {
  const ramp = (a, b) => smooth(a, b, t);
  const brake = ramp(REVERSE, REVERSE + 22) * (1 - ramp(3860, 3970));
  const turn = clamp((t - FLIP) / (REVERSE - FLIP));
  const flip = down ? ease(98, 160, t) * (1 - turn) : turn * (1 - ease(3970, 4050, t));
  const ice = down ? ramp(4016, 4053) * (1 - ramp(4129, 4143)) : 0;
  const frost = down ? ramp(4045, 4077) * (1 - ramp(4121, 4136)) : 0;
  const fan = down
    ? ramp(4142, 4155) * (1 - ramp(4187, 4198))
    : (0.23 + 0.77 * ramp(0, EJECT)) * (1 - ramp(ROCKET - 1, ROCKET + 2));
  const ignition = down ? fan : fan * ramp(EJECT - 0.65, EJECT + 0.28);
  const boost = down
    ? Math.max(brake, ramp(162, 250) * (1 - ramp(1100, 1450)))
    : Math.max(ramp(ROCKET - 1, ROCKET + 1) * (1 - ramp(BOOST_END, handoff)), brake);
  const dockTime = down ? T - t : t;
  const pull = down ? ramp(2, 26) * (1 - ramp(4186, T)) : ramp(60, handoff) * (1 - ramp(4080, 4198));
  const spinTime = down ? clamp(t - 4142, 0, 56) : Math.min(t, ROCKET - 1);
  const coast = clamp((t - ROCKET + 1) / 3);
  return {
    impulse: down ? 0 : ramp(0, 0.16) * (1 - ramp(EJECT - 0.52, EJECT + 0.1)),
    fan,
    boost,
    burn: Math.max(boost, ignition),
    pull,
    flip,
    ice,
    frost,
    braking: t >= FLIP && t < 4080,
    speed: state(t, down).v,
    dock: clamp((dockTime - 4066) / 30),
    capture: clamp((dockTime - 4167) / 28),
    locks: clamp((dockTime - 4192) / 7.6),
    bridge: clamp((dockTime - 4194) / 6),
    lock: down ? ramp(0, 1) * (1 - ramp(4199, T)) : 1 - ramp(4199, T),
    spin: down ? -spinTime : spinTime + 3 * (coast - coast ** 3 + 0.5 * coast ** 4),
    tilt: down ? ramp(120, 420) * (1 - ramp(1500, 2650)) : ramp(1540, 2660) * (1 - ramp(4060, 4197)),
  };
}
