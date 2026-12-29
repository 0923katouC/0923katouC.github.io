import { buildCoating, coolant, FIRST, LAST } from './coolant.mjs?v=20261229d';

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
// The launch and sound barrier use the same zero as the "distance from pad"
// readout. For constant jerk j, x=j t³/6 and v=j t²/2. Thus t_M=3 x_M/c.
// Evaluate the sound speed at the corresponding altitude above sea level.
export const LAUNCH = 1000,
  MACH_HEIGHT = 2000,
  ACCEL = 10 * G,
  HOLD = 60;
const machSpeed = soundSpeed(H0 + MACH_HEIGHT);
export const SONIC = (3 * MACH_HEIGHT) / machSpeed;
export const JERK = (2 * machSpeed) / (SONIC * SONIC);
const reach = (x) => Math.cbrt((6 * x) / JERK);
export const EJECT = reach(LAUNCH),
  CLOUD_BASE = reach(2820 - H0),
  CLOUD_TOP = reach(6300 - H0),
  ROCKET = reach(15000);
export const MAX_THRUST = ACCEL / JERK,
  BOOST_END = MAX_THRUST + HOLD,
  HANDOFF = BOOST_END + 8;
export const FLIP = 2700,
  REVERSE = 2780;

// [start, finish, peak in g]. Each raised-cosine pulse adds a definite
// velocity increment. The car coasts between firings, never snapping back.
export const PULSES = [
  [2.8, 3.4, 1.5],
  [3.7, 4.3, 2.75],
  [4.6, 5.2, 4],
];
export const DEPART = PULSES[0][0],
  RETURN_IGNITION = 5.4,
  RETURN_FULL = 6.2,
  RETURN_CUTOFF = RETURN_FULL + HOLD,
  RETURN_HANDOFF = RETURN_CUTOFF + 8;

