import {
  PI,
  TAU,
  D,
  S,
  v,
  xz,
  group,
  Forge,
  random,
  every,
  around,
  outline,
  lathe,
  halo,
  repeatRadial,
  use,
  layers,
  code,
  decal,
  bars,
  rotors,
  sliders,
  leaves,
  hydraulic,
  fins,
} from './base.js?v=20261230pe1';
import { EMITTER } from './scale.mjs?v=20261230pe1';
export function chamber() {
  const body = layers[5],
    outer = layers[6],
    nozzle = layers[7];
  let b = new Forge('Fusion containment');
  // The cylinder narrows underneath the emitter. Eight docking shoulders spread the load.
  lathe(
    b,
    'graphite',
    [
      [2920, 3660],
      [3292, 3950],
      [3350, 4417],
      [3895, 4840],
      [3910, 5320],
      [4445, 5650],
      [4550, 6020],
      [4480, 7010],
      [4190, 7225],
      [3420, 7291],
      [3290, 7592],
      [1760, 7900],
      [1818, 4040],
    ],
    144,
    'armour'
  );
  for (const [r, y, w, h, k, m] of [
    [3501, 4611, 377, 163, 'silver'],
    [3825, 4862, 287, 122, 'iron'],
    [3892, 5011, 221, 77, 'warm'],
    [3943, 5241, 202, 165, 'mid'],
    [4188, 5424, 245, 176, 'iron'],
    [4408, 5552, 277, 208, 'smoke'],
    [4607, 5713, 387, 170, 'carbon'],
    [4693, 5821, 271, 111, 'limestone'],
    [4615, 6380, 341, 996, 'iron', 'vents'],
    [4800, 6991, 255, 223, 'steel'],
    [4641, 7153, 212, 194, 'slate'],
    [4335, 7296, 333, 61, 'zinc'],
    [4090, 7400, 308, 88, 'carbon'],
    [3877, 7466, 142, 77, 'honey'],
  ])
    halo(b, k, r, y, w, h, m || 'plate', 144);
  for (let y of [5876, 6843, 7067]) halo(b, 'warm', 4734, y, 48, 15, 'neon', 152);
  around(b, 64, (g, j) => {
    g.panel(j % 3 ? 'silver' : 'smoke', 0, 6367, 4790, 396, 849, 115);
    g.box('iron', 0, 6400, 4849, 314, 594, 28, 0, 0, 0, 'vents');
    g.box('graphite', 0, 6680, 4852, 361, 93, 41);
    g.box('silver', 0, 6670, 4875, 314, 63, 17, 0, 0, 0, 'windows');
    g.box('white', 0, 6021, 4857, 311, 82, 56);
    g.box('mid', -167, 6402, 4884, 31, 672, 66);
    g.box('iron', 0, 6942, 4940, 406, 48, 72);
    if (j % 2 === 0) g.box('white', 0, 6935, 4979, 165, 14, 24, 0, 0, 0, 'cold');
  });
  around(b, 48, (g, i) => {
    g.beam('iron', [-257, 5629, 4627], [249, 4671, 3992], 137, 124);
    g.beam('zinc', [240, 5643, 4605], [211, 4957, 4229], 91, 76);
    g.box('bronze', 173, 5102, 4221, 74, 310, 111, 0, 0.48);
    g.box('steel', 0, 4770, 4059, 449, 265, 209);
    g.box('black', 0, 4788, 4164, 372, 129, 38, 0, 0, 0, 'windows');
  });
  use(body, b);
  b = new Forge('Splitter');
  for (let s of S) {
    b.block('carbon', s * 803, 6496, 4648, 325, 1322, 662, 66);
    b.box('steel', s * 797, 6754, 5034, 235, 605, 178, 0, -0.21);
    bars(b, 'limestone', [s * 758, 5956, 4977], [s * 786, 7040, 5173], 68, 5);
    b.block('mid', s * 844, 5620, 4705, 322, 269, 341, 65);
    b.box('warm', s * 839, 5621, 4880, 249, 71, 45);
    for (let x of [-0.5, 0.5])
      b.pipe('umber', [s * 774 + x * 169, 5771, 4908], [s * 758 + x * 165, 7024, 5100], 28, 9);
  }
  b.box('carbon', 0, 6349, 4840, 431, 1225, 248, 0, -0.08);
  for (let j = 0; j < 14; j++) b.box('zinc', 0, 5942 + j * 70, 5076 - j * 4, 380, 22, 128);
  b.block('iron', 0, 6357, 5110, 814, 347, 323, 76);
  b.face('mark_drive', 0, 6365, 5273, 566, 211);
  b.block('smoke', 0, 5814, 4769, 1641, 241, 431, 47);
  repeatRadial(body, b.finish(), 'Service intake', 0, 0, 8, PI / 8);
  b = new Forge('Emitter shell');
  lathe(
    b,
    'slate',
    [
      [2921, 6781],
      [3500, 7040],
      [4094, 7332],
      [4450, 7806],
      [4296, 7953],
      [3990, 8121],
      [3920, 8355],
      [4167, 8511],
      [4213, 9224],
      [3963, 9406],
      [3296, 9457],
      [2849, 9048],
      [1709, 7806],
    ],
    128,
    'armour'
  );
  for (let [r, y, w, h, k, m] of [
    [4520, 7557, 188, 146, 'steel'],
    [4390, 7945, 171, 105, 'silver'],
    [4024, 8089, 193, 121, 'iron'],
    [4041, 8183, 174, 42, 'copper'],
    [3974, 8278, 64, 45, 'carbon'],
    [4040, 8428, 187, 107, 'iron'],
    [4170, 8599, 284, 174, 'slate'],
    [4201, 8876, 158, 482, 'zinc'],
    [4335, 8981, 129, 193, 'iron'],
    [4377, 9068, 67, 61, 'white'],
    [4338, 9256, 137, 258, 'slate'],
    [4311, 9438, 214, 128, 'silver'],
    [4271, 9507, 128, 44, 'iron'],
    [4065, 9472, 341, 33, 'white'],
    [3769, 9466, 144, 29, 'carbon'],
    [3732, 9498, 13, 14, 'sky', 'blueLamp'],
  ])
    halo(b, k, r, y, w, h, m || 'armour', 144);
  around(b, 80, (g, j) => {
    g.beam('iron', [0, 7332, 4653], [0, 7942, 4218], 167, 128);
    g.beam('zinc', [0, 7324, 4741], [0, 8056, 4243], 102, 64);
    g.panel(j % 4 ? 'white' : 'slate', 0, 8730, 4295, 317, 347, 83);
    g.box('graphite', 0, 8700, 4341, 197, 168, 22, 0, 0, 0, 'vents');
    g.box('smoke', 0, 9282, 4383, 318, 238, 82);
    g.box('carbon', 0, 9262, 4428, 307, 137, 47, 0, 0, 0, 'windows');
    g.box('iron', 0, 9448, 4444, 245, 24, 76);
    if (j % 2 === 0) g.box('white', 0, 8518, 4336, 249, 17, 41, 0, 0, 0, 'glow');
    g.cylinder('mid', 0, 9531, 4097, 57, 121, 10);
  });
  use(outer, b);
  const wing = new Forge('Magnet forks');
  // Thick paired barrel yokes terminate in a gridded emitter array.
  wing.block('iron', 0, 8168, 4438, 1224, 891, 1454, 224);
  wing.block('graphite', 0, 8113, 5083, 1100, 583, 796, 157);
  wing.box('slate', 0, 8461, 5040, 1133, 191, 685);
  wing.box('zinc', 0, 8249, 5586, 1227, 602, 553, 0, -0.19, 0, 'armour');
  wing.box('iron', 0, 8309, 5903, 1109, 528, 148, 0, -0.19, 0, 'vents');
  // Recessed injector mouths behind a service grille, with two diagnostic
  // strips. The lit area belongs to the throat rather than the whole casing.
  wing.local(
    0,
    8306,
    5998,
    0,
    (g) => {
      for (let x = -3; x <= 3; x++) {
        g.panel('steel', x * 147, 0, 0, 128, 477, 57);
        g.box('soot', x * 147, 0, 34, 99, 416, 27, 0, 0, 0, 'vents');
        for (let k = -2; k <= 2; k++) g.box('iron', x * 147, k * 79, 49, 105, 17, 37);
        if (x % 3 === 0) g.box('sky', x * 147, 183, 61, 56, 9, 16, 0, 0, 0, 'blueLamp');
      }
      for (const s of S) g.panel('smoke', 0, s * 235, 61, 1076, 38, 121);
    },
    -0.18
  );
  for (let s of S) {
    wing.beam('steel', [s * 525, 7677, 4569], [s * 461, 8121, 5670], 238, 224, 'armour');
    wing.beam('mid', [s * 441, 7223, 4084], [s * 522, 8029, 5534], 161, 166);
    wing.beam('silver', [s * 519, 7445, 4486], [s * 561, 8117, 5408], 111, 117);
    wing.beam('iron', [s * 643, 8596, 4399], [s * 559, 8543, 5431], 116, 219);
    wing.box('warm', s * 419, 8585, 5325, 139, 91, 832, 0, -0.1, 0, 'bronze');
    for (let j = 0; j < 3; j++) {
      bars(wing, 'mid', [s * (217 + j * 114), 8635, 4514], [s * (202 + j * 136), 8649, 5421], 43, 3);
      wing.box('black', s * (169 + j * 119), 8624, 5713, 82, 49, 424, 0, -0.16);
    }
    wing.cylinder('soot', s * 627, 8181, 4706, 351, 196, 18, 351, 'metal', 0, PI / 2);
    wing.cylinder('silver', s * 735, 8181, 4706, 296, 94, 18, 296, 'brushed', 0, PI / 2);
    wing.cylinder('bronze', s * 816, 8181, 4706, 141, 126, 18, 141, 'bronze', 0, PI / 2);
    wing.cylinder('deep', s * 871, 8181, 4706, 88, 81, 14, 88, 'metal', 0, PI / 2);
    wing.box('brick', s * 692, 8391, 5631, 126, 167, 585, 0, -0.18);
    wing.box('white', s * 738, 8386, 5723, 23, 21, 201, 0, -0.17, 0, 'glow');
    wing.ball('red', s * 590, 8655, 5786, 24, 'beacon');
    for (let j = 0; j < 6; j++) wing.box('zinc', s * 575, 8238 + j * 58, 5140, 118, 22, 536, 0, -0.17);
  }
  wing.box('graphite', 0, 8736, 4885, 323, 205, 1351);
  for (let j = 0; j < 10; j++) wing.box('silver', 0, 8847, 4360 + j * 119, 295, 46, 57);
  repeatRadial(outer, wing.finish(), 'Radial injector', 0, 0, 8, PI / 8, 1380);
}
export function nozzleAssembly() {
  const nozzle = layers[7],
    shell = layers[8];
  const r = EMITTER / 2;
  let b = new Forge('Confinement throat');
  // Central flue and intersection of eight guide channels.
  lathe(
    b,
    'iron',
    [
      [3112, 9064],
      [3514, 9432],
      [3472, 9842],
      [3325, 10410],
      [3173, 10791],
      [2983, 10867],
      [2912, 10428],
      [2848, 9845],
      [2634, 9734],
      [2328, 9552],
      [1218, 9425],
      [725, 9371],
      [612, 9122],
    ],
    144,
    'armour'
  );
  halo(b, 'steel', 2967, 10427, 142, 817, 'vents');
  halo(b, 'carbon', 2849, 9946, 227, 509, 'metal');
  halo(b, 'silver', 2886, 10552, 111, 152, 'brushed');
  for (let [y, a, h] of [
    [9821, 2724, 25],
    [9962, 2710, 47],
    [10349, 2864, 28],
    [10631, 2874, 43],
    [10849, 2988, 19],
  ])
    halo(b, 'ice', a, y, 34, h, 'arc');
  for (let [R, y, h, k] of [
    [850, 9530, 541, 'soot'],
    [776, 9793, 138, 'silver'],
    [607, 9815, 386, 'carbon'],
    [559, 10026, 141, 'zinc'],
    [409, 10156, 73, 'blue'],
    [229, 10161, 107, 'graphite'],
  ])
    halo(b, k, R, y, 134, h, 'armour');
  b.cylinder('ice', 0, 9780, 0, 483, 618, 64, 408, 'arc');
  around(b, 8, (g) => {
    g.box('steel', 0, 9589, 1747, 696, 265, 1994, 0, -0.08, 0, 'armour');
    g.box('black', 0, 9745, 1735, 467, 159, 1977, 0, -0.08, 0, 'vents');
    g.box('ice', 0, 9833, 1741, 92, 17, 1701, 0, -0.08, 0, 'arc');
    for (let s of S) {
      g.box('silver', s * 297, 9817, 1700, 103, 157, 1998, 0, -0.08);
      g.box('warm', s * 221, 9848, 1649, 47, 83, 1823, 0, -0.08);
      g.pipe('graphite', [s * 326, 9809, 811], [s * 326, 9945, 2662], 43, 12);
      for (let j = 0; j < 12; j++)
        g.box('iron', s * 275, 9764 + j * 13, 861 + j * 151, 151, 86, 29, 0, -0.08);
    }
  });
  // Eight spatially separate magnet banks. No solid geometry exceeds the upper lip.
  for (let j = 0; j < 8; j++) {
    const a = (TAU * j) / 8;
    for (let m = 0; m < 4; m++) {
      const r0 = 1115 + m * 368;
      b.ring(
        m % 2 ? 'graphite' : 'steel',
        0,
        9560 + m * 59,
        0,
        r0 - 28,
        r0 + 310,
        191,
        13,
        a + 0.18,
        PI / 4 - 0.36,
        'armour'
      );
      const count = 3 + 2 * m;
      for (let k = 0; k < count; k++) {
        let az = a + 0.19 + ((PI / 4 - 0.38) * (k + 0.5)) / count;
        b.local(...xz(az, r0 + 110, 9694 + 58 * m), az, (g) => {
          g.box('mid', 0, 0, 0, 137, 80, 229, 0, 0, 0, 'vents');
          g.cylinder('silver', 0, 32, 0, 59, 92, 10);
          g.cylinder('graphite', 0, 92, 0, 47, 34, 10);
          g.box('sky', 0, 111, 0, 22, 9, 63, 0, 0, 0, 'arc');
        });
      }
    }
  }
  for (let [R, y, w, h, k] of [
    [3198, 10825, 255, 143, 'mid'],
    [3208, 10921, 221, 61, 'ivory'],
    [3229, 10970, 180, 60, 'silver'],
    [3472, 10351, 114, 72, 'iron'],
    [3520, 10052, 182, 97, 'steel'],
    [3610, 9655, 372, 76, 'bronze'],
  ])
    halo(b, k, R, y, w, h, 'armour');
  around(b, 64, (g, j) => {
    g.beam('slate', [0, 9651, 3518], [0, 10910, 3270], 215, 159, 'armour');
    g.box('silver', 0, 10709, 3345, 211, 330, 133, 0, -0.163);
    g.box('graphite', 0, 10907, 3328, 168, 129, 78);
    g.box('ice', 0, 10950, 3375, 132, 19, 23, 0, 0, 0, 'arc');
    g.box('mid', 0, 10594, 2911, 164, 562, 106);
    g.box('carbon', 0, 10538, 2848, 124, 436, 46, 0, 0, 0, 'vents');
    g.cylinder('silver', 0, 9613, 3791, 73, 183, 12);
    g.box('soot', 0, 9587, 4104, 87, 108, 354);
    if (j % 2 === 0) g.box('ice', 0, 10747, 3415, 143, 21, 54, 0, 0, 0, 'blueLamp');
  });
  use(nozzle, b);
  const p = new Forge('Injector gantry');
  p.block('slate', 0, 9698, 3710, 491, 538, 581, 71);
  p.beam('silver', [0, 9583, 4068], [0, 10721, 3416], 398, 224, 'armour');
  p.beam('iron', [0, 9546, 4424], [0, 10736, 3518], 132, 146);
  p.box('graphite', 0, 10059, 3894, 367, 834, 312, 0, -0.426, 0, 'vents');
  p.box('warm', 0, 10464, 3803, 283, 105, 225, 0, -0.534);
  p.box('silver', 0, 9096, 4386, 529, 791, 236);
  p.box('iron', 0, 9122, 4510, 343, 673, 137);
  p.box('smoke', 0, 9205, 4583, 204, 438, 45, 0, 0, 0, 'vents');
  for (let s of S) {
    bars(p, 'silver', [s * 156, 9365, 4519], [s * 122, 10574, 3653], 57, 6);
    p.pipe('bronze', [s * 188, 9589, 4173], [s * 218, 10720, 3395], 43, 10);
    p.cylinder('carbon', s * 233, 9920, 3815, 143, 113, 12, 143, 'metal', 0, PI / 2);
    p.cylinder('honey', s * 297, 9920, 3815, 73, 53, 12, 73, 'metal', 0, PI / 2);
    p.cylinder('white', s * 139, 10755, 3433, 27, 276, 9);
    p.ball('red', s * 136, 10914, 3433, 19, 'beacon');
    for (let j = 0; j < 4; j++) p.box('mid', s * 171, 10306 + j * 61, 3799 - j * 33, 93, 28, 160, 0, -0.52);
  }
  repeatRadial(nozzle, p.finish(), 'Emitter tower', 0, 0, 16);
  const rail = new Forge('Outer armature');
  // Outer edge on the rolling band is the emitter's diameter datum.
  halo(rail, 'graphite', r - 93, 7510, 186, 67, 'armour', 160);
  halo(rail, 'silver', r - 55, 7594, 110, 97, 'armour', 160);
  halo(rail, 'ice', r - 43, 7526, 29, 21, 'blueLamp', 160);
  around(rail, 96, (g, i) => {
    g.box('silver', 0, 7451, r - 193, 147, 154, 162);
    if (i % 3 === 0) g.box('warm', 0, 7444, r - 98, 73, 97, 36);
  });
  use(nozzle, rail);
  for (let i = 0; i < 2; i++) {
    const a = new Forge('Field coil');
    const high = 10013 + i * 139,
      radius = 663 - i * 151;
    halo(a, 'bronze', radius, 0, 74, 114, 'bronze', 80);
    around(a, 24, (g, j) => {
      g.box('mid', 0, 0, radius, 69, 136, 132);
      g.box(j % 3 ? 'ice' : 'warm', 0, 81, radius, 49, 33, 126, 0, 0, 0, 'arc');
    });
    const rot = use(nozzle, a);
    rot.name = 'Rotating_field_' + i;
    rot.position.y = high;
    rotors.push(rot);
  }
  const vane = new Forge('Actuated thermal leaf');
  vane.loft('silver', [
    [0, outline(831, 248, 41)],
    [433, outline(729, 275, 35, -86)],
    [897, outline(686, 108, 29, -149)],
  ]);
  vane.box('graphite', 0, 451, 82, 628, 646, 98, 0, -0.179, 0, 'vents');
  for (let j = 0; j < 9; j++) {
    vane.box('slate', 0, 160 + j * 77, 145 - j * 13, 601, 38, 121, 0, -0.351);
    vane.box('zinc', 0, 166 + j * 77, 196 - j * 13, 563, 7, 32, 0, -0.351);
  }
  vane.cylinder('iron', 0, 0, 0, 117, 907, 14, 117, 'metal', 0, PI / 2);
  for (const s of S) {
    vane.beam('bronze', [s * 367, 17, 96], [s * 302, 867, -87], 48, 54);
    vane.cylinder('honey', s * 455, 0, 0, 86, 64, 12, 86, 'metal', 0, PI / 2);
  }
  const blade = vane.finish();
  const gate = new Forge('Retracting plate');
  gate.block('steel', 0, 0, 0, 763, 642, 121, 21);
  gate.box('mid', 0, 0, 61, 589, 525, 39, 0, 0, 0, 'vents');
  for (let i of S) gate.box('ivory', i * 333, -5, 67, 61, 619, 26);
  gate.box('honey', 0, 267, 95, 609, 48, 27);
  const gateModel = gate.finish();
  const iris = new Forge('Magnet guide');
  iris.block('iron', 0, 0, -330, 335, 101, 692, 52);
  iris.box('silver', 0, 54, -326, 207, 47, 635);
  iris.box('sky', 0, 89, -286, 86, 15, 534, 0, 0, 0, 'arc');
  const irisModel = iris.finish();
  every(16, (a, i) => {
    const h = group(shell, 'Cooling bank ' + code(i), 0, 0, 0, a + PI / 16);
    const q = blade.clone();
    q.name = 'Fin_' + code(i);
    q.position.set(0, 9764, 3594);
    h.add(q);
    fins.push(q);
    const slider = gateModel.clone();
    slider.name = 'Shutter_' + code(i);
    slider.position.set(0, 9585, 4308);
    h.add(slider);
    sliders.push(slider);
    for (let s of S)
      hydraulic(h, [s * 258, 9513, 4213], q, [s * 258, 610, 94], code(i) + (s === 1 ? 'R' : 'L'));
    const f = irisModel.clone();
    f.name = 'Guide_flap_' + code(i);
    f.position.set(0, 9935, 2776);
    h.add(f);
    leaves.push(f);
  });
}
