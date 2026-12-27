import {
  T,
  PI,
  D,
  TAU,
  S,
  xz,
  choose,
  group,
  orbit,
  Forge,
  truss,
  steps,
  serial,
  unit,
  use,
  polar,
  repeat,
  hoop,
  arc,
  boltRing,
  along,
  vessel,
  beamGrid,
  ark,
  sectorPlate,
} from './core.js';
import { buildYard } from './yard.js';
import { buildBays } from './capture.js';
export function build() {
  const hub = unit(ark, 'A01', '中轴与轮毂', '层叠的承力环和中空轮毂通过四根主辐梁连接外环。');
  const rays = unit(
    ark,
    'A02',
    '主辐梁与腹桁架',
    '四根宽辐梁沿互相垂直的方向布置，轮盘背面由锥形桁架承托。',
    [0, -122, 0]
  );
  const petals = unit(
    ark,
    'A03',
    '铜色分瓣阵列',
    '参考轨道俯视画面及视效拆层图。阵列分段之间保留可见的径向筋和环向检修槽。',
    [0, 178, 0]
  );
  const belt = unit(
    ark,
    'A04',
    '环形压力舱',
    '圆周上交替布置压力舱、窗带、气闸、白色隔热壳和外露机柜。',
    [0, 322, 0]
  );
  const lattice = unit(
    ark,
    'A05',
    '外环承力桁架',
    '在建状态的双弦环梁，实心壳板与开放式交叉腹杆分段布置。',
    [0, 475, 0]
  );
  const sp = unit(ark, 'A06', '轴向舱列', '纵向脊柱、分节过渡法兰、环状作业层和设备桁架。', [0, -259, 0]);
  const rack = unit(
    ark,
    'A07',
    '下部罐组',
    '桁架内分三层布置圆柱设备组，留出中央输送通道。用途据外形推定。',
    [0, -495, 0]
  );
  const aft = unit(
    ark,
    'A08',
    '地球侧尾段',
    '锥形过渡段、三向带肋支臂与末端喷管组。细部参考船坞侧视图。',
    [0, -770, 0]
  );
  hubSystem(hub);
  spokeTruss(rays);
  arraySystem(petals);
  pressureBelt(belt);
  rim(lattice);
  spine(sp);
  cylinders(rack);
  aftSection(aft);
  buildYard();
  buildBays();
  steps.push(
    ['capture', '电磁吸盘下放', '%', 100, 4],
    ['locks', '四角卡扣合拢', '%', 100, 4],
    ['bridge', '接驳廊桥伸出', '%', 100, 5],
    ['transit', '环轨作业车', '°', 62, 8]
  );
  group(ark, 'ARK_AXIAL_DATUM').userData = { purpose: 'Main wheel centre. Earth lies along -Y.' };
}
function hubSystem(p) {
  const b = new Forge('Concentric bearing frames');
  for (let [R, Y, W, H, k] of [
    [77, 0, 24, 142, 'iron'],
    [113, -12, 39, 84, 'steel'],
    [135, 8, 19, 62, 'ivory'],
    [148, 2, 6, 74, 'mid'],
    [156, 17, 7, 52, 'slate'],
    [248, 0, 11, 19, 'zinc'],
    [271, 0, 21, 44, 'carbon'],
    [300, 0, 35, 56, 'slate'],
    [328, -6, 21, 46, 'iron'],
    [348, -8, 11, 39, 'pewter'],
    [360, -9, 8, 29, 'carbon'],
  ]) {
    hoop(b, k, R, Y, W, H, 128, 'plate');
  }
  for (let s of S) {
    for (let r of [82, 96, 132, 144, 276, 287, 305, 321, 338, 346]) {
      hoop(b, r === 287 || r === 144 ? 'brass' : 'titanium', r, (r < 180 ? 45 : 23) * s, 4.57, 5.63, 144);
    }
    for (let r of [82, 126, 296])
      boltRing(b, r, (r < 180 ? 51 : 29) * s, 48, r < 190 ? 1.91 : 2.18, 'iron', 5.356);
  }
  repeat(
    16,
    (a, j) =>
      polar(b, a, (g) => {
        g.block(j % 4 ? 'steel' : 'shell', 0, 43, 113, 35, 17.3, 31, 3.6);
        g.box('carbon', 0, 51.78, 114, 27.18, 1.74, 18.5);
        g.paint('vents', 0, 52.86, 114, 22, 12.68);
        g.pipe('zinc', [0, -81, 89], [0, 71, 89], 4.3);
        g.box('mid', 0, -14, 151, 11, 64, 19);
        if (j % 4) {
          g.beam('slate', [0, -38, 149], [0, -19, 280], 4.11);
          g.beam('mid', [0, 16, 155], [0, -19, 272], 3.746);
          g.pipe('zinc', [0, 30, 153], [0, 19, 283], 1.83);
        }
        g.box('graphite', 0, -1, 264, 18, 43, 27);
        g.block('shell', 0, -2, 326, 52, 51, 26, 4);
        for (let s of S) g.box('iron', s * 19, 0, 333, 2.46, 61.86, 19);
        g.box('white', 0, 23, 332, 14, 1.07, 2.603, 0, 0, 0, 'cold');
      }),
    PI / 16
  );
  repeat(32, (a, j) => {
    arc(b, j % 4 === 1 ? 'pewter' : 'shell', 296, 24.7, 44.6, 15.6, a, TAU / 32 - 0.011, 4, 'plate');
    polar(b, a, (g) => {
      g.box('mid', 0, 33.7, 294, 38, 2.4, 15.884);
      g.box('carbon', -3.68, 35.1, 294, 23.765, 1.21, 6.177);
      g.box('al', -0.6, 36, 294, 7.354, 1.127, 4.93);
      g.box('iron', 0, 2, 353, 12, 44.34, 9);
      for (let s of S) g.box('brass', s * 17, 33.283, 311, 5.8, 3.8, 6.84);
    });
  });
  use(p, b);
}
function spokeTruss(p) {
  const a = new Forge('Pressure corridor');
  beamGrid(a, [0, 7, 142], [0, 7, 570], 26.66, 31, 24, 2.667, 'titanium');
  a.block('iron', 0, 7, 358, 22.581, 24, 426, 5);
  a.panel('shell', 0, 19.7, 356, 17.921, 6.497, 413);
  for (let s of S) {
    a.pipe('mid', [s * 14, 22, 122], [s * 14, 22, 561], 2.42);
    a.pipe('copper', [s * 14, 24.43, 128], [s * 14, 24.43, 579], 0.721);
    for (let k = 0; k < 20; k++) a.box('zinc', s * 15.287, 13.21, 153 + k * 20, 3.725, 26.754, 3.998);
  }
  for (let r of [162, 273, 344, 437, 514]) {
    a.block('mid', 0, 7, r, 39, 41.3, 21.743, 4);
    a.panel('ivory', 0, 28.85, r, 34, 3.2, 18);
    a.box('iron', 0, 30.781, r, 24.6, 1.78, 9);
    a.box('white', 0, 31.834, r, 17.66, 1.316, 2.334, 0, 0, 0, 'glow');
  }
  a.block('slate', 0, 16, 209, 36.79, 29.023, 59, 7);
  a.paint('u-dark', 0, 30.63, 208, 28.296, 17.524);
  const br = a.finish();
  repeat(4, (a, j) => orbit(p, br, 'Radial passage ' + serial(j), a, 0), PI / 4);
  const b = new Forge('Keel bracing');
  for (let [r, y] of [
    [719, -29],
    [659, -48],
    [605, -74],
    [530, -91],
    [390, -113],
    [282, -137],
    [168, -168],
    [86, -254],
  ])
    hoop(b, 'iron', r, y, 7.55, 8.71, 144);
  repeat(32, (a, j) => {
    let A = xz(a, 128, -184),
      B = xz(a, 726, -21);
    if (j % 4 === 0) {
      beamGrid(b, xz(a, 97, -260), xz(a, 629, -35), 23, 22, 21, 2.94, 'slate');
      b.beam('steel', xz(a, 96, -264), xz(a, 629, -39), 12.18, 10.72);
    } else {
      b.beam('mid', A, B, 5.45, 6.52);
      b.pipe('slate', xz(a, 128, -195), xz(a, 679, -39), 2.84);
    }
    for (let s of S) {
      b.pipe('anodized', xz(a, 291, -137), xz(a + s * 0.162, 633, -61), 1.469, 6);
      b.pipe('zinc', xz(a, 531, -92), xz(a + s * 0.098, 735, -23), 1.65, 6);
    }
    polar(b, a, (g) => {
      g.block('iron', 0, -54, 623, 19, 30, 35, 4);
      g.box('slate', 0, -71, 623, 16, 6, 26);
      g.beam('mid', [0, -134, 286], [0, -23, 305], 5);
      g.beam('slate', [0, -85, 539], [0, -35, 582], 3.768);
    });
  });
  use(p, b);
}
function arraySystem(p) {
  const b = new Forge('Segmented copper mantle');
  const n = 24,
    span = TAU / n;
  for (let [r, y, w] of [
    [361, -22, 7],
    [387, -14, 2.87],
    [437, -4, 6],
    [446, -4, 3],
    [496, 5, 3],
    [518, 9, 6.26],
    [525, 9, 4.09],
  ]) {
    hoop(b, 'steel', r, y, w, 7.61, 192);
    hoop(b, 'pewter', r, y + 4.1, w * 0.512, 1.514, 192);
  }
  repeat(n, (a, i) => {
    let div = span / 8;
    for (let j = 0; j < 8; j++) {
      let ang = a + (j - 3.5) * div;
      if (i % 6 === 3 && Math.abs(j - 3.5) < 1.1) continue;
      for (let [r, R, y, t] of [
        [364, 385, -21, -16],
        [389, 434, -15, -6],
        [440.1, 493, -4, 6],
        [498, 517, 7, 10],
      ]) {
        let c = i % 6 === 5 && j === 6 ? 'tan' : j % 2 ? 'shell' : 'white';
        sectorPlate(b, c, ang, div * 0.967, r, R, y, t, 'radiator', 2);
      }
    }
    polar(b, a, (g) => {
      g.beam('steel', [0, -21, 355], [0, 11, 527], 5.5);
      g.beam('zinc', [0, -17, 356], [0, 14, 528], 2.35);
      g.beam('iron', [0, -24, 352], [0, -118, 362], 3.24);
      g.beam('iron', [0, 7, 525], [0, -88, 530], 3.67);
      g.block('lead', 0, 0, 436, 7.5, 10.152, 27.263, 1.34);
      g.box('shell', 0, 4.71, 436, 6.6, 2, 17.003);
      if (i % 2 === 0) g.box('cream', 0, 7.03, 436, 3.626, 2.1, 5.743, 0, 0, 0, 'glow');
    });
    // The underside is partitioned radially. Unlike a disc, the rear truss remains visible.
    for (let k = 0; k < 3; k++) {
      let ang = a + ((k - 1) * span) / 3;
      sectorPlate(b, k === 0 ? 'titanium' : 'zinc', ang, span * 0.32, 236, 381, -141, -113, 'solar', 4);
      sectorPlate(b, k === 0 ? 'pewter' : 'shell', ang, span * 0.32, 387, 563, -112.7, -79.82, 'solar', 4);
    }
    b.beam('slate', xz(a, 236, -145), xz(a, 560, -81), 2.94);
  });
  use(p, b);
}
function pressureBelt(p) {
  const b = new Forge('Stepped pressure rings');
  for (let [r, y, w, h, k] of [
    [539, -7, 20, 32, 'iron'],
    [556, -6, 24, 48, 'shell'],
    [585, -5, 43, 46, 'iron'],
    [606, -3, 16, 54, 'ivory'],
    [620, 0, 18, 58, 'carbon'],
    [646, -2, 28, 39, 'steel'],
    [673, -6, 25, 26, 'iron'],
    [690, 1, 11, 21, 'zinc'],
    [715, -1, 35, 16, 'graphite'],
  ])
    hoop(b, k, r, y, w, h, 240, 'plate');
  for (let s of S) {
    for (let r of [534, 546, 566, 573, 610, 629, 653, 659, 684, 715, 729]) {
      const h = r < 633 ? 24 : r < 662 ? 19 : 10.37;
      hoop(b, r === 573 || r === 659 ? 'brass' : 'zinc', r, s * h, 2.52, 4.245, 192);
    }
  }
  const da = TAU / 48;
  repeat(48, (a, i) => {
    let V = i % 6 === 0 ? 'pewter' : i % 3 ? 'white' : 'silica';
    arc(b, V, 581, 18.48, 43.7, 15.5, a, da * 0.966, 5, 'plate');
    arc(b, i % 3 === 0 ? 'shell' : 'al', 601, -26.11, 23.9, 8.751, a, da * 0.97, 4, 'metal');
    if (i % 6 !== 0) sectorPlate(b, 'pale', a, da * 0.957, 681.5, 726.22, 13.1, 13.366, 'thermal', 5);
  });
  use(p, b);
  const t = new Forge('Ring module');
  t.panel('zinc', 0, 26.828, 579.26, 63, 2.575, 27.61);
  t.block('shell', 0, 28.3, 579, 59.78, 3.464, 23.765, 2.6);
  t.box('iron', 0, 30.165, 578, 43.416, 1.061, 16.03);
  for (let s of S) {
    t.block('ivory', s * 12.77, 31, 578, 19.01, 2.67, 13.24, 1.47);
    t.box('graphite', s * 32.1, 15, 537, 7.3, 22.8, 16.75);
    t.panel('slate', s * 31, 25.15, 550, 8.649, 9.78, 46.05);
    t.box('titanium', s * 30.237, 30.74, 552, 2.778, 1.493, 34.821);
    t.box('iron', s * 32.39, 24.57, 598, 3.494, 11.56, 26.9);
    t.box('copper', s * 31.29, 30.48, 603, 1.233, 1.656, 7.791);
    t.box('zinc', s * 34.56, 3.26, 617, 6.344, 42.94, 45.66);
    t.box('iron', s * 34.761, 25.735, 631, 5.766, 4.671, 18.294);
    t.block('mid', s * 31.11, -30.662, 582.698, 8.685, 14.981, 47.865, 3.65);
    t.box('slate', s * 23.43, -6.6, 668.23, 16.39, 30, 22);
    t.box('steel', s * 21.82, 12.885, 664.31, 20.24, 13, 27.676);
    t.box('shell', s * 21.602, 19.918, 665.33, 17.756, 2.537, 21.95);
    t.paint('vents', s * 21.67, 21.318, 665.512, 13.81, 14.83);
    t.block('shell', s * 19.206, -24.781, 637.71, 22.866, 11.422, 27.621, 3.21);
    t.box('iron', s * 19.426, -30.812, 638, 18, 2.73, 9.283);
    t.pipe('brass', [s * 4.703, 18.02, 666], [s * 9.839, 17.633, 691], 0.969, 7);
  }
  t.block('carbon', 0, 12.896, 546, 52.891, 22.6, 10.77, 3.535);
  t.box('coal', 0, 11.296, 540.25, 47.184, 8.728, 1.28);
  t.paint('vents', 0, 29.821, 559, 21.71, 3.872);
  t.panel('mid', 0, 22.153, 618, 62.146, 10.484, 13.726);
  t.box('deep', 0, 28.134, 618.755, 56.424, 2.825, 10.544);
  for (let j = 0; j < 10; j++) {
    let x = (j - 4.5) * 5.255;
    t.box('ivory', x, 11.9, 539.098, 3.031, 3.26, 1.332, 0, 0, 0, 'porthole');
    t.box(
      j % 4 ? 'titanium' : 'pale',
      x,
      29.735,
      618,
      3.404,
      1.571,
      4.937,
      0,
      0,
      0,
      j % 3 ? 'glass' : 'cold'
    );
  }
  t.pipe('zinc', [-38, 19, 640.66], [38, 19, 640.66], 2.617, 12);
  t.pipe('iron', [-38, 18, 647.437], [38, 18, 647.437], 2.699, 12);
  t.box('pewter', 0, 12, 706, 3.92, 8.279, 60);
  t.box('iron', 0, 15, 723, 7.2, 7.914, 10);
  const mod = t.finish();
  // Repeated sections share mesh buffers. The asymmetric plant below breaks the repetition.
  repeat(48, (a, i) => orbit(p, mod, 'Habitat ' + serial(i + 1), a, 0));
  const f = new Forge('Aft access cassettes');
  repeat(
    24,
    (a, i) =>
      polar(f, a, (g) => {
        let d = choose(['shell', 'slate', 'ivory']);
        g.block('iron', 0, -22.683, 626.5, 24, 41, 102, 3.12);
        g.panel('shell', 0, -43, 625.9, 19.169, 4.71, 74.822);
        g.block('steel', 0, 20, 665, 14, 10, 27, 1.89);
        g.box('mark', 0, 25.231, 670, 11.186, 1.471, 2.93, 0, 0, 0, i % 3 === 0 ? 'glow' : 'metal');
        if (i % 2 === 0) {
          g.block('ivory', 0, 22, 644, 24.7, 20.4, 39.75, 6);
          g.block('graphite', 0, 33.54, 644, 22.29, 4.39, 33.77, 3);
          g.paint('u-dark', 0, 36.223, 644, 18.66, 11.62);
        } else {
          for (let j = 0; j < 3; j++) g.block(d, -14 + j * 14, 22.674, 640, 10.83, 8.53, 13.86, 1.73);
        }
      }),
    D * 3.75
  );
  use(p, f);
}
function rim(p) {
  const b = new Forge('Construction drum');
  for (let h of [-21.1, 20.2]) {
    for (let r of [737, 765, 817.4]) hoop(b, r === 765 ? 'iron' : 'titanium', r, h, 4.9, 4.846, 240);
    hoop(b, 'zinc', 753.58, h * 0.693, 4.413, 4.17, 216);
  }
  hoop(b, 'steel', 738, 0, 9, 22, 196);
  hoop(b, 'carbon', 817, 0, 2.13, 2.19, 216);
  const step = TAU / 48;
  repeat(48, (a, i) => {
    if (i % 12 === 0 || i % 12 === 1 || i % 12 === 7 || i % 12 === 8) {
      arc(b, 'shell', 796, 22.41, 36.015, 3.3, a + step * 0.5, step * 0.963, 5, 'plate');
      arc(b, 'mid', 796, -21.411, 42, 2.7, a + step * 0.5, step * 0.971, 5, 'plate');
    }
  });
  use(p, b);
  const f = new Forge('Outer truss');
  for (let s of S) {
    let A = xz(0, 817, 20.17 * s),
      B = xz(step, 817, 20.17 * s),
      C = xz(0, 739, 20.18 * s),
      J = xz(step, 739, 20.18 * s);
    f.beam('slate', A, J, 2.4);
    f.beam('titanium', B, C, 2.412);
    f.beam('mid', A, C, 3.127);
    f.beam('iron', A, xz(step, 817, -21 * s), 2.074);
    f.beam('pewter', xz(0, 816, 20 * s), xz(0, 743, -20 * s), 2.16);
    f.box('shell', 0, 20.32 * s, 817.52, 4.61, 6.971, 4.829);
    f.box('graphite', 0, 16.5 * s, 742, 14, 11, 19.187);
    f.box('zinc', 0, 22.74 * s, 742, 7.863, 2.537, 16.27);
    f.box('iron', 0, 13.413 * s, 792, 4.71, 6.1, 27.991);
  }
  f.box('pewter', 0, 0.1, 817.1, 3.6, 45, 3.87);
  f.box('slate', 0, 0.3, 739.5, 8.77, 42.49, 10);
  f.pipe('steel', [0, 2.2, 762], [0, 2.2, 816], 3.14);
  f.box('brass', 0, 0.79, 787, 9, 8.152, 7.48);
  const tr = f.finish();
  repeat(48, (a, i) => orbit(p, tr, 'Cell ' + serial(i + 1), a, 0));
  const l = new Forge('Rim service housings');
  repeat(
    12,
    (a, i) =>
      polar(l, a, (g) => {
        g.block('carbon', 0, -1.1, 756, 44.73, 42.887, 39.1, 4.7);
        for (let j of S) {
          g.panel('ivory', j * 13.31, 4, 744.12, 16.932, 47.411, 38.41);
          g.box('zinc', j * 13.638, 28.211, 743, 16.52, 3.94, 31.28);
          g.box('deep', j * 14, 30.41, 742.658, 12.6, 1.882, 11.736);
          g.box('white', j * 13.77, 31.797, 742.94, 10.151, 1.095, 3.44, 0, 0, 0, 'cold');
        }
        g.box('red', 0, 27.43, 817, 3.114, 5.6, 3, 0, 0, 0, 'beacon');
        if (i % 3 === 2) {
          arc(g, 'shell', 808, 0, 14, 37, 0, D * 13, 10, 'plate');
          g.face('arkLong', 0, 1.354, 815.374, 120.74, 8.18);
        }
      }),
    D * 7.5
  );
  use(p, l);
}