// Closed-form integrals keep the UI, motion, sound and arbitrary seeks on
// one clock. x is travel distance, positive on either leg. Only the first
// upward ramp is linear; subsequent changes in acceleration use half cosines.
function accelerate([t0, x0, v0, a0], end, a1, linear, t) {
  const h = t - t0,
    duration = end - t0,
    da = a1 - a0;
  const u = h / duration,
    z = pi * u;
  const a = a0 + da * (linear ? u : 0.5 * (1 - Math.cos(z)));
  const v = v0 + a0 * h + da * duration * (linear ? 0.5 * u * u : 0.5 * (u - Math.sin(z) / pi));
  const x =
    x0 +
    v0 * h +
    0.5 * a0 * h * h +
    da * duration * duration * (linear ? (u * u * u) / 6 : u * u * 0.25 - (1 - Math.cos(z)) / (2 * pi * pi));
  return [x, v, a];
}
function schedule(rows) {
  let current = [0, 0, 0, 0];
  const sections = rows.map(([end, a, linear = false]) => {
    const from = current;
    current = [end, ...accelerate(from, end, a, linear, end)];
    return { from, end, a, linear };
  });
  const [, x, v] = current;
  return {
    x,
    v,
    sample(t) {
      for (const s of sections) if (t < s.end) return accelerate(s.from, s.end, s.a, s.linear, t);
      return [x, v, 0];
    },
  };
}
const ascentStart = schedule([
  [MAX_THRUST, ACCEL, true],
  [BOOST_END, ACCEL],
  [HANDOFF, 0],
]);
const descentStart = schedule([
  ...PULSES.flatMap(([start, end, g]) => [
    [start, 0],
    [(start + end) / 2, g * G],
    [end, 0],
  ]),
  [RETURN_IGNITION, 0],
  [RETURN_FULL, ACCEL],
  [RETURN_CUTOFF, ACCEL],
  [RETURN_HANDOFF, 0],
]);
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
const climb = trajectory(ascentStart.x, [
  [HANDOFF, ascentStart.v],
  [1500, null],
  [FLIP, null],
  [4080, 10],
  [T, 0],
]);
const descent = trajectory(descentStart.x, [
  [RETURN_HANDOFF, descentStart.v],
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
  if (down && t < RETURN_HANDOFF) return descentStart.sample(t);
  if (!down && t < HANDOFF) return ascentStart.sample(t);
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
function downwardCrossing() {
  let lo = 4150,
    hi = 4170;
  for (let i = 0; i < 48; i++) {
    const m = (lo + hi) * 0.5,
      [x, v] = along(m, true);
    if (v > soundSpeed(H0 + D - x)) lo = m;
    else hi = m;
  }
  return 0.5 * (lo + hi);
}
export const SUBSONIC = downwardCrossing();
export const phases = [
  [0, '电磁弹射', '沿缆加速度线性上升', 'MAGLEV'],
  [EJECT, '涡轮接力', '完成千米弹射 · 八喷口接力', 'TURBINE'],
  [SONIC, '突破音障', '距发射位 2 km · 音爆', 'MACH 1'],
  [CLOUD_BASE, '穿越云层', '涡轮增推 · 进入积云', 'CLOUD ENTRY'],
  [CLOUD_TOP, '冲出云层', '云缘扩散 · 凝结尾迹', 'CLOUD BREAK'],
  [ROCKET, '火箭推进', '涡轮关机 · 火箭增推', 'ROCKET'],
  [MAX_THRUST, '恒加速上行', '10 g · 持续 60 秒', 'FULL POWER'],
  [BOOST_END, '推力收束', '火箭降功率 · 转交牵引', 'CUTOFF'],
  [HANDOFF, '缆索牵引', '方舟端牵引加速', 'TRACTION'],
  [1500, '匀速巡航', '沿导缆等速上行', 'CRUISE'],
  [FLIP, '引擎翻转', '四组动力舱翻转 180°', 'TURNOVER'],
  [REVERSE, '反推制动', '喷口朝向方舟 · 沿缆减速', 'BRAKING'],
  [4080, '进站接驳', '方舟 · 02 号泊位', 'APPROACH'],
  [4167, '磁吸梁下放', '八点捕获 · 对准接口', 'CAPTURE'],
  [4192, '泊位锁定', '锁靴合拢 · 廊桥伸出', 'MOORING'],
  [T, '接驳完成', '方舟国际空间站', 'DOCKED'],
];
export const returnPhases = [
  [0, '空间站解锁', '收回廊桥 · 松开锁靴', 'RELEASE'],
  [DEPART, '三次点推', '喷口朝上 · 脱离泊位', 'PULSES'],
  [RETURN_IGNITION, '主推点火', '八喷口同步增推', 'IGNITION'],
  [RETURN_FULL, '全功率下行', '向地球加速 · 持续 60 秒', 'FULL POWER'],
  [RETURN_CUTOFF, '推力收束', '火箭降功率 · 转交牵引', 'CUTOFF'],
  [RETURN_HANDOFF, '下行牵引', '沿缆下行 · 继续加速', 'TRACTION'],
  [1500, '匀速返回', '沿导缆等速下行', 'CRUISE'],
  [FLIP, '引擎翻转', '四组动力舱翻转 180°', 'TURNOVER'],
  [REVERSE, '反推制动', '喷口朝向地球 · 降低入射速度', 'BRAKING'],
  [4016, '冰盾展开', '冷却桁架下放 · 防护翼展开', 'ICE SHIELD'],
  [FIRST + 3, '冰层凝结', '网格供水 · 冰膜铺展', 'FREEZING'],
  [4080, '大气再入', '迎风水膜受压 · 雾滴回卷', 'REENTRY'],
  [4098, '冰盾烧蚀', '持续补水 · 迎风面汽化', 'ABLATION'],
  [4129, '冰盾回收', '热流减弱 · 收拢防护翼', 'RECOVERY'],
  [4143, '涡轮制动', '末段制动 · 进入对流层', 'TURBINE'],
  [4151, '穿云下降', '云顶扰动 · 观察尾迹', 'CLOUD DIVE'],
  [SUBSONIC, '亚声速进场', '涡轮辅助减速', 'SUBSONIC'],
  [4185, '地面回收', '加蓬 · 02 号发射位', 'LANDING'],
  [T, '着陆完成', '支臂锁定 · 加蓬海上始发站', 'LANDED'],
];
// Guide/air forces account for support, drag and the residual acceleration.
// With fixed mass and effective exhaust speed in each engine mode, jet
// kinetic power = thrust * exhaustSpeed / 2. Normalise to that mode's 10 g
// output. The visual length law is illustrative, not a nozzle flow solve.
function jets(t, down, a) {
  let share = 0,
    rocket = 0;
  if (!down && t < HANDOFF) {
    share = smooth(EJECT - 0.72, EJECT, t);
    rocket = smooth(ROCKET - 1.25, ROCKET + 1.25, t);
  } else if (down && t >= DEPART && t < RETURN_HANDOFF) {
    share = rocket = 1;
  } else if (t >= REVERSE && t < 3970) {
    share = smooth(REVERSE, REVERSE + 12, t) * (1 - smooth(3915, 3970, t));
    rocket = 1;
  } else if (down && t >= 4143) {
    share = smooth(4143, 4147, t) * (1 - smooth(4192, 4198, t));
  }
  const jetAccel = a * share,
    power = clamp(Math.abs(jetAccel) / ACCEL);
  const jetLength = mix(40, 54, rocket) * Math.sqrt(power);
  return { jetAccel, power, jetLength, rocket };
}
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
  // Controls water supply and phase loss. No calibrated temperature scale.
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
    ...jets(t, down, a || 0),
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
  if (f.down && f.t >= FIRST && f.t < 4129) {
    const z = coolant(f);
    const effect =
      f.t < FIRST + 3
        ? '网格开始浸润'
        : f.t < 4080
          ? '冰膜铺展'
          : f.t < 4098
            ? '迎风面受压'
            : f.t < 4116
              ? '冰膜汽化'
              : '雾滴回卷';
    return '供水 ' + Math.round(z.spray * 100) + '% · ' + effect;
  }
  if (f.down && f.t < DEPART) {
    if (f.t < 1.22) return '收回廊桥 · 松开锁靴';
    return '磁吸梁收起 · 喷口转向方舟';
  }
  if (f.phase[3] === 'PULSES') {
    const index = PULSES.findLastIndex(([t]) => t <= f.t);
    return '点推 ' + (index + 1) + ' / 3 · ' + (f.t < PULSES[index][1] ? '短时点火' : '惯性滑行');
  }
  if (f.phase[3] === 'FULL POWER') {
    const start = f.down ? RETURN_FULL : MAX_THRUST;
    return '10 g · 还剩 ' + Math.ceil(start + HOLD - f.t) + ' 秒';
  }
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
// The renderer and the telemetry sample the same material history.
let coating;
const dry = { flowTime: 0, ice: 0, liquid: 0, vapor: 0, feed: 0, shed: 0 };
export function coatingAt(t, pixels) {
  if (t < FIRST || t >= LAST) {
    pixels?.fill(0);
    return dry;
  }
  coating ??= buildCoating((time) => state(time, true));
  return coating.at(t, pixels);
}
// Independent actuator tracks allow jumping to any frame without replaying history.
export function drives(t, down = false, f = state(t, down)) {
  const ramp = (a, b) => smooth(a, b, t);
  const turn = clamp((t - FLIP) / (REVERSE - FLIP));
  // On departure the yokes open only after the four jaws have cleared.
  const flip = down ? clamp((t - 1.22) / 1.48) * (1 - turn) : turn * (1 - ease(3970, 4050, t));
  // Keep all four cases outboard for the entire departure burn. This clears
  // the pressurised transfer tunnel on the aft side of Ark's berth.
  const reseat = down ? ramp(RETURN_HANDOFF, RETURN_HANDOFF + 4) : 1;
  const extension = 4.45 * smooth(0, 0.13, flip) * (1 - reseat * smooth(0.87, 1, flip));
  const ice = down ? ramp(4016, 4053) * (1 - ramp(4129, 4143)) : 0;
  const { pressure, stress, reach, spray } = coolant(f);
  const stock = down ? coatingAt(t) : dry;
  const frost = stock.ice;
  const evaporated = stock.vapor / Math.max(0.00001, stock.vapor + stock.shed);
  const vapor = clamp(stock.vapor / 0.26);
  const fan = down
    ? ramp(4143, 4147) * (1 - ramp(4192, 4198))
    : (0.19 + 0.81 * ramp(0, EJECT)) * (1 - ramp(ROCKET - 1.25, ROCKET + 1.25));
  const burn = f.power ** 0.36;
  const pull = down
    ? ramp(RETURN_CUTOFF, RETURN_HANDOFF) * (1 - ramp(4186, T))
    : ramp(BOOST_END, HANDOFF) * (1 - ramp(4080, 4198));
  const spinTime = down ? clamp(t - 4143, 0, 55) : Math.min(t, ROCKET - 1.25);
  const coast = clamp((t - ROCKET + 1.25) / 2.5);
  return {
    impulse: down ? 0 : ramp(0, 0.42) * (1 - ramp(EJECT - 0.72, EJECT)) * (0.12 + 0.88 * clamp(t / EJECT)),
    fan,
    boost: burn * f.rocket,
    burn,
    power: f.power,
    jetLength: f.jetLength,
    rocket: f.rocket,
    pull,
    flip,
    extension,
    ice,
    frost,
    spray,
    pressure,
    stress,
    reach,
    stock,
    evaporated,
    vapor,
    braking: t >= FLIP && t < 4080,
    speed: f.v,
    dock: down ? 1 - clamp((t - 0.83) / 1.12) : clamp((t - 4066) / 30),
    capture: down ? 1 - clamp((t - 0.23) / 1.16) : clamp((t - 4167) / 28),
    locks: down ? 1 - clamp((t - 0.14) / 1.08) : clamp((t - 4192) / 7.6),
    bridge: down ? 1 - clamp(t / 1.03) : clamp((t - 4194) / 6),
    lock: down ? ramp(0, 0.33) * (1 - ramp(4199, T)) : 1 - ramp(4199, T),
    spin: down ? -spinTime : spinTime + 2.5 * (coast - coast ** 3 + 0.5 * coast ** 4),
    tilt: down ? 1 - ramp(1500, 2650) : ramp(1540, 2660) * (1 - ramp(4060, 4197)),
  };
}
