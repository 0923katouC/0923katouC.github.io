import {
  PI,
  TAU,
  D,
  S,
  v,
  group,
  Forge,
  random,
  every,
  around,
  outline,
  lathe,
  halo,
  repeatRadial,
  materials,
  shades,
  use,
  layers,
  code,
  decal,
  bars,
  cars,
} from './base.js?v=20261230pe1';

// The outer wall fixes the model's 30 km diameter. No outboard attachments extend beyond the toe.
export function foundation() {
  const wall = layers[0],
    bed = layers[1],
    core = layers[2];
  let b = new Forge('Sloped wall');
  lathe(
    b,
    'slate',
    [
      [15000, 0],
      [14985, 78],
      [14910, 124],
      [14410, 1040],
      [14380, 1090],
      [13920, 1090],
      [13885, 988],
      [13872, 323],
      [13722, 80],
      [13714, 0],
    ],
    224,
    'armour'
  );
  for (const [r, y, d, h, k] of [
    [14952, 104, 60, 29, 'iron'],
    [14952, 126, 44, 13, 'zinc'],
    [14415, 997, 57, 67, 'iron'],
    [14427, 1024, 48, 23, 'silver'],
    [14386, 1080, 58, 38, 'iron'],
    [13896, 1076, 72, 56, 'mid'],
    [14132, 1095, 175, 10, 'soot'],
  ]) {
    halo(b, k, r, y, d, h, 'metal', 216);
  }
  for (let r of [14013, 14138, 14255]) halo(b, 'white', r, 1104, 4, 2, 'metal', 216);
  use(wall, b);
  const pier = new Forge('Expansion joint');
  // Four pairs of buttresses per wall block. The ribs follow the batter of the shell.
  for (let j = 0; j < 16; j++) {
    const phi = (j - 7.5) * 2.8125 * D;
    pier.local(0, 0, 0, phi, (g) => {
      for (let s of S) {
        g.beam('iron', [s * 285, 118, 14930], [s * 277, 1027, 14451], 38, 94);
        g.beam('zinc', [s * 282, 144, 14955], [s * 275, 1034, 14487], 21, 47);
        g.beam('carbon', [s * 115, 501, 14747], [s * 111, 970, 14492], 71, 39);
        for (let t of S)
          g.beam('smoke', [s * 114 + 24 * t, 525, 14746], [s * 112 + 24 * t, 973, 14510], 14, 15);
        for (let k = 0; k < 5; k++) {
          const y = 560 + k * 92;
          g.box('steel', s * 119, y, 14730 - k * 49, 88, 15, 33, 0, -0.48);
        }
      }
      g.box('deep', 0, 1005, 14478, 407, 94, 61);
      g.box('ivory', 0, 1061, 14423, 469, 51, 64);
      for (let i of [-1, 0, 1]) g.box('sand', i * 109, 977, 14517, 53, 12, 16, 0, 0, 0, 'neon');
      g.box('smoke', 0, 1099, 14309, 225, 16, 75);
      g.box('carbon', 0, 787, 13872, 497, 126, 66);
      if (j % 2) g.box('steel', 0, 788, 13829, 416, 101, 27, 0, 0, 0, 'windows');
      if (j % 4 === 1) {
        g.box('iron', 0, 1162, 14302, 138, 118, 138);
        g.box('silver', 0, 1216, 14300, 168, 22, 157);
        g.box('soot', 0, 1198, 14368, 114, 22, 8);
        g.cylinder('zinc', -40, 1270, 14331, 6, 98, 7);
        g.box('red', -40, 1323, 14331, 14, 11, 14, 0, 0, 0, 'beacon');
      }
    });
  }
  repeatRadial(wall, pier.finish(), 'Dam block');
  const p = new Forge('Gantry lock');
  p.block('steel', 0, 741, 14068, 1371, 998, 996, 104);
  p.block('carbon', 0, 756, 14085, 1213, 1040, 1016, 88);
  p.block('zinc', 0, 1282, 14060, 1418, 113, 1002, 96);
  p.box('soot', 0, 856, 14582, 1120, 728, 92);
  p.box('silver', 0, 1207, 14650, 1237, 94, 84);
  p.box('iron', 0, 1544, 13998, 1292, 354, 541);
  p.box('white', 0, 1582, 14280, 1081, 115, 58, 0, 0, 0, 'windows');
  p.block('slate', 0, 1743, 14010, 1480, 103, 692, 76);
  p.box('white', 0, 1675, 13692, 1150, 23, 42, 0, 0, 0, 'glow');
  for (let s of S) {
    p.loft('mid', [
      [115, outline(298, 923, 40, 14175, s * 598)],
      [1479, outline(261, 744, 41, 14006, s * 590)],
    ]);
    p.panel('snow', s * 622, 1497, 13931, 237, 401, 568);
    p.box('navy', s * 627, 1508, 14222, 179, 287, 44, 0, 0, 0, 'vents');
    p.beam('zinc', [s * 419, 185, 14759], [s * 426, 1160, 14544], 144, 157);
    p.beam('iron', [s * 409, 224, 14858], [s * 419, 1156, 14621], 65, 83);
    p.block('iron', s * 534, 1811, 14008, 137, 47, 219, 15);
    p.panel('steel', s * 534, 1846, 14008, 114, 52, 113);
    p.cylinder('zinc', s * 533, 1919, 14000, 8, 174, 8, 4);
    p.cylinder('red', s * 533, 2007, 14000, 7, 10, 8, 7, 'beacon');
    p.panel('mid', s * 563, 1794, 14256, 192, 177, 148);
    p.box('carbon', s * 562, 1808, 14341, 169, 103, 55, 0, 0, 0, 'vents');
    p.box('silver', s * 302, 1810, 14288, 409, 28, 38);
    p.block('graphite', s * 268, 1796, 14017, 436, 24, 531, 28);
    for (const x of [177, 352]) p.box('mid', s * x, 1837, 14016, 17, 34, 565);
    for (const t of [-1, 1]) {
      p.box('zinc', s * 291, 1811, 14015 + t * 264, 407, 49, 21);
      p.box('graphite', s * 566, 1814, 14007 + t * 164, 94, 36, 134, 0, 0, 0, 'vents');
      p.pipe('smoke', [s * 614, 1827, 14005 + t * 137], [s * 614, 1827, 14005 + t * 287], 12);
    }
    for (let j = 0; j < 4; j++) {
      p.box(j % 2 ? 'warm' : 'iron', s * 470, 750 + j * 68, 14692 - j * 13, 89, 58, 103, 0, 0, s * 0.23);
      p.box('carbon', s * (125 + j * 100), 1823, 14022, 79, 44, 457, 0, 0, 0, 'vents');
      for (let k = -3; k <= 3; k++)
        p.box('smoke', s * (125 + j * 100), 1851, 14022 + k * 66, 82, 12, 17, 0, 0.32);
    }
  }
  p.face('yard', 0, 1674, 14314, 507, 105);
  repeatRadial(wall, p.finish(), 'Tunnel', 0, 0, 8, PI / 8);
  every(8, (a, i) => {
    const label = decal(
      'S' + code(i),
      [['GATE   ' + code(i), 0.47, 0.724, 0.89, '#bdc4c4']],
      512,
      144,
      '#2d363b'
    );
    const sign = new Forge('Lock ID ' + code(i));
    sign.local(0, 0, 0, a + PI / 8, (g) => g.face(label, 0, 1268, 14702, 593, 152));
    use(wall, sign);
  });
  b = new Forge('Ground labyrinth');
  b.cylinder('carbon', 0, 60, 0, 13872, 120, 192, 13872, 'floor');
  for (let r of [3500, 4695, 6885, 9567, 12329, 13490]) {
    halo(b, 'steel', r, 151, 193, 66, 'plate', 176);
    for (let s of S) halo(b, 'silver', r + s * 59, 187, 18, 17, 'metal', 176);
  }
  for (let r of [5186, 5934, 8102, 8664, 10756, 10845, 13054]) halo(b, 'iron', r, 129, 90, 36, 'plate', 148);
  use(bed, b);
  const sector = new Forge('Heat exchangers');
  for (let i = 0; i < 206; i++) {
    let q = (random() - 0.5) * 0.732,
      r = 3650 + random() * 9840;
    if (Math.abs(q) < 0.14 || Math.abs(q) > 0.337) continue;
    let w = 64 + random() * 243,
      d = 92 + random() * 432,
      h = 35 + random() ** 2 * 233;
    sector.local(0, 0, 0, q, (g) => {
      g.box(i % 4 ? 'iron' : 'limestone', 0, 120 + h * 0.5, r, w, h, d, 0, 0, 0, 'armour');
      if (i % 2 === 0) g.box('smoke', 0, h + 131, r, w * 0.73, 28, d * 0.54);
      if (i % 5 === 0)
        g.box('white', w * 0.48, 105 + h * 0.88, r, w * 0.06, h * 0.23, d * 0.86, 0, 0, 0, 'windows');
      if (i % 7 === 0) {
        g.cylinder('zinc', 0, 311, r, 56, 394, 9, 48);
        g.cylinder('brick', 0, 483, r, 51, 35, 9);
        g.ball('red', 0, 530, r, 14, 'beacon');
      }
    });
  }
  for (let s of S) {
    sector.local(0, 0, 0, s * 0.237, (g) => {
      for (let z of [6055, 8445, 11394]) {
        g.block('mid', 0, 204, z, 901, 162, 1146, 76);
        for (let x of [-227, 227])
          for (let t of S) {
            g.cylinder('slate', x, 340, z + t * 242, 181, 210, 14, 136, 'plate');
            g.cylinder('zinc', x, 488, z + t * 242, 134, 88, 14, 148);
            g.cylinder('carbon', x, 535, z + t * 242, 125, 15, 20);
            g.cylinder('smoke', x, 558, z + t * 242, 37, 54, 12);
            for (let j = 0; j < 6; j++) g.box('iron', x, 544, z + t * 242, 228, 7, 17, (j * PI) / 6);
          }
      }
      for (let j = 0; j < 4; j++)
        bars(g, j === 2 ? 'copper' : 'mid', [(j - 2) * 77, 216, 5494], [(j - 2) * 77, 225, 13029], 28, 19);
    });
  }
  repeatRadial(bed, sector.finish(), 'Surface district');
  b = new Forge('Compression shaft');
  lathe(
    b,
    'steel',
    [
      [3415, 104],
      [3386, 382],
      [3267, 580],
      [3095, 622],
      [2980, 4322],
      [3314, 4710],
      [3350, 5921],
      [1936, 6064],
      [1834, 126],
    ],
    128,
    'armour'
  );
  for (const [r, y, w, h, k] of [
    [3397, 374, 198, 133, 'silver'],
    [3165, 706, 335, 194, 'iron'],
    [3084, 1490, 316, 102, 'slate'],
    [3032, 3534, 314, 246, 'silver'],
    [3283, 4159, 538, 231, 'steel'],
    [3380, 4355, 341, 119, 'bronze'],
    [3366, 4692, 338, 169, 'iron'],
    [3426, 5203, 447, 292, 'silver'],
  ]) {
    halo(b, k, r, y, w, h, 'armour');
  }
  use(core, b);
  const bay = new Forge('Service rack');
  bay.block('deep', 0, 2327, 3055, 478, 3251, 326, 65);
  for (let s of S) {
    bay.box('silver', s * 211, 2453, 3255, 82, 3286, 83);
    bay.box('iron', s * 78, 1945, 3280, 125, 2454, 171, 0, 0, 0, 'vents');
    bars(bay, 'smoke', [s * 141, 798, 3382], [s * 143, 3531, 3382], 51, 6);
    bay.track(
      'bronze',
      [
        [s * 172, 619, 3183],
        [s * 133, 950, 3492],
        [s * 134, 1846, 3566],
        [s * 147, 2143, 3390],
      ],
      21
    );
  }
  bay.block('ivory', 0, 3840, 3229, 463, 479, 337, 38);
  for (let j = 0; j < 8; j++) bay.box('mid', 0, 1698 + 217 * j, 3416, 391, 27, 60);
  bay.box('white', 0, 3749, 3402, 334, 61, 43, 0, 0, 0, 'windows');
  bay.box('orange', 0, 1450, 3495, 267, 14, 22, 0, 0, 0, 'neon');
  repeatRadial(core, bay.finish(), 'Hydraulic vault', 0, 0, 40);
}