function spine(p) {
  const b = new Forge('Axial pressurised spine');
  b.cylinder('graphite', 0, -103, 0, 49, 556, 30, 36, 'plate');
  b.cylinder('mid', 0, 216, 0, 43.3, 73.1, 24, 14, 'plate');
  b.cylinder('carbon', 0, 453, 0, 9.86, 419, 24, 8.15);
  for (let h of [266, 354, 479, 582, 641]) b.cylinder('slate', 0, h, 0, 14.92, 5.23, 18);
  repeat(4, (a) =>
    polar(b, a, (g) => {
      g.pipe('titanium', [0, 247, 11], [0, 642, 10], 1.75);
      g.pipe('steel', [0, 189, 43], [0, 297, 13], 1.736);
      g.box('pewter', 0, 623, 12, 4.37, 34.11, 3.23);
    })
  );
  b.cylinder('steel', 0, 0, 0, 75, 163, 24, 75, 'plate');
  b.cylinder('carbon', 0, -498, 0, 62.57, 611, 24, 56.73, 'insulation');
  // Central service mast and a stack of rotating joints.
  for (let [y, r, h, k] of [
    [-771, 79, 54, 'slate'],
    [-717, 66, 27, 'iron'],
    [-622, 75, 85, 'mid'],
    [-542, 68, 48, 'zinc'],
    [-445, 91, 73, 'steel'],
    [-357, 114, 61, 'iron'],
    [-280, 86, 90, 'pewter'],
    [-197, 92, 68, 'steel'],
    [-145, 63, 36, 'slate'],
    [-90, 90, 17, 'shell'],
    [68, 81, 19, 'zinc'],
    [95, 69, 34, 'shell'],
    [163, 61, 54, 'mid'],
    [241, 24, 18, 'shell'],
    [282, 18, 7.5, 'iron'],
    [641, 15.83, 9.87, 'zinc'],
    [656, 14, 22, 'shell'],
  ]) {
    b.cylinder(k, 0, y, 0, r, h, 24, r, 'plate');
    for (let s of S) b.cylinder('iron', 0, y + s * h * 0.417, 0, r + 2.774, h * 0.082, 24);
  }
  for (let y of [-725, -547, -410, -332, -214, 176]) {
    const w = y > 0 ? 63 : y < -371 ? 99 : 118;
    hoop(b, 'iron', w, y, 16, 9, 24);
    hoop(b, 'slate', w, y + 5.43, 17.1, 2.4, 24);
    repeat(8, (t, i) =>
      polar(b, t, (g) => {
        g.box('steel', 0, y, w * 0.68, 8.23, 6.685, w * 0.79);
        g.box('titanium', 0, y + 5, w, 3.109, 9.98, 6.3);
        if (i % 2 === 0) g.box('white', 0, y + 10.222, w, 2.68, 1.57, 4, 0, 0, 0, 'cold');
      })
    );
  }
  repeat(12, (a, i) =>
    polar(b, a, (g) => {
      g.pipe('slate', [0, 127, 50], [0, 190, 42], 2.63);
      g.pipe('iron', [7, 124, 52], [7, 199, 39], 3.79);
      for (let h of [133, 181]) g.block('pewter', 1, h, 49, 9.683, 9, 22.313, 1.37);
      g.pipe('iron', [0, -790, 79], [0, -172, 82], 4.31);
      g.pipe('mid', [7, -784, 71], [7, -137, 74], 2.688);
      g.box('zinc', 0, -261, 87, 9.3, 211, 5.16);
      for (let h of [-761, -585, -499, -273, -132]) g.block('carbon', 0, h, 76, 17.13, 21, 14.563, 2.619);
      if (i % 2 === 1) {
        g.block('shell', 0, -442, 94, 39, 85, 36, 7);
        g.panel('anodized', 0, -430, 112, 34, 51.36, 2.33);
        g.face('vents', 0, -431, 113.31, 28.53, 43);
        g.block('steel', 0, -175, 83, 38.08, 65, 29, 7);
        g.box('honey', 0, -172, 98.6, 31.347, 37.14, 4.322, 0, 0, 0, 'thermal');
      }
    })
  );
  for (let s of S) {
    b.cylinder('carbon', 0, 663, 0, 17, 8, 20);
    b.block('steel', s * 13, 647, 6, 7, 33, 10, 1.7);
    b.pipe('al', [s * 13, 657, 6], [s * 13, 668, 6], 2.53);
    b.box('red', s * 13, 668, 6, 3.2, 3.25, 3.2, 0, 0, 0, 'beacon');
  }
  use(p, b);
}
function cylinders(p) {
  const b = new Forge('Tank farm truss');
  b.cylinder('iron', 0, -1056, 0, 36, 566, 18);
  b.cylinder('pewter', 0, -819, 0, 71, 39, 18, 86);
  for (let y of [-827, -1002, -1177, -1352]) {
    b.cylinder('iron', 0, y, 0, 82.5, 24, 12);
    b.cylinder('mid', 0, y + 13, 0, 81, 7, 12);
    hoop(b, 'pewter', 91.8, y, 9, 8, 12);
    for (let j of [-9.4, 8.3]) hoop(b, 'zinc', 94.44, y + j, 6.4, 4.8, 12);
    repeat(12, (a) =>
      polar(b, a, (g) => {
        g.box('mid', 0, y, 79.451, 7.1, 24.57, 40.78);
        g.box('cream', 0, y, 101.08, 3.819, 3.631, 3.768, 0, 0, 0, 'porthole');
      })
    );
  }
  use(p, b);
  const f = new Forge('Triple pressure cells');
  for (let i = 0; i < 3; i++) {
    let y = -914.5 - i * 175;
    vessel(f, 0, y, 65, 20.7, 147, i === 1 ? 'shell' : 'ivory', 16, 2);
    for (let s of S) {
      f.pipe('zinc', [s * 11, y - 68, 79], [s * 11, y + 68, 79], 1.273);
      f.pipe('iron', [s * 14, y - 56, 82], [s * 14, y + 56, 82], 2.166);
      f.box('titanium', s * 13, y, 82.67, 5.461, 71, 3.894);
      f.box('iron', s * 8.31, y - 6, 85.938, 3.13, 2.845, 3.413);
    }
    f.box('steel', 0, y, 85.26, 14.073, 26.417, 1.941);
    f.face('stencil', 0, y - 4, 86.387, 12, 4.565);
    f.box('brass', 0, y + 6, 86.557, 11.49, 1.813, 1.26);
    f.box('iron', 0, y + 63.43, 68, 29.163, 5.155, 33.47);
    f.pipe('copper', [0, y + 69, 66], [0, y + 81, 66], 5.9);
  }
  const proto = f.finish();
  repeat(8, (a, i) => orbit(p, proto, 'Tank rack ' + serial(i + 1), a, 0), PI / 8);
  const d = new Forge('External umbilicals');
  repeat(4, (a) =>
    polar(d, a, (g) => {
      beamGrid(g, [0, -807, 90], [0, -1376, 90], 15.33, 12, 29, 1.63, 'slate');
      for (let i of S) {
        g.pipe('pewter', [i * 12, -814, 91], [i * 12, -1372, 91], 2.374);
        g.box('steel', i * 12, -1263, 94, 3.81, 62.64, 3.847);
        g.box('brass', i * 12, -1263, 96.474, 1.282, 43.11, 1.471);
      }
      for (let j = 0; j < 12; j++) g.box('slate', 0, -839 - j * 45.279, 93.64, 29.712, 3.619, 10.55);
    })
  );
  use(p, d);
}
function aftSection(p) {
  const b = new Forge('Lower transition');
  for (let [y, r, t, h, k] of [
    [-1397, 68, 75, 70, 'shell'],
    [-1448, 45, 68, 35, 'pewter'],
    [-1470, 41, 43, 13, 'iron'],
    [-1514, 91, 40, 77, 'slate'],
    [-1583, 113, 103, 65, 'iron'],
    [-1649, 99, 113, 67, 'mid'],
    [-1690, 76, 96, 34, 'steel'],
    [-1719, 78, 76, 27, 'iron'],
  ])
    b.cylinder(k, 0, y, 0, r, h, 18, t, 'plate');
  for (let y of [-1387, -1426, -1497, -1528, -1555, -1609, -1670, -1711]) {
    const r = y > -1490 ? 69 : y > -1500 ? 61 : y > -1542 ? 87 : y > -1660 ? 111 : 94;
    hoop(b, 'zinc', r, y, 9, 6.38, 24);
  }
  repeat(12, (a, i) =>
    polar(b, a, (g) => {
      g.beam('steel', [0, -1463, 47], [0, -1559, 106], 5.174, 6.851);
      g.pipe('al', [0, -1468, 51], [0, -1551, 102], 1.501);
      g.box('steel', 0, -1611, 104, 24.167, 99, 19.118);
      for (let y of [-1648, -1610, -1574])
        g.block(i % 2 ? 'pewter' : 'shell', 0, y, 110, 30.861, 26.239, 15.728, 3.873);
      g.face('vents', 0, -1610, 118.213, 22, 21);
      g.block('iron', 0, -1705, 75, 21.4, 27, 17.75, 4.117);
      g.box('red', 0, -1707, 84.53, 4.98, 3.875, 2.01, 0, 0, 0, 'beacon');
    })
  );
  // Three tapered outriggers distinguish the collar from the upper docking towers.
  repeat(
    3,
    (a) =>
      polar(b, a, (g) => {
        g.block('pewter', 0, -1614, 105, 69, 112, 59, 11);
        g.cylinder('iron', 0, -1614, 157.3, 28.5, 74, 12, 19.2, 'plate', PI / 2);
        g.cylinder('zinc', 0, -1614, 222, 19.7, 77, 12, 13.7, 'metal', PI / 2);
        for (let j = 0; j < 18; j++) {
          let r = 26.87 - j * 0.542;
          g.cylinder(j % 2 ? 'mid' : 'steel', 0, -1614, 150 + j * 6.076, r, 3.731, 16, r, 'metal', PI / 2);
        }
        g.cylinder('carbon', 0, -1614, 266, 17.56, 14, 12, 18.62, 'metal', PI / 2);
        g.cylinder('shell', 0, -1614, 272, 18, 6, 12, 18, 'metal', PI / 2);
        g.cylinder('iron', 0, -1614, 276, 13.7, 6.37, 16, 13.7, 'metal', PI / 2);
      }),
    PI / 3
  );
  use(p, b);
  const q = new Forge('Nozzle jacket');
  q.cylinder('zinc', 0, -1742, 0, 13.654, 53, 12, 18.442);
  q.cylinder('iron', 0, -1761, 0, 17.64, 21, 12, 19.103);
  for (let s of S) {
    q.box('mid', s * 11.873, -1764, 0, 9.205, 33.35, 14.579);
    q.pipe('slate', [s * 8, -1736, 8], [s * 8, -1791, 8], 1.836);
  }
  q.cylinder('graphite', 0, -1789, 0, 7.4, 27, 18, 12.58);
  for (let r of [10.3, 14.34, 15.92]) hoop(q, 'carbon', r, -1785 + (r - 13) * 3.81, 3, 2.8, 20);
  const bell = new T.CylinderGeometry(7, 11.76, 28, 24, 1, true);
  q.mesh(bell, 'pewter', 'steelBlue', new T.Matrix4().makeTranslation(0, -1816, 0));
  const inside = bell.clone();
  const id = inside.index.array;
  for (let i = 0; i < id.length; i += 3) {
    let t = id[i];
    id[i] = id[i + 2];
    id[i + 2] = t;
  }
  inside.attributes.normal.array.forEach((x, i, u) => (u[i] = -x));
  q.mesh(inside, 'graphite', 'metal', new T.Matrix4().makeScale(0.93, 1, 0.93).setPosition(0, -1816, 0));
  q.cylinder('black', 0, -1801, 0, 7.51, 2.4, 20);
  for (let i = 0; i < 4; i++)
    hoop(q, i ? 'iron' : 'titanium', 11.716 - 1.267 * i, -1829.42 + 7.353 * i, 1.276, 1.63, 24);
  const t = q.finish();
  repeat(10, (a, i) => orbit(p, t, 'Main bell ' + serial(i + 1), a, 60.25));
  repeat(5, (a, i) => orbit(p, t, 'Inboard bell ' + serial(i + 1), a, 28.5, -2.19), PI / 5);
  group(p, 'ARK_EARTH_END', 0, -1832, 0);
}
