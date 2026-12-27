import {
  PI,
  D,
  TAU,
  S,
  xz,
  map,
  group,
  orbit,
  oct,
  Forge,
  smooth,
  serial,
  unit,
  use,
  rig,
  polar,
  repeat,
  hoop,
  arc,
  vessel,
  beamGrid,
  shipyard,
  cluster,
  rackRadius,
  triplex,
  radialPipe,
  pressurePort,
} from './core.js';

export function buildYard() {
  const top = unit(
    shipyard,
    'D01',
    '上部三塔',
    '三座白色塔架由高位环桥联结。塔顶只做承缆基座，未引入长缆。',
    [0, 622, 0]
  );
  const keel = unit(
    shipyard,
    'D02',
    '下部三塔',
    '由船坞下沿向地球侧延伸。外侧张索、塔背管路和横向设备臂分层布置。',
    [0, -622, 0]
  );
  const hangers = unit(
    shipyard,
    'D03',
    '上下作业层',
    '双层横向主梁、设备罐、检修平台和斜向拉索构成侧视图的上下两层。',
    [0, 281, 0]
  );
  const band = unit(shipyard, 'D04', '开放式船坞', '外层桁架保留施工缺口，分段轨梁承载维护车。', [0, 705, 0]);
  const crates = unit(
    shipyard,
    'D05',
    '舷外装配阵列',
    '成组的矩形设备匣与铜色翼板沿船坞外缘布置。',
    [0, 913, 0]
  );
  const crane = unit(
    shipyard,
    'D06',
    '环轨作业车',
    '成对的轮组沿圆弧导轨作有限行程移动。驱动方式按外观推定。',
    [0, 705, 0]
  );
  towerCrown(top);
  downTowers(keel);
  lofts(hangers);
  railway(band);
  racks(crates);
  cart(crane);
}
function towerCrown(p) {
  const b = new Forge('Cable terminal tower');
  b.block('iron', 0, 435, 0, 107, 414, 101, 10);
  b.block('carbon', 0, 441, 0, 113, 366, 108, 12);
  b.block('pewter', 0, 619, 0, 127, 25, 117, 16);
  b.block('zinc', 0, 641, 0, 138, 14, 123, 14);
  b.block('graphite', 0, 646, 0, 129, 12, 121, 16);
  for (let s of S) {
    for (let t of S) {
      b.box('steel', s * 49, 440, t * 52, 14.45, 370, 14.771);
      b.pipe('slate', [s * 53, 242, t * 53], [s * 53, 626, t * 53], 3.26);
      b.pipe('pewter', [s * 42, 251, t * 56], [s * 42, 627, t * 56], 2.27);
    }
    beamGrid(b, [s * 58, 245, -33], [s * 58, 630, -33], 14, 21, 15, 1.741, 'slate');
    b.panel('mid', s * 55.6, 449, 8, 7.7, 332, 48);
    for (let i = 0; i < 5; i++) {
      let y = 287 + i * 70;
      b.panel('white', s * 63.26, y, 11.11, 7.721, 68.712, 59.817);
      b.box('zinc', s * 67.21, y, -17.2, 0.933, 66, 2.673);
      for (let j of S) b.box('slate', s * 67.48, y + 29 * j, -9, 0.945, 3.517, 2);
    }
    b.face('dockyard', s * 67.26, 310, 10.76, 42.76, 25, (s * PI) / 2);
    b.pipe('titanium', [s * 70, 261, 46], [s * 70, 619, 46], 1.771);
    b.pipe('carbon', [s * 65, 257, 29], [s * 65, 628, 29], 3.7);
    b.pipe('zinc', [s * 68, 258, 22], [s * 68, 626, 22], 1.54);
    b.panel('shell', s * 54, 531, 20, 10, 97, 34);
    b.panel('steel', s * 58, 384, 20, 13, 120, 36);
    for (let h of [291, 419, 545, 610]) {
      b.block('steel', s * 57, h, 20, 37, 8.813, 74, 4);
      b.block('pewter', s * 57, h + 4.8, 20, 38, 2.2, 75, 4);
      b.box('red', s * 72, h + 7.386, 45, 3.021, 3.3, 3.021, 0, 0, 0, 'beacon');
    }
    b.box('mid', s * 24, 442, -53, 21, 339, 10);
    for (let j = 0; j < 15; j++) {
      let h = 259 + j * 24;
      b.beam('mid', [s * 37.2, h, -57], [0, h + 24, -57], 3.13);
      b.box('iron', s * 24, h, -60, 41, 2.78, 6.23);
    }
  }
  for (let j = 0; j < 5; j++) {
    let y = 289 + j * 69;
    b.panel(j === 4 ? 'shell' : 'ivory', 0, y, 58.677, 85.16, 68.081, 9.3);
    for (let x of [-37.1, 36.5]) b.box('slate', x, y, 63.62, 1.007, 68.162, 0.621);
    for (let x of S) for (let f of S) b.box('zinc', x * 33.687, y + 30 * f, 63.51, 3.54, 3.556, 1.268);
  }
  b.face('dockyard', 0, 536, 63.889, 53.4, 30.7);
  b.block('deep', 0, 611, 62, 74, 21.213, 8, 2);
  b.face('vents', 0, 611, 66.315, 69, 18.87);
  b.block('mid', 0, 262, 18, 119, 17, 131, 10);
  b.block('slate', 0, 251, 27, 124, 8.1, 135, 8);
  // Bent knee section, broad white outer skin, and the hollow support below it.
  const cross = (w, low, high, c = 9) => oct(w, high - low, c).map(([x, z]) => [x, z + (high + low) * 0.5]);
  b.loft('ivory', [
    [125, cross(106, 28, 127)],
    [185, cross(114, 6, 169)],
    [207, cross(113, 0, 158)],
    [256, cross(102, -39, 67)],
  ]);
  b.loft('iron', [
    [124, cross(107, 27, 128)],
    [181, cross(117, 7, 171)],
    [186, cross(117, 5, 171)],
  ]);
  for (let x of [-42, -21, 0, 21, 42]) {
    b.beam('zinc', [x, 256, 67], [x, 206, 159], 0.804, 1.13);
    b.beam('pewter', [x, 185, 171], [x, 125, 127], 0.914, 1.34);
  }
  for (let s of S) {
    b.beam('iron', [s * 55, 258, 66], [s * 62, 204, 161], 6.1, 6.27);
    b.beam('mid', [s * 62, 205, 160], [s * 55, 126, 124], 5.45);
    b.pipe('zinc', [s * 54, 274, 60], [s * 64, 182, 215], 3.9);
    b.pipe('mid', [s * 64, 182, 215], [s * 64, 140, 282], 3.61);
    b.pipe('slate', [s * 59, 233, 129], [s * 64, 166, 248], 2.86);
    b.block('iron', s * 42, 172, 179, 36, 14, 39, 2);
    b.box('cream', s * 42, 176, 198.9, 13, 2.66, 1.64, 0, 0, 0, 'glow');
  }
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 39.736;
    b.cylinder('iron', x, 652, 6, 17.83, 7, 12);
    b.cylinder('slate', x, 657, 6, 15.513, 5, 16);
    b.cylinder('mid', x, 662, 6, 12.713, 5, 16, 11.22);
    b.cylinder('graphite', x, 665.767, 6, 9.17, 4.3, 16);
    for (let a of S) for (let z of S) b.cylinder('iron', x + a * 6.298, 668.108, 6 + z * 5.75, 2.1, 1, 10);
  }
  for (let s of S) {
    b.box('shell', s * 55, 652, 0, 8.1, 3.5, 87);
    b.pipe('titanium', [s * 58, 648, 51], [s * 58, 666, 51], 1.34);
    b.ball('red', s * 58, 667, 51, 2.334, 'beacon');
  }
  b.block('iron', 0, 524, -69, 64, 36, 47, 5);
  b.box('titanium', 0, 525, -88, 58, 24, 30);
  b.box('slate', 0, 525, -103, 45, 14, 3);
  const proto = b.finish();
  triplex(p, proto, 'Crown', rackRadius);
  const f = new Forge('Upper circular passage');
  for (let s of S) {
    hoop(f, 'zinc', 161, 522 + s * 13.36, 9.6, 2.978, 108);
    hoop(f, 'steel', 190, 522 + s * 13.36, 5.33, 3.227, 108);
    hoop(f, 'ivory', 177, 522 + s * 11, 12, 3, 96);
  }
  repeat(36, (a, i) => {
    const k = a + TAU / 36;
    for (let s of S) {
      f.beam('pewter', xz(a, 191, 522 + s * 12), xz(k, 191, 522 - s * 12), 1.47);
      f.beam('slate', xz(a, 161, 522 + 12 * s), xz(a, 191, 522 + s * 12), 1.37);
    }
    f.box('iron', ...xz(a, 190, 522), 2.52, 24.77, 3.36, a);
    if (i % 6 === 0)
      polar(f, a, (g) => {
        g.box('steel', 0, 520, 190, 65, 13, 26);
        for (let j = 0; j < 5; j++) g.box('slate', 0, 513 + j * 3.1, 201, 63, 1.498, 3.411);
        g.box('white', 0, 527.51, 199, 26, 1.63, 2.1, 0, 0, 0, 'cold');
      });
  });
  use(p, f);
}
function downTowers(p) {
  const b = new Forge('Lower derrick');
  b.block('carbon', 0, -762, 0, 98, 730, 106, 12);
  b.block('iron', 0, -1115, 0, 97, 91, 107, 8.44);
  for (let d of S) {
    b.pipe('zinc', [d * 44, -1147, 53.25], [d * 44, -402, 53.25], 4.238, 9);
    b.pipe('mid', [d * 38.66, -1144, 54.09], [d * 38.66, -402, 54.09], 2.745);
    b.pipe('pewter', [d * 32.211, -1139, 55], [d * 32.211, -422, 55], 1.816);
    b.panel('mid', d * 49.941, -702, 0, 8.23, 592, 71);
    for (let j = 0; j < 9; j++) {
      b.panel('silica', d * 55.911, -455 - j * 74, 4, 6.023, 72.891, 56.8);
      b.box('slate', d * 59.52, -451 - j * 74, 28, 0.914, 71, 1.382);
    }
    beamGrid(b, [d * 51.5, -1097, -32], [d * 51.5, -383, -32], 12, 19, 22, 1.81, 'titanium');
    b.box('steel', d * 46, -761, 29, 9.33, 681, 15);
    for (let i = 0; i < 17; i++) {
      let y = -426 - i * 41;
      b.box('iron', d * 52, y, 0, 8.731, 3.723, 99.61);
      b.beam('mid', [d * 52, y, -38], [d * 52, y - 37, 33], 2.6);
      b.box('zinc', d * 51, y, 52, 8.247, 7.24, 10.937);
    }
    for (let x of [-1, 1]) {
      b.beam('iron', [d * 48, -390, x * 44], [d * 41, -277, 193 + x * 17], 14, 13);
      b.beam('zinc', [d * 48, -390, x * 43], [d * 41, -261, 185 + x * 17], 3.41, 8.3);
      b.beam('steel', [d * 45, -398, x * 44], [d * 50, -216, 82 + x * 48], 6.55);
    }
    b.beam('mid', [d * 42, -417, 64], [d * 39, -222, 334], 8.49, 5.8);
    b.block('iron', d * 53, -1110, 0, 18, 88.538, 93.519, 6);
    b.block('zinc', d * 57, -1071, 0, 16, 12.938, 93.519, 4);
    for (let j = 0; j < 6; j++) b.box('pewter', d * 60, -1120 + j * 6, 9, 9, 2, 59);
  }
  b.loft('slate', [
    [-459, oct(86, 119, 13)],
    [-396, oct(117, 130, 14)],
    [-266, oct(109, 172, 26).map(([x, z]) => [x, z + 86])],
  ]);
  for (let i = 0; i < 9; i++) {
    const y = -446 - i * 77.1;
    b.panel(i % 4 === 0 ? 'shell' : 'ivory', 0, y, 56.94, 76, 75.593, 11.39);
    b.box('slate', 0, y - 37.7, 61, 65, 1.11, 2.49);
    for (let j of S) b.box('pewter', j * 31.4, y + 32.4, 62.71, 4.351, 4.76, 1.433);
  }
  b.face('dockyard', 0, -718, 63.1, 56, 31.29);
  b.block('iron', 0, -1161, 0, 103.47, 26.357, 112.7, 12.73);
  b.block('mid', 0, -1175, 0, 99, 10, 107, 12);
  for (let j of [-1, 0, 1]) {
    b.cylinder('zinc', j * 29.1, -1186, 0, 13.278, 20.63, 12);
    b.cylinder('graphite', j * 29.1, -1195, 0, 10.3, 12.2, 16);
  }
  b.face('vents', 0, -1133, 54.107, 67, 42.173);
  b.block('iron', 0, -853, 24, 125, 37, 118, 13.51);
  b.block('pewter', 0, -871, 24, 129, 6.734, 124, 13.51);
  b.block('zinc', 0, -846, 118, 33, 8.46, 110, 3);
  beamGrid(b, [0, -852, 98], [0, -852, 198], 11.7, 10, 7, 1.51);
  for (let x of S) {
    b.box('mid', x * 37, -856, 98, 23, 22, 77);
    b.local(x * 13, -846, 166, 0, (g) => vessel(g, 0, 0, 0, 5.635, 38.57, 'ivory', 12), PI / 2);
    b.pipe('steel', [x * 31, -822, 69], [x * 45, -204, 465], 1.026, 6);
    b.pipe('steel', [x * 34, -864, 87], [x * 62, -505, 279], 0.774, 6);
  }
  b.pipe('titanium', [0, -852, 191], [0, -852, 227], 1.34);
  b.ball('red', 0, -852, 226.9, 1.86, 'beacon');
  for (let h of [-417, -572, -754, -921]) {
    beamGrid(b, [0, h, -49], [0, h, -160], 16, 19, 7, 1.82);
    b.box('iron', 0, h + 7, -100, 18.84, 5.7, 126.44);
    b.panel('shell', 0, h + 10, -90, 13.21, 3, 86);
  }
  const t = b.finish();
  triplex(p, t, 'Lower service rig', rackRadius);
  const f = new Forge('Terminal registration');
  // The four sockets on each corner remain short. They do not import a tether line.
  for (let y of [-440, -527, -717]) {
    hoop(f, 'iron', 146, y, 16.32, 17.61, 72);
    for (let s of S) hoop(f, 'slate', 150, y + s * 9, 6, 2.811, 72);
    repeat(18, (a, i) =>
      polar(f, a, (g) => {
        g.box('steel', 0, y, 142, 9.129, 22.136, 27.8);
        g.box('mid', 0, y + 6, 148, 13.89, 11.875, 12.49);
        if (i % 2) g.box('pale', 0, y + 3.6, 155.326, 4.81, 1.19, 2.174, 0, 0, 0, 'porthole');
      })
    );
  }
  use(p, f);
}
function lofts(p) {
  const b = new Forge('Dock galleries');
  for (let [y, r] of [
    [141, 266],
    [-207, 179],
  ]) {
    hoop(b, 'steel', r, y, 41.3, 51, 132);
    hoop(b, 'honey', r + 20.94, y, 1, 34.1, 132, 'thermal');
    for (let s of S) {
      hoop(b, 'slate', r + 22.3, y + s * 22, 12, 5.776, 132);
      hoop(b, 'ivory', r + 26, y + s * 24.1, 5.086, 3.634, 132);
      hoop(b, 'pewter', r - 22, y + s * 22, 5.37, 4.36, 132);
    }
    repeat(42, (a, i) => {
      let A = xz(a, r + 29.5, y + 19),
        B = xz(a + TAU / 42, r + 29.5, y - 20);
      b.beam('titanium', A, B, 2.116);
      b.beam('iron', xz(a, r + 30, y - 20), xz(a + TAU / 42, r + 30, y + 19), 2.386);
      if (i % 7 === 0)
        polar(b, a, (g) => {
          g.block('steel', 0, y, r + 30, 112.12, 32.53, 28.67, 6);
          for (let j = 0; j < 4; j++) g.box('al', 0, y - 11 + j * 7.536, r + 47, 86, 2, 6.447);
        });
    });
  }
  use(p, b);
  const f = new Forge('Radial frame');
  for (let [y, inner, outer] of [
    [138, 244, 693],
    [-212, 138, 679],
  ]) {
    beamGrid(f, [0, y, inner], [0, y, outer], 53.9, 30.131, 18, 3.411);
    f.box('mid', 0, y + 14, (inner + outer) / 2, 45, 5.18, outer - inner);
    f.panel('shell', 0, y + 17.1, (inner + outer) / 2, 33.282, 2.74, outer - inner);
    for (let j of S) {
      f.pipe('iron', [j * 27, y + 14, inner], [j * 27, y + 14, outer], 3.136);
      f.pipe('al', [j * 31, y + 13, inner], [j * 31, y + 13, outer], 1.439);
      for (let k = 0; k < 3; k++)
        f.local(
          j * 39,
          y + k * 9.341 - 4.936,
          523,
          0,
          (g) => vessel(g, 0, 0, 0, 4.54, 95, k % 2 ? 'slate' : 'ivory', 10),
          PI / 2
        );
      f.beam('iron', [j * 26, y, 575], [j * 36, y + (y > 0 ? -75 : 151), 544], 7.5, 7.2);
    }
    f.block('iron', 0, y + 3, 447, 123, 33.31, 171, 18);
    f.block('slate', 0, y + 19.231, 447, 118, 8.784, 167, 11.4);
    for (let j of S) {
      f.panel('ivory', j * 23, y + 24.28, 447, 36.963, 4.279, 154);
      f.paint('vents', j * 23, y + 26.461, 491, 26.2, 46.752);
      f.block('iron', j * 50, y + 26, 438, 11.682, 10.321, 106, 1.424);
      for (let i = 0; i < 6; i++) f.box('zinc', j * 50, y + 33, 394 + i * 17.438, 11.99, 4.68, 10.865);
    }
    f.block('zinc', 0, y, 674, 98, 30, 75, 8.34);
    f.box('shell', 0, y + 16.44, 684, 81.33, 3, 39);
    for (let x of [-25, 0, 25]) f.box('iron', x, y, 680, 5.38, 39, 52);
    for (let x of S) {
      f.block('ivory', x * 29.18, y + 16.637, 670, 23, 12.18, 48.66, 4);
      f.box('black', x * 29.7, y + 22.98, 668, 20, 1.545, 16);
    }
    f.pipe('pewter', [0, y, 692], [0, y, 806], 1.64, 8);
    f.cylinder('iron', 0, y, 746, 4.36, 65.32, 8, 4.36, 'metal', PI / 2);
    f.ball('red', 0, y, 806, 2.14, 'beacon');
  }
  f.cylinder('iron', 0, -35, 649, 5.316, 391, 10);
  f.cylinder('pewter', 0, -18, 649, 2.26, 472, 8);
  for (let h of [-251, 187]) {
    f.cylinder('zinc', 0, h, 649, 3.331, 29.733, 8);
    f.cylinder('slate', 0, h, 649, 10.436, 8, 12);
  }
  for (let s of S)
    for (let i = 0; i < 3; i++) {
      f.pipe('iron', [s * (25 + 9 * i), 600, 283], [s * (10 + i * 7), 156, 647], 0.89, 6);
      f.pipe('slate', [s * (15 + 9 * i), 306, 288], [s * (29 + i * 7), 167, 466], 1.037, 6);
      f.box('iron', s * (25 + 9 * i), 599, 293, 16.4, 17, 27);
    }
  for (let s of S) {
    // Paired knuckles carry the outboard gantry without crossing the pressure ring.
    const endpoint = [s * 332, 0, 812];
    for (let y of [138, -212]) {
      let pivot = [s * 34, y, 673],
        knuckle = [s * 123, y * 0.87, 849];
      beamGrid(f, pivot, knuckle, 11.89, 8.153, 6, 1.66, 'mid');
      beamGrid(f, knuckle, endpoint, 9.927, 9.617, 9, 1.712, 'slate');
      f.block('slate', ...knuckle, 19.521, 13, 18.27, 2);
      f.pipe('titanium', knuckle, endpoint, 1.38);
    }
    f.block('iron', ...endpoint, 26, 19, 25, 2.143);
    f.beam('zinc', endpoint, [s * 317, 1, 791], 3.055);
    f.beam('iron', [s * 332, -4, 812], [s * 337, -2, 845], 4.11);
  }
  const frame = f.finish();
  triplex(p, frame, 'Tower arm');
  const side = new Forge('Overhead logistics');
  beamGrid(side, [0, 143, 213], [0, 143, 555], 31, 17, 17, 2.28);
  side.block('zinc', 0, 146, 478, 59, 29, 136, 3.617);
  for (let s of S) {
    side.block('shell', s * 19, 161, 489, 16.54, 6.22, 71.66, 3.31);
    side.pipe('steel', [s * 12, 143, 293], [s * 12, 134, 614], 2.79);
    side.box('iron', s * 11, 145, 565, 16, 17, 29);
  }
  for (let z of [325, 425]) {
    side.block('mid', 0, 146, z, 52.31, 23.715, 65.49, 5);
    side.block('ivory', 0, 159, z, 47.49, 4.419, 59, 6.39);
  }
  side.block('steel', 0, 143, 212, 41, 46, 66, 6.1);
  side.box('slate', 0, 126, 428, 29, 9.67, 49.82);
  pressurePort(side, 0, 139, 615, 23.2);
  triplex(p, side.finish(), 'Transfer trunk');
}

