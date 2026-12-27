import {
  PI,
  D,
  S,
  v,
  xz,
  mix,
  shades,
  map,
  group,
  place,
  orbit,
  oct,
  Forge,
  asset,
  steps,
  smooth,
  serial,
  unit,
  use,
  rig,
  polar,
  repeat,
  boltRing,
  rib,
  beamGrid,
  slideJoint,
} from '../model-kit/orbit-core.js';

// Counterweight B study (0800). Local Y is the long axis. The earth-facing connector is the low end.
export function build() {
  asset.name = 'COUNTERWEIGHT_B';
  const lid = unit(asset, 'C01', '顶层平台', '方形外沿、斜面整流壳、下沿遮板和中央凹井。', [0, 137, 0]);
  const plant = unit(asset, 'C02', '顶面设备井', '三组弧顶设备、两道检修走廊、线缆与服务舱。', [0, 211, 0]);
  const border = unit(
    asset,
    'C03',
    '角部格栅与天线',
    '四隅的折角格栅和上下探杆。图中没有给出天线频段。',
    [0, 72, 0]
  );
  const arrays = unit(
    asset,
    'C04',
    '四边展开阵列',
    '四组分片板阵通过成对轴座固定在平台边缘。面板材料与转角为推定。',
    [0, 19, 0]
  );
  const tower = unit(asset, 'C05', '变截面主塔', '由顶层向下收窄，四个切角承接摆臂座。');
  const rope = unit(
    asset,
    'C06',
    '束索与导向架',
    '四面索束从顶板下方的分线器向底部收拢。这里只保留站内索段。',
    [0, -2, 0]
  );
  const links = unit(asset, 'C07', '肩部承力臂', '四组肘形斜撑从顶板背面过渡到上摆臂支座。', [0, 12, 0]);
  const first = unit(
    asset,
    'C08',
    '上层配重',
    '四组三级叠片重块。每个重块的平行四杆机构维持承板倾角，伸缩杆两端跟随销轴。',
    [0, 0, 0]
  );
  const second = unit(
    asset,
    'C09',
    '下层配重',
    '下层支点随塔身收窄，和上层独立调节。调节范围依据机构空间选定。',
    [0, -43, 0]
  );
  const frame = unit(
    asset,
    'C10',
    '下部导轨桁架',
    '偏置竖梁、分层横撑、斜腹杆、引导轮与竖向线槽。',
    [0, -149, 0]
  );
  const slices = unit(
    asset,
    'C11',
    '侧置配重列',
    '按侧视图排布十二块独立配重。背面锁爪和导向结构按装配需要补足。',
    [-93, -149, 0]
  );
  const dock = unit(
    asset,
    'C12',
    '地球侧端接座',
    '保留底部法兰、两侧导向臂和独立接口坐标。没有连接电梯缆绳。',
    [0, -227, 0]
  );
  crown(lid, plant, border, arrays);
  trunk(tower, rope, links);
  pendulums(first, 0);
  pendulums(second, 1);
  lower(frame, slices, dock);
  steps.push(
    ['upper', '上层摆臂', '°', 16, 5],
    ['lower', '下层摆臂', '°', 16, 5],
    ['wings', '阵列倾转', '°', 38, 5]
  );
}
function crown(p, plant, border, arrays) {
  const b = new Forge('Crown fairing');
  b.block('iron', 0, -9, 0, 273, 22, 273, 19);
  b.block('shell', 0, -3.39, 0, 293, 3.13, 293, 16);
  b.block('graphite', 0, -0.48, 0, 288, 4.2, 288, 14);
  b.block('steel', 0, 1.01, 0, 270, 6, 270, 12);
  b.block('mid', 0, 4.89, 0, 216, 4.023, 215, 12);
  for (let j = 0; j < 4; j++) {
    b.local(0, 0, 0, (j * PI) / 2, (g) => {
      const side = (a, m, d) => [
        [-m, m],
        [m, m],
        [a - d * 0.5, a - d * 0.5],
        [a - d, a],
        [-a + d, a],
        [-a + d * 0.5, a - d * 0.5],
      ];
      g.loft('ivory', [
        [2.05, side(146, 91, 19)],
        [7.72, side(146, 91, 19)],
        [22, side(122, 94, 16)],
        [24, side(118, 96, 14)],
      ]);
      g.loft('shell', [
        [1.964, side(100, 85, 12)],
        [17.71, side(100, 85, 12)],
        [21.23, side(100, 89, 12)],
      ]);
      g.block('iron', 0, 19.64, 94, 159, 4.36, 7.01, 2.8, 'metal');
      for (let s of S) {
        g.block('ivory', s * 39.55, 22.216, 94, 75.005, 3.29, 6.03, 0.84);
        g.box('carbon', s * 120.1, -7.13, 7, 29, 1.432, 67);
        g.panel('slate', s * 119.981, -15, 6, 22.73, 6, 64.931);
        g.box('graphite', s * 118, -18.03, 0, 16.143, 0.67, 32);
        g.box('iron', s * 68, 12.991, 134.9, 0.399, 1.06, 26.772, 0, 0.541);
        g.box('pewter', s * 94, 13.156, 134.864, 0.42, 1.247, 27.861, 0, 0.534);
        g.box('iron', s * 21.06, 9.921, 139.47, 1.1, 1.048, 17, 0, 0.536);
        g.box('zinc', s * 55, 5.71, 146, 20, 1.251, 1.37);
        g.box('snow', s * 55, 5.86, 146.76, 12.94, 1.04, 0.725, 0, 0, 0, 'cold');
        for (let i = 0; i < 8; i++) {
          g.box('iron', s * (48 + i * 10.41), -1.98, 143.9, 6.8, 2, 3);
          g.box('pewter', s * (48 + i * 10.41), -13.263, 130.62, 5.3, 6.86, 8.26);
        }
        for (let i = 0; i < 6; i++) {
          let x = s * (8 + i * 13);
          g.box('steel', x, 11.29, 85.43, 11.789, 11.61, 3.9);
          g.box('shell', x, 12.3, 82.97, 9.35, 9.069, 2.78);
          g.face('vents', x, 12.25, 81.47, 5.138, 4.54, PI);
        }
      }
      g.block('carbon', 0, 3.07, 145.9, 65, 18.633, 13.86, 6.25);
      g.block('ivory', 0, 2.7, 148.37, 59.3, 13.38, 11.94, 4.266);
      g.face(j % 2 ? 'cw-dark' : 'u-dark', 0, 2.009, 154.44, 21, 10.602);
      g.box('steel', 0, -14.052, 126, 115, 8.2, 10);
      g.box('graphite', 0, -17.718, 126, 108, 2.921, 13.15);
      for (let j = 0; j < 14; j++) g.box('zinc', -51 + j * 7.82, -19.336, 123.93, 4.227, 2.626, 7.157);
    });
  }
  use(p, b);
  const t = new Forge('Service well');
  t.block('slate', 0, 7.51, 0, 166, 2.21, 166, 12);
  for (let i = 0; i < 7; i++) {
    for (let j = 0; j < 3; j++) {
      let x = (i - 3) * 21.96,
        z = 5.26 + j * 22.06;
      t.block((j + i) % 3 ? 'shell' : 'platinum', x, 8.92, z, 21.805, 0.719, 21.93, 1);
      for (let j of S) t.cylinder('mid', x + 9.34 * j, 9.349, z + 9.41, 0.477, 0.146, 6);
    }
  }
  t.block('iron', 0, 10.45, -36, 161, 5.37, 59, 3.18);
  t.block('shell', 0, 14.27, -36, 155, 4.21, 57, 3.87);
  for (let i = -1; i <= 1; i++) {
    let x = i * 49.61;
    t.block('graphite', x, 16.432, -36, 43.59, 2.39, 46.988, 8.67);
    t.cylinder('ivory', x, 15.377, -36, 15.82, 31.295, 36, 15.82, 'ceramic', PI / 2);
    t.cylinder('platinum', x, 15.31, -36, 16.053, 24.521, 36, 16.053, 'plate', PI / 2);
    for (let j of S) {
      t.cylinder('zinc', x, 15.304, -36 + j * 13.38, 15.955, 1.284, 36, 15.955, 'metal', PI / 2);
      t.cylinder('shell', x, 15.359, -36 + j * 16.8, 14.553, 4.158, 36, 14.553, 'ceramic', PI / 2);
      t.cylinder('pewter', x, 15.35, -36 + j * 18.88, 10.15, 0.561, 28, 10.15, 'metal', PI / 2);
      t.box('brass', x + j * 17.51, 18.33, -36, 1.05, 1.16, 29.854);
      t.box('ivory', x + j * 18.95, 17.385, -36, 1.71, 2.1, 37.988);
    }
    t.paint('stencil', x, 31.579, -29, 6.63, 2.77);
  }
  for (let s of S) {
    beamGrid(t, [s * 78, 16.24, -76], [s * 78, 16.24, 71], 6.81, 8.03, 15, 1.065, 'ivory');
    t.box('iron', s * 71.2, 12.31, -1, 3, 5.32, 149);
    t.box('brass', s * 71.2, 15.892, -1, 1.399, 2.32, 148.61);
    t.pipe('zinc', [s * 65.38, 11, -16], [s * 65.38, 11, 66], 1.634);
    for (let j = 0; j < 11; j++) {
      let z = j * 12.55 - 65;
      t.box('slate', s * 76, 13.74, z, 13.08, 5.718, 2.925);
      t.box('white', s * 74.45, 17.046, z, 3.12, 1.102, 2.04, 0, 0, 0, 'cold');
    }
    t.block('iron', s * 58.41, 10.435, 63.49, 13.6, 5.164, 28.23, 2);
    t.paint('vents', s * 58.41, 13.146, 63.49, 11, 24);
  }
  t.paint('cw-dark', 0, 9.389, 38.64, 41.88, 19.33);
  t.paint('stripes', 0, 9.467, 1.32, 63, 1.261);
  use(plant, t);
  for (let i = 0; i < 4; i++) {
    const a = (i * PI) / 2;
    const f = new Forge('Corner reflector ' + i);
    f.local(0, 0, 0, PI / 4, (g) => {
      g.block('iron', 0, 1.57, 202, 67, 22.21, 18, 6.47);
      for (let s of S) {
        g.panel('shell', s * 16.847, 3.706, 209.66, 30.14, 23.19, 4.398, s * 0.248);
        g.beam('mid', [s * 30, 3, 203], [s * 46, 3, 182], 5.42);
        g.beam('iron', [s * 19, -4, 202], [s * 14, -14, 174], 9.86);
        g.box('zinc', s * 28, 0, 210, 6.287, 23, 7.318);
      }
      for (let h = 0; h < 6; h++) {
        let y = -8 + h * 4.2;
        g.track(
          'shell',
          [
            [-37, y, 197],
            [-29, y, 208],
            [0, y, 216.6],
            [29, y, 208],
            [37, y, 197],
          ],
          0.83
        );
      }
      for (let j = -8; j <= 8; j++) g.box('slate', j * 3.747, 2, 216.73 - Math.abs(j), 0.8, 22.5, 1.713);
      g.cylinder('ivory', 0, 2.45, 210, 4.386, 35, 12);
      for (let s of S) {
        g.cylinder('slate', 0, 2 + s * 20, 210, 2.776, 12, 12);
        g.cylinder('shell', 0, 2 + s * 37, 210, s === 1 ? 2.2 : 0.51, 31, 12, s === 1 ? 0.51 : 2.2);
        g.ball('red', 0, 2 + s * 52.69, 210, 0.998, 'beacon');
      }
    });
    let e = use(border, f);
    e.rotation.y = a;
    e.userData.separation = xz(a + PI / 4, 55);
    const rail = new Forge('Panel hinges ' + i);
    for (let x of S) {
      rail.box('iron', x * 45, -4.5, 150, 8.621, 9.2, 34);
      rail.box('ivory', x * 45, -3.22, 162, 7, 6, 11);
      rail.cylinder('titanium', x * 45, -3.46, 164, 3.92, 14, 12, 3.92, 'metal', 0, PI / 2);
      rail.cylinder('brass', x * 45, -3.46, 164, 4.3, 5.45, 12, 4.3, 'metal', 0, PI / 2);
    }
    const rf = use(arrays, rail);
    rf.rotation.y = a;
  }
  const q = new Forge('Panel pair');
  for (let s of S) {
    q.box('slate', s * 49.6, 0, 21, 98, 1.44, 38);
    q.paint('solar', s * 49.6, 0.85, 21, 96.38, 36.5);
    q.face('solar', s * 49.6, -0.85, 21, 96.38, 36.5, 0, PI / 2);
    for (let j = 0; j < 3; j++)
      for (let y of S) q.box('zinc', s * (1.2 + j * 48.31), y * 1.041, 21, 1.12, 0.892, 39.93);
    for (let z of [2.39, 20.23, 39.67]) q.box('shell', s * 50, 1.18, z, 98, 0.63, 0.83);
  }
  q.pipe('titanium', [-101.84, 0, 0], [101.84, 0, 0], 1.49, 10);
  for (let j = -3; j <= 3; j++) q.box('steel', j * 32.55, 0, 19.83, 1.52, 1.594, 42.297);
  const tile = q.finish();
  repeat(4, (a, i) => {
    let g = orbit(arrays, tile, 'CW_Wing_' + i, a, 164, -3.46);
    g.rotation.order = 'YXZ';
    g.userData.separation = xz(a, 86);
    rig('wings', [g], (f) => (g.rotation.x = -smooth(f) * 38 * D));
  });
}
const profile = [
  [-382, 42],
  [-297, 49],
  [-110, 66],
  [-53, 87],
  [-22, 98],
];
function radius(y) {
  const i = profile.findIndex((k) => k[0] >= y);
  if (i <= 0) return i === 0 ? 42 : 98;
  const [a, u] = profile[i - 1],
    [b, v] = profile[i];
  return mix(u, v, (y - a) / (b - a));
}
function coreShape(h, add = 0) {
  const w = radius(h) + add;
  return oct(w * 2, w * 2, 0.369 * w);
}
function trunk(t, ropes, link) {
  const b = new Forge('Tapered core');
  b.loft(
    'shell',
    profile.map(([h]) => [h, coreShape(h)])
  );
  b.block('steel', 0, -22, 0, 207, 16, 207, 36);
  b.block('graphite', 0, -34, 0, 184, 17.02, 184, 34);
  b.block('iron', 0, -385, 0, 99, 13, 99, 16);
  b.block('shell', 0, -382, 0, 99.9, 4.076, 99.9, 16.55);
  b.loft('slate', [
    [-405, oct(71, 71, 12)],
    [-392, oct(96, 96, 15)],
  ]);
  for (let j = 0; j < 6; j++) {
    let y = -77 - j * 53;
    b.loft('mid', [
      [y, coreShape(y, 0.52)],
      [y + 1.187, coreShape(y + 1.187, 0.52)],
    ]);
  }
  repeat(4, (a, i) =>
    polar(b, a, (g) => {
      for (let j = 0; j < 9; j++) {
        const y = -356 + j * 32.73,
          R = radius(y),
          r2 = radius(y + 31.58);
        let points = (u) => [
          [-u * 0.61, u - 0.9],
          [u * 0.61, u - 0.9],
          [u * 0.61, u + 1.38],
          [-u * 0.61, u + 1.38],
        ];
        g.loft(j % 3 ? 'ivory' : 'shell', [
          [y, points(R)],
          [y + 31.58, points(r2)],
        ]);
        for (let s of S) {
          g.box('mid', s * R * 0.553, y + 3.18, R + 1.91, 1.111, 2.06, 0.978);
          g.box('slate', s * R * 0.471, y + 6.272, R + 2.08, 4.165, 1.06, 0.699);
        }
      }
      g.panel('mid', 0, -51, 90, 73, 29, 9);
      g.face('vents', 0, -49, 94.78, 54, 16.824);
      g.box('deep', 0, -177, 62.04, 22.1, 168, 2.332, 0, 0.087);
      for (let j = 0; j < 12; j++) {
        let y = -99 - j * 21.4,
          r = radius(y);
        for (let s of S) {
          g.box('iron', s * (r * 0.54), y, r + 2.34, 0.813, 21.536, 1.69, 0, 0.089);
          g.box('pewter', s * (r * 0.54), y, r + 2.31, 2.921, 1.96, 2.311);
          g.box(
            'ivory',
            s * (r * 0.54),
            y,
            r + 3.83,
            1.465,
            0.629,
            0.766,
            0,
            0,
            0,
            j % 4 === 0 ? 'glow' : 'metal'
          );
        }
      }
      for (let s of S) {
        g.beam('steel', [s * 18, -370, 43], [s * 26.73, -93, 75], 2.39);
        g.beam('slate', [s * 19.791, -377, 44], [s * 28.89, -89, 75], 1.152);
      }
    })
  );
  use(t, b);
  const f = new Forge('Tension bank');
  f.block('iron', 0, -25, 109, 47, 23, 21, 4);
  f.block('ivory', 0, -30, 117, 41, 14, 19, 2.5);
  f.box('steel', 0, -38, 120, 41, 4.711, 17);
  beamGrid(f, [0, -393, 46], [0, -41, 99], 9.11, 7.57, 26, 0.995);
  for (let j = 0; j < 8; j++) {
    let x = (j - 3.5) * 4.752;
    const A = [x, -42, 121],
      B = [x * 0.435, -392, 46.8];
    f.pipe('graphite', A, B, 0.677, 8);
    f.pipe('slate', A, [x, -47.1, 120], 1.619, 12);
    f.cylinder('silver' in shades ? 'silver' : 'platinum', x, -42.786, 121, 1.969, 3, 12);
    f.cylinder('iron', x, -44.775, 121, 1.841, 1.076, 12);
    rib(f, 'iron', A, B, 0.934, 1.026);
  }
  f.block('zinc', 0, -391, 46, 27, 12.5, 12, 2);
  f.box('black', 0, -396, 46, 23, 1.639, 13);
  for (let j = 0; j < 6; j++) {
    let y = -78 - j * 57.493;
    f.box('zinc', 0, y, 102 + (y + 41) * 0.15, 12, 2.7, 12);
  }
  const cords = f.finish();
  repeat(
    4,
    (a, i) => (orbit(ropes, cords, 'Splitter ' + serial(i + 1), a, 0).userData.separation = xz(a, 64))
  );
  const l = new Forge('Suspension shoulder');
  for (let s of S) {
    let x = s * 13;
    l.box('steel', x, -37, 131, 9, 51, 16);
    l.beam('shell', [x, -59, 131], [x, -113.1, 77], 10.244, 12.619);
    l.beam('mid', [x, -58, 124], [x, -110, 73], 4.182, 9.683);
    l.pipe('platinum', [x, -53, 99], [x, -113, 93], 2.46);
    l.pipe('zinc', [x, -53, 99], [x, -93, 95], 3.29);
    l.box('graphite', x, -57, 128, 14, 9, 14);
    for (let j = 0; j < 4; j++) l.box('steel', x, -72 - j * 9, 122 - j * 9, 7.82, 1.27, 6, 0.0, -0.759);
  }
  for (let y of [-26, -59, -111.7]) {
    let r = y < -90 ? 80 : 131;
    l.cylinder('iron', 0, y, r, 5.581, 36.1, 16, 5.581, 'metal', 0, PI / 2);
    for (let s of S) l.cylinder('brass', s * 18.31, y, r, 3.26, 2.17, 12, 3.26, 'metal', 0, PI / 2);
  }
  for (let z of [0, 1, 2, 3]) l.box('zinc', 0, -71 - 10 * z, 118 - z * 10, 24, 2.46, 4.21, 0, -0.772);
  const should = l.finish();
  repeat(4, (a, i) => orbit(link, should, 'Shoulder ' + i, a, 0, 0), PI / 4);
}