function railway(p) {
  const b = new Forge('Assembly rails');
  for (let j = 0; j < 3; j++) {
    const az = cluster(j),
      span = [92, 79, 99][j] * D;
    for (let [r, y, w, h, k] of [
      [862, 2, 14, 8, 'shell'],
      [872, 0, 6, 7, 'iron'],
      [915, 4, 7, 6, 'mid'],
      [940, 4, 6, 6, 'mid'],
      [915, 9, 5, 4, 'titanium'],
      [940, 9, 5, 4, 'titanium'],
      [923, -9, 21, 4, 'zinc'],
      [946, 2, 4, 5, 'carbon'],
    ]) {
      arc(b, k, r, y, w, h, az, span, Math.ceil(span * 69));
    }
    const n = [23, 20, 25][j];
    repeat(1, () => {
      for (let i = 0; i < n; i++) {
        const a = az + (i / n - 0.5) * span,
          t = a + span / n;
        for (let r of [866, 924, 943]) b.beam('steel', xz(a, r, 4), xz(t, r, -8), 2.668);
        b.beam('zinc', xz(a, 914, 5), xz(t, 941, 5), 1.583);
        b.beam('slate', xz(a, 942, 5), xz(t, 915, 5), 1.606);
        b.beam('mid', xz(a, 867, -4), xz(t, 815, -4), 1.695);
        polar(b, a, (g) => {
          g.box('steel', 0, -3, 927, 4.267, 14.22, 34.216);
          g.box('slate', 0, -1, 842, 2.69, 8.83, 50.671);
          g.box('carbon', 0, 5.067, 864, 6.883, 3.086, 6.661);
          if (i % 3 === 0) {
            g.box('mid', 0, -2.31, 875, 13.28, 9.817, 147.51);
            g.box('pewter', 0, 2.469, 871, 6.274, 1.21, 135.23);
            g.box('cream', 0, 5, 877, 4.42, 2.601, 19.9, 0, 0, 0, 'glow');
          }
        });
      }
    });
    for (let s of S) {
      const end = az + s * span * 0.5;
      polar(b, end, (g) => {
        g.block('steel', 0, 1, 928, 43.818, 32.352, 47.839, 4.881);
        g.block('ivory', 0, 18.417, 928, 39.43, 6.034, 43.393, 4.886);
        g.paint('stripes', 0, 21.521, 927, 34.55, 7.119);
        g.pipe('zinc', [0, 19, 941], [0, 50.973, 941], 1.16);
        g.ball('red', 0, 51.116, 941, 2.219, 'beacon');
        for (let j of S) g.beam('zinc', [j * 18, 0, 912], [j * 36, 0, 818], 4.112);
      });
    }
    if (j !== 0) {
      let a = az + (j === 1 ? -15 : 19) * D;
      arc(b, 'ivory', 944, 10, 13.1, 39.129, a, 27.52 * D, 24, 'plate');
      arc(b, 'graphite', 951, 15, 3, 4.571, a, 27.7 * D, 24);
      arc(b, 'brass', 951.2, -5, 2.21, 2.15, a, 27.7 * D, 24);
    }
  }
  // Secondary rail in front of the principal arc.
  for (let a of [20, 93, 157, 225, 278, 327]) {
    let t = a * D,
      span = 19 * D;
    arc(b, 'zinc', 850, 30, 4, 3, t, span, 20);
    arc(b, 'iron', 863, 30, 3, 3, t, span, 20);
    for (let i = -7; i <= 7; i++) {
      const r = t + (span * i) / 14;
      b.beam('slate', xz(r, 859, 30), xz(r, 829, 0), 1.819);
      b.beam('zinc', xz(r, 844, 30), xz(r, 865, 30), 1.73);
    }
  }
  use(p, b);
}
function racks(p) {
  const f = new Forge('Outboard pallet');
  beamGrid(f, [0, -2, 792], [0, -2, 1108], 27, 17, 17, 2.47, 'zinc');
  for (let i of S) {
    f.box('carbon', i * 16.45, -0.3, 954, 5.776, 14.25, 294.79);
    f.box('pewter', i * 16.484, 6.68, 954, 4.471, 2, 293.1);
    f.box('steel', i * 13.81, 0, 1033, 21.91, 28.29, 119.167);
    for (let n = 0; n < 4; n++) {
      let z = 985 + n * 30.5;
      f.block(n === 2 ? 'pewter' : 'ivory', i * 15.067, 0, z, 19.371, 32, 27.963, 2.364);
      f.box('mid', i * 15.138, 16.626, z + 4.419, 16.831, 2.51, 12.888);
      f.box('carbon', i * 15.28, 17.983, z + 5.81, 11.327, 1.46, 5.972);
      f.box('zinc', i * 24.91, -1.63, z, 2.4, 26.1, 19.19);
      f.box('steel', i * 16.173, -16.416, z, 13, 1.31, 19.131);
      f.box('brass', i * 24.136, 16.31, z, 2.36, 2.15, 11.439);
    }
    f.block('graphite', i * 15.8, 0, 868, 14, 27.1, 81, 2.6);
    for (let n = 0; n < 3; n++)
      f.block(n === 0 ? 'tan' : 'shell', i * 14.16, 0.056, 843.442 + n * 22.161, 18, 28.928, 20.109, 2.792);
    f.pipe('pewter', [i * 8.261, 4, 983], [i * 8.262, 4, 1118], 2.116);
  }
  f.block('steel', 0, -1, 1103, 28, 28, 23, 4);
  f.box('red', 0, -1, 1116, 11.176, 5.713, 3.01, 0, 0, 0, 'beacon');
  const box = f.finish();
  const q = new Forge('Grid wings');
  q.block('iron', 0, -4, 895, 22.1, 20.383, 171, 4);
  q.box('mid', 0, -1, 1053, 33.301, 8.11, 192);
  for (let s of S) {
    q.box('steel', s * 23, -5, 1077, 42.659, 5.429, 224);
    q.face('radiator', s * 23, -2.121, 1076, 41.637, 220, 0, -PI / 2, 0, 'shell');
    q.face('solar', s * 23, -7.926, 1076, 41.637, 220, 0, PI / 2);
    for (let k = 0; k < 4; k++) q.box('zinc', s * 23, -2.047, 967 + k * 73, 42, 0.977, 1.588);
    q.box('mid', s * 44, 0, 1077, 1.314, 1.439, 224);
    q.pipe('iron', [s * 3, -3, 895], [s * 35, -4, 997], 1.84);
  }
  const wing = q.finish();
  // Gaps are kept deliberately. Each populated section ends at a tool stop.
  let n = 0,
    k = 0;
  for (let j = 0; j < 3; j++) {
    const a = cluster(j);
    for (let t of [-34, -12, 12, 34]) {
      if ((j === 1 && t === -12) || (j === 2 && t === 34)) continue;
      for (let s of S) {
        const g = orbit(p, box, 'Assembly cassette ' + serial(++n), a + D * (t + 2.43 * s), 0, -32);
        g.userData.separation = xz(a + D * (t + 2.43 * s), 84);
      }
    }
    for (let t of [-24, 0, 24]) {
      if (j === 2 && t === 0) continue;
      const g = orbit(p, wing, 'Field ' + serial(++k), a + D * t, 0, -33);
      g.userData.separation = xz(a + D * t, 164);
    }
  }
  const g = new Forge('Handling platforms');
  repeat(
    3,
    (a) =>
      polar(g, a, (z) => {
        z.box('iron', 0, -28, 850, 64, 16, 93);
        z.box('shell', 0, -21, 850, 52, 4, 78);
        for (let y of S) {
          z.beam('pewter', [0, -43, 883], [y * 113, -35, 808], 4.061);
          z.box('slate', y * 36, -26, 817, 16, 20, 91);
          z.box('graphite', y * 35, -22, 846, 18, 12, 13);
        }
        beamGrid(z, [0, -25, 870], [0, -26, 1087], 24, 20, 10, 2);
        z.panel('ivory', 0, -27, 1050, 39, 33, 109);
        for (let i = 0; i < 6; i++) {
          let zz = 1005 + i * 16.55;
          z.box('mid', 0, -27, zz, 40.32, 34.09, 1.52);
          z.box('slate', 0, -9.81, zz, 41.88, 1.38, 2.413);
        }
        z.block('iron', 0, -8, 1057, 36.261, 4.38, 69.273, 3.64);
        z.paint('arkLabel', 0, -5.69, 1046, 29, 18);
        z.paint('vents', 0, -5.63, 1070, 29, 24);
        for (let x of S) {
          z.box('graphite', x * 20.3, -27.518, 1054, 1.113, 7.15, 94.18);
          z.pipe('mid', [x * 17, -44, 989], [x * 17, -44, 1094], 1.724);
        }
        z.box('iron', 0, -27, 1104, 32, 24, 7);
        z.pipe('titanium', [0, -27, 1106], [0, -27, 1204], 2.328);
        z.ball('red', 0, -27, 1206, 3, 'beacon');
      }),
    PI / 3
  );
  use(p, g);
}
function cart(p) {
  const assembly = group(p, 'Track_car');
  const b = new Forge('Rail carriage');
  b.block('iron', 0, 30, 927.5, 114, 17, 67, 7);
  b.block('slate', 0, 39.61, 927.5, 117.5, 4.12, 70.41, 9.12);
  b.block('shell', 0, 54, 929, 94, 27, 52, 6);
  b.block('graphite', 0, 70.11, 929, 77, 7.67, 49.84, 4.15);
  b.block('ivory', 0, 74.22, 929, 62.02, 3.795, 43.4, 4.41);
  b.box('carbon', 0, 55.634, 955, 83.41, 13.82, 2.566);
  for (let j = -5; j <= 5; j++) {
    b.box('indigo', j * 7.037, 55.663, 956.52, 6.269, 10.024, 1.741, 0, 0, 0, 'glass');
    if (j % 2 === 0) b.box('white', j * 7.06, 60.875, 957.34, 4.918, 0.826, 0.719, 0, 0, 0, 'cold');
  }
  b.face('yardType', 0, 45.57, 955.826, 29, 4.47);
  b.paint('u-dark', 0, 76.17, 933.19, 25, 14.74);
  for (let s of S) {
    b.block('iron', s * 50, 51, 916.1, 14, 22, 40.2, 2.03);
    b.box('red', s * 52, 63, 928, 3.994, 3, 3.5, 0, 0, 0, 'beacon');
    b.pipe('mid', [s * 46, 61, 912], [s * 46, 94, 912], 0.982);
    b.pipe('slate', [s * 21, 74, 914], [s * 21, 84, 914], 1.278);
    b.box('zinc', s * 19, 75.441, 912, 20, 6, 9.2);
    b.paint('vents', s * 19, 78.59, 912, 14, 7);
  }
  for (let R of [915, 940])
    for (let s of S) {
      const a = s * 2.72 * D;
      polar(b, a, (g) => {
        g.block('carbon', 0, 24, R, 25.267, 8.87, 19.19, 1.237);
        g.cylinder('mid', 0, 17, R, 6, 9.11, 24, 6, 'rubber', PI / 2);
        g.cylinder('titanium', 0, 17, R + 5, 4.532, 1.92, 16, 4.532, 'metal', PI / 2);
        g.cylinder('brass', 0, 17, R + 6, 2.138, 1.827, 12, 2.138, 'metal', PI / 2);
      });
    }
  b.cylinder('iron', 0, 62.19, 871.49, 23, 54.7, 32, 23, 'metal', PI / 2);
  b.cylinder('shell', 0, 62.19, 868, 24.6, 33, 32, 24.6, 'plate', PI / 2);
  for (let z of [845, 854, 881, 891]) b.cylinder('pewter', 0, 62.19, z, 26.2, 4, 32, 26.2, 'metal', PI / 2);
  b.local(
    0,
    62.19,
    836,
    0,
    (q) => {
      q.ring('ivory', 0, 0, 0, 32.74, 39, 6.512, 48);
      q.ring('iron', 0, 0, 0, 15.61, 19, 15.825, 32);
      repeat(6, (a) => radialPipe(q, 'slate', a, 18.51, 35.4, 0, 1.67));
      q.cylinder('pewter', 0, 0, 0, 11, 44.99, 20);
    },
    PI / 2
  );
  use(assembly, b);
  rig('transit', [assembly], (q) => (assembly.rotation.y = (-31 + 62 * smooth(q)) * D));
}