function balancePlate(layer) {
  const m = new Forge(layer ? 'Lower balance' : 'Upper balance');
  // Three 8 m thick plates with stepped side rails, hold-downs and a dark bearing face.
  const outline = (x, z, a) => [
    [-x + 8, -z],
    [x - 8, -z],
    [x, -z + 8],
    [x, -17],
    [x + a, -14],
    [x + a, 14],
    [x, 17],
    [x, z - 8],
    [x - 8, z],
    [-x + 8, z],
    [-x, z - 8],
    [-x, 17],
    [-x - a, 14],
    [-x - a, -14],
    [-x, -17],
    [-x, -z + 8],
  ];
  for (let j = 0; j < 3; j++) {
    let y = (j - 1) * 8.431;
    m.loft(j === 1 ? 'shell' : 'ivory', [
      [y - 3.963, outline(27.1, 43.8, 2.32)],
      [y - 3.31, outline(27.958, 44.7, 2.59)],
      [y + 3.31, outline(27.958, 44.7, 2.59)],
      [y + 3.961, outline(27.1, 43.8, 2.32)],
    ]);
    if (j < 2) m.block('iron', 0, y + 4.27, 0, 54.418, 1.29, 85.154, 6.9, 'metal');
  }
  m.block('steel', 0, -12.71, 0, 53.72, 2.16, 85.49, 6.8);
  m.block('mid', 0, -14.19, 0, 47.871, 1.826, 78.527, 6.1);
  m.block('graphite', 0, -15.421, 0, 27, 1.21, 14, 2);
  m.face('vents', 0, -16.16, 0, 22, 9, 0, PI / 2);
  for (let x of S) {
    m.box('slate', x * 22.18, -14.812, 0, 3.26, 2.586, 73.784);
    m.block('iron', x * 23, 13.6, 0, 5.29, 2.678, 78.6, 2.465);
    m.box('titanium', x * 23, 15.196, 0, 2.58, 1.369, 75.829);
    m.panel('steel', x * 15.027, 13.775, 0, 3.217, 5.014, 71.288);
    for (let z of S) {
      m.box('slate', x * 27.811, 0, z * 26.815, 2.53, 25.821, 4.256);
      for (let j = 0; j < 3; j++)
        m.cylinder(
          'iron',
          x * 29.222,
          (j - 1) * 8.41,
          z * 26.784,
          1.378,
          1.087,
          8,
          1.378,
          'metal',
          0,
          PI / 2
        );
      m.box('brass', x * 27.822, 0, z * 18.73, 1.085, 23.26, 1.392);
      m.block('graphite', x * 17, 13.411, z * 29, 8.11, 4.3, 8.32, 1.674, 'metal');
      m.cylinder('zinc', x * 17, 16.238, z * 29, 2.219, 1.944, 10);
      m.block('zinc', 0, -15.93, z * 22.319, 33.418, 1.888, 26.655, 9.82);
      m.beam('iron', [x * 24.7, -15.513, z * 34], [x * 16.18, -15.53, z * 24], 1.27);
      m.box('shell', x * 17, -12.381, z * 40.17, 12, 1.82, 3.7);
      m.box('mid', x * 14.836, -3.551, z * 44.62, 6.04, 2.38, 0.472);
    }
  }
  for (let i = 0; i < 3; i++) m.face('stencil', 0, (i - 1) * 8.43, 44.852, 9.46, 3.58);
  m.paint('cw-dark', 0, 12.465, -23, 20.182, 9.31);
  return m.finish();
}
function pendulums(p, layer) {
  const plat = balancePlate(layer),
    code = layer ? 'lower' : 'upper',
    tag = layer ? 'B' : 'A';
  const R = layer ? 66 : 80,
    H = layer ? -229 : -114,
    L = layer ? 63 : 68,
    dist = 25.833;
  const fixed = new Forge('Bearing ' + tag);
  fixed.block('graphite', 0, -11, -6, 48, 57, 23, 6.79);
  fixed.block('slate', 0, -21, 0, 43.3, 51.9, 17.36, 4.759);
  for (let h of [0, -dist, -43]) {
    fixed.cylinder('iron', 0, h, 5.1, 4.27, 49.3, 18, 4.27, 'metal', 0, PI / 2);
    for (let s of S) {
      fixed.cylinder('ivory', s * 24.583, h, 5.1, 3.614, 2.786, 16, 3.614, 'metal', 0, PI / 2);
      fixed.cylinder('iron', s * 26.06, h, 5.1, 2.32, 1.33, 12, 2.32, 'metal', 0, PI / 2);
    }
  }
  for (let s of S) {
    fixed.panel('zinc', s * 18.5, -22, 4, 5.5, 46, 12);
    fixed.box('orange', s * 18.51, -13, 10.121, 3.73, 1.34, 0.721);
  }
  const rootBase = fixed.finish();
  const arms = [];
  for (let j = 0; j < 2; j++) {
    const b = new Forge('Radius rod ' + j + tag);
    for (let sign of S) {
      let x = sign * 17;
      b.block('mid', x, 0, L / 2, 4.351, 4.45, L, 2.145);
      b.pipe('platinum', [x, 0, 3], [x, 0, L - 4], 2.576, 12);
      b.pipe(j === 0 ? 'ivory' : 'zinc', [x, 0, L * 0.165], [x, 0, L * 0.701], 3.182, 12);
      for (let r of [0.11, 0.16, 0.65, 0.693, 0.88])
        b.pipe(r === 0.65 ? 'brass' : 'iron', [x, 0, L * r], [x, 0, L * r + 1.69], 3.364, 12);
      for (let z of [0, L]) {
        b.cylinder('steel', x, 0, z, 4.19, 7.961, 12, 4.19, 'metal', 0, PI / 2);
        b.cylinder('zinc', x * 1.25, 0, z, 2.738, 1.364, 8, 2.738, 'metal', 0, PI / 2);
        b.cylinder('iron', x * 1.303, 0, z, 1.182, 0.783, 8, 1.182, 'metal', 0, PI / 2);
      }
    }
    for (let z of [L, L * 0.687]) {
      b.cylinder('iron', 0, 0, z, 2.318, 38, 14, 2.318, 'metal', 0, PI / 2);
      b.cylinder('platinum', 0, 0, z, 2.723, 24, 12, 2.723, 'metal', 0, PI / 2);
    }
    arms.push(b.finish());
  }
  const socket = new Forge('Articulated saddle ' + tag);
  socket.block('iron', 0, -12.964, 0, 26, 30.488, 8.33, 3.393);
  socket.box('mid', 0, -19.103, -2.563, 27.7, 28.314, 8.671);
  for (let s of S) {
    socket.beam('titanium', [s * 14, 0, 0], [s * 14, -20, 30], 3.681);
    socket.beam('slate', [s * 14, -dist, 0], [s * 14, -43, -23.37], 3.842);
    socket.beam('ivory', [s * 14, -dist, 0], [s * 14, -21, 29.77], 3.171);
    socket.beam('steel', [s * 14, -dist, 0], [s * 14, -28, 0], 4.164);
    socket.box('shell', s * 13.389, -12.51, 1.455, 3.864, 31.591, 4.12);
  }
  const link = socket.finish();
  repeat(
    4,
    (a, i) => {
      const root = group(p, 'Pivot_' + tag + i, ...xz(a, R, H), a);
      root.userData.separation = xz(a, layer ? 88 : 105);
      const bracket = place(root, rootBase, 'Bearing_' + tag + i);
      bracket.position.z = -5.1;
      const upper = place(root, arms[0], 'Link_' + tag + i + '_Top');
      const lower = place(root, arms[1], 'Link_' + tag + i + '_Bottom', 0, -dist, 0);
      const mount = place(root, link, 'Yoke_' + tag + i);
      const block = place(mount, plat, 'Mass_' + tag + i, 0, -43, 6);
      block.rotation.x = -28 * D;
      rig(code, [upper, lower, mount], (q) => {
        const theta = (24 + 16 * smooth(q)) * D;
        upper.rotation.x = theta;
        lower.rotation.x = theta;
        mount.position.set(0, -L * Math.sin(theta), L * Math.cos(theta));
      });
      slideJoint(root, code, 'Jack_' + tag + i, [0, -43, 0], upper, [0, 0, L * 0.687], 2.26, 26.55, 26.55);
    },
    PI / 4
  );
}
function lower(p, mass, dock) {
  const b = new Forge('Keel and main tracks');
  for (let s of S) {
    b.block('steel', 23.41, -595, s * 17, 11.38, 393.1, 12, 3.114);
    b.panel('shell', 27.8, -594, s * 16.98, 4.46, 381.34, 11);
    b.pipe('zinc', [-17.74, -406, 16 * s], [-17.74, -783, 16 * s], 2.412);
    b.pipe('titanium', [24, -400, 23 * s], [24, -797, 23 * s], 1.366);
    b.box('brass', 15.1, -596, s * 20, 1.728, 370, 2.18);
    beamGrid(
      b,
      [-10, -414, s * 15],
      [-10, -786, s * 15],
      11,
      8,
      19,
      1.28,
      'silver' in shades ? 'silver' : 'slate'
    );
    for (let j = 0; j < 18; j++) {
      const y = -434.5 - j * 18.447;
      b.box('steel', 2, y, s * 15.9, 49.46, 1.646, 4.15);
      b.beam('slate', [-20, y, s * 16], [16, y - 18, s * 16], 1.246);
      b.box('ivory', 18.42, y, s * 17.011, 10.23, 3, 10.71);
      b.box('iron', 19.43, y, s * 22.91, 8.12, 2.09, 1.16);
      b.box('mid', -16, y, s * 15.5, 5.73, 4, 7.88);
      for (let z of [-6.17, 6.17]) b.box('iron', 28.14, y, z, 3.213, 2.43, 8.167);
      if (j % 4 === 0) b.box('white', 19.446, y, s * 23.69, 4.812, 1.107, 0.812, 0, 0, 0, 'glow');
    }
    b.track(
      'iron',
      [
        [7, -412, s * 9],
        [7, -473, s * 9],
        [11, -488, s * 9],
        [11, -706, s * 9],
        [7, -724, s * 9],
        [7, -780, s * 9],
      ],
      1.723
    );
    for (let j = 0; j < 7; j++) {
      let h = -456 - j * 45.16;
      b.panel('ivory', 23.21, h, s * 22.417, 11.967, 43.521, 3.22);
      b.box('carbon', 23.287, h, s * 24.233, 5.48, 15, 1.16);
    }
  }
  b.panel('ivory', 28, -596, 0, 5.23, 387, 26.46);
  b.box('carbon', 30.62, -596, 0, 1.46, 383.78, 8.01);
  b.box('graphite', -22, -597, 0, 8.11, 273, 38);
  b.block('mid', -20.71, -599, 0, 7.221, 262.96, 29, 2);
  for (let z of [-4.1, 0, 4.1]) b.pipe(z === 0 ? 'brass' : 'mid', [0, -394, z], [0, -789, z], 1.127);
  for (let y of [-422, -766]) {
    b.block('iron', -2, y, 0, 62.414, 35.86, 56.489, 8.3);
    for (let j = -2; j <= 2; j++) {
      b.block(j % 2 === 0 ? 'ivory' : 'slate', -3.751, y + j * 7.134, 0, 59.09, 6.133, 57.218, 8.149);
      for (let z of S) {
        b.box('graphite', -3.6, y + j * 7.134, z * 28.72, 49.816, 1.362, 1.133);
        b.box('steel', -14.151, y + j * 7.134, z * 28.52, 1.788, 6.49, 1.37);
      }
    }
    for (let s of S) {
      b.cylinder('iron', -26, y + 14, s * 22, 5.231, 6.735, 16, 5.231, 'metal', PI / 2);
      b.cylinder('brass', -26, y + 14, s * 26.519, 3.361, 2.546, 12, 3.361, 'metal', PI / 2);
      b.box('iron', 19.288, y, s * 26.439, 3.845, 40, 6.18);
    }
    b.beam('shell', [-26, y - 13, 0], [-54, y - 18, 0], 1.886, 3.462);
    b.pipe('mid', [-56, y - 18, 0], [-42, y - 9, 0], 0.563);
    b.ball('red', -55.691, y - 18, 0, 1.138, 'beacon');
  }
  for (let y of [-391, -450, -737, -786]) b.block('zinc', 0, y, 0, 67, 6.375, 54.8, 6.1);
  use(p, b);
  const f = new Forge('Slab 12');
  f.block('iron', 0, 0, 0, 33.25, 19.933, 37.02, 3.35);
  f.block('slate', -3.638, 0, 0, 26.5, 18.019, 37.954, 2.836);
  f.panel('mid', -16.886, 0, 0, 1.941, 15, 29);
  for (let s of S) {
    f.box('graphite', -5, 0.027, 18.926 * s, 16.99, 5, 1.164);
    f.box('brass', -12.093, 0, 19.761 * s, 2.816, 4.921, 0.886);
    f.box('steel', 16, 0, s * 12, 4.567, 14.33, 4.61);
    f.cylinder('zinc', 17, 0, s * 11, 4.34, 6.02, 14, 4.34, 'metal', PI / 2);
    for (let i of [-1, 1])
      f.cylinder('iron', -17.914, 5 * i, 10 * s, 0.981, 0.521, 8, 0.981, 'metal', 0, PI / 2);
  }
  f.face('stencil', -17.98, 0, 0, 11.524, 4.221, -PI / 2);
  const proto = f.finish();
  for (let j = 0; j < 12; j++) place(mass, proto, 'Slab_' + serial(j + 1), -40.62, -476 - j * 21.53, 0);
  const q = new Forge('Tether socket');
  q.block('iron', 0, -790, 0, 69, 9.56, 55, 8.83);
  q.block('ivory', 0, -798, 0, 62, 8, 50, 8);
  q.cylinder('steel', 0, -804, 0, 24.817, 6.671, 12, 22.328);
  q.ring('shell', 0, -811, 0, 15.71, 23.56, 8, 36);
  q.ring('iron', 0, -816, 0, 14.329, 24.7, 3.3, 36);
  q.ring('titanium', 0, -818.25, 0, 14.671, 22.37, 1.9, 36);
  boltRing(q, 19.76, -819.45, 20, 0.773, 'brass', 0.98);
  for (let i = 0; i < 3; i++) {
    let x = (i - 1) * 7.083;
    q.cylinder('carbon', x, -808, 0, 3.431, 3.87, 12);
    q.cylinder('zinc', x, -810, 0, 2.463, 1.13, 12);
  }
  for (let s of S) {
    q.block('iron', s * 28, -814, 0, 8.17, 46.92, 20.4, 1.911);
    q.box('slate', s * 30.07, -820, 0, 4.923, 32.984, 19.11);
    for (let z of S) {
      q.cylinder('mid', s * 24.87, -821, z * 5, 5.937, 6.29, 16, 5.937, 'metal', PI / 2);
      q.cylinder('brass', s * 24.87, -821, z * 8.311, 3.28, 1.477, 12, 3.28, 'metal', PI / 2);
      q.box('paint', s * 27, -836, z * 8.16, 4.129, 0.55, 3.23, 0, 0, 0, 'glow');
    }
  }
  use(dock, q);
  const hard = group(dock, 'CW_TETHER_INTERFACE', 0, -819.2, 0);
  hard.userData.purpose = 'Centre of lower flange, outward normal (0,-1,0). No elevator attached.';
}
