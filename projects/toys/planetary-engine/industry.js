// All dimensions use the same metre scale as PE–01. Detail is modelled in
// radial sectors so the supports can still separate in the assembly view.
import { Forge, PI, S, outline, repeatRadial, layers } from './base.js?v=20261230pe1';
import { legSkin } from './truss.js?v=20261230pe1';

function gallery(b, x, y, z, w, d) {
  b.box('carbon', x, y - 16, z, w + 14, 30, d + 12);
  b.panel('zinc', x, y + 4, z, w, 13, d);
  for (const s of S) {
    b.box('iron', x, y + 19, z + s * (d * 0.5 - 7), w, 22, 11);
    b.box('silver', x, y + 36, z + s * (d * 0.5 - 7), w, 5, 6);
    for (let k = -2; k <= 2; k++) b.box('zinc', x + k * (w * 0.24), y + 25, z + s * (d * 0.5 - 7), 5, 28, 6);
  }
}

function mast(b, x, y, z, height) {
  const half = height * 0.074;
  for (let s of S) {
    b.beam('steel', [x + s * half, y, z], [x + s * 4, y + height, z], 9);
    b.beam('steel', [x, y, z + s * half], [x, y + height, z + s * 4], 9);
  }
  for (let k = 1; k <= 4; k++) {
    const a = 2 * (half * (1 - k / 5) + 5);
    b.box(k === 4 ? 'white' : 'mid', x, y + k * 0.2 * height, z, a, 8, a);
  }
  b.box('zinc', x, y + height, z, 7, 70, 7);
  b.box('red', x, y + height + 36, z, 10, 8, 10, 0, 0, 0, 'beacon');
}

function field() {
  // Utility shafts, condensers and collector pipes break up the long,
  // uninterrupted floor between the feed lines and the support bearings.
  const floor = new Forge('District cooling works');
  for (const s of S) {
    floor.local(0, 0, 0, s * 0.156, (g) => {
      for (let j = 0; j < 6; j++) {
        const z = 7280 + j * 1044,
          h = [354, 216, 492, 288, 451, 312][j];
        const x = s * (228 + (j % 2) * 72);
        g.block('steel', x, 120 + h / 2, z, 489, h, 692, 56, 'armour');
        g.box('carbon', x, 128 + h, z, 406, 38, 596);
        for (let k = -1; k <= 1; k++) {
          g.box('iron', x + k * 117, 161 + h, z, 99, 42, 496, 0, 0, 0, 'vents');
          g.panel('zinc', x - 201, 206 + j * 21, z + k * 205, 110, 137, 159);
        }
        g.box('white', x, 93 + h, z + 349, 393, 24, 16, 0, 0, 0, 'windows');
        g.box('smoke', x + 209, 137 + h, z, 72, 158, 86);
        if (j % 3 === 0) mast(g, x + 209, 210 + h, z, 228);
        for (let k = 0; k < 2; k++) {
          const px = x + s * (316 + k * 138),
            a = 119 + h + 103 + 88 * k;
          g.cylinder('iron', px, (a + 120) * 0.5, z, 62, a - 120, 10, 52, 'armour');
          g.cylinder('zinc', px, a - 61, z, 58, 22, 10);
          g.cylinder('soot', px, a, z, 43, 8, 10);
          g.pipe('smoke', [x, a * 0.57, z], [px, a * 0.57, z], 20);
        }
      }
    });
    // Distinct supply and return lines, with braced saddles.
    for (let k = 0; k < 3; k++) {
      const x = s * (338 + k * 132);
      floor.pipe(k === 1 ? 'steel' : 'mid', [x, 311, 4643], [x, 311, 11880], 49);
      for (let j = 0; j < 15; j++) floor.box('iron', x, 247, 4720 + j * 505, 115, 253, 30);
    }
  }
  repeatRadial(layers[1], floor.finish(), 'Cooling plant');
  const b = new Forge('Outer switchyard');
  for (let j = 0; j < 7; j++) {
    b.local(0, 0, 0, ((j - 3) * PI) / 32, (g) => {
      const h = j % 3 === 0 ? 167 : 82;
      g.block('steel', 0, 1090 + h * 0.5, 14315, 547, h, 171, 13, 'armour');
      g.box('carbon', 0, 1096 + h, 14315, 487, 18, 136);
      g.box('white', 0, 1061 + h, 14404, 446, 23, 14, 0, 0, 0, 'windows');
      for (let k = -2; k <= 2; k++) g.panel('zinc', 105 * k, 1116 + h, 14315, 74, 34, 126);
      g.box('iron', 320, 1154, 14300, 104, 127, 141);
      if (j % 3 === 0) mast(g, 320, 1215, 14300, 301);
      for (const s of S) {
        const x = s * 416;
        g.beam('iron', [x, 990, 14481], [x, 119, 14937], 177, 89, 'armour');
        g.beam('mid', [x, 990, 14499], [x, 119, 14953], 111, 91, 'plate');
        for (let k = 0; k < 5; k++) g.box('zinc', x, 191 + k * 156, 14922 - k * 82, 135, 22, 153, 0, -0.48);
      }
    });
  }
  repeatRadial(layers[0], b.finish(), 'Crest switchgear');
}

function supports() {
  const b = new Forge('Truss equipment decks');
  for (let j = 2; j < 14; j++) {
    const z = 3510 + (j + 0.5) * 646,
      y = (legSkin(z - 323) + legSkin(z + 323)) * 0.5;
    const span = 691 + 114 * Math.sin(j * 0.41) + j * 9;
    const pitch = Math.atan2(legSkin(z - 323) - legSkin(z + 323), 646);
    b.local(
      0,
      y,
      z,
      0,
      (g) => {
        // Tapered spine with a central cable trench. Clamp heights follow the
        // deck slope instead of the global Y axis.
        const w = span * 0.51;
        g.panel(j % 3 ? 'smoke' : 'iron', 0, 156, 0, w, 88, 544);
        g.box('soot', 0, 203, 0, w * 0.61, 22, 509, 0, 0, 0, 'vents');
        for (let k = -2; k <= 2; k++) g.box('mid', 0, 220, k * 98, w * 0.68, 14, 22);
        for (const s of S) {
          g.box('zinc', s * w * 0.48, 203, 0, 25, 55, 572);
          const x = s * (span + 145);
          g.panel(j % 2 ? 'mid' : 'slate', x, -146, 0, 375, 269, 586);
          g.box('iron', x + s * 128, -138, 0, 166, 138, 519, 0, 0, 0, 'vents');
          g.box('graphite', x, 14, 0, 341, 57, 553);
          g.panel('slate', x, 55, 0, 316, 66, 412);
          for (let k = -1; k <= 1; k++) {
            g.box('carbon', x + k * 89, 92, 0, 58, 22, 382, 0, 0, 0, 'vents');
            g.box('silver', x + k * 89, 102, 0, 12, 17, 391);
          }
          const u = s * span * 0.69;
          for (let k of [-1, 1]) {
            g.box('smoke', u + k * 116, 228, 0, 28, 26, 596);
            g.box('graphite', x, -178, k * 218, 403, 262, 46);
            g.beam('silver', [x + s * 174, -89, k * 188], [x + s * 174, -219, k * 88], 19, 21);
            g.box('zinc', x + s * 191, -242, k * 122, 43, 25, 185);
          }
          if (j % 3 === 2) {
            g.panel('steel', x, 136, 0, 413, 161, 212);
            g.box('soot', x, 214, 0, 335, 17, 143);
            g.box('white', x, 163, 108, 281, 29, 11, 0, 0, 0, 'windows');
          }
        }
      },
      pitch
    );
  }
  // Inspection galleries bridge the shoe and the main hydraulic cylinder.
  for (const s of S) {
    const x = s * 940;
    b.block('steel', x, 1769, 12695, 605, 502, 998, 76, 'armour');
    b.box('carbon', x, 2007, 12691, 533, 73, 954);
    b.panel('mid', x, 2074, 12757, 462, 113, 764);
    for (let k = -2; k <= 2; k++) b.box('steel', x + k * 80, 2136, 12754, 58, 42, 643, 0, 0, 0, 'vents');
    b.block('iron', s * 1378, 1251, 12967, 274, 879, 582, 54);
    b.panel('zinc', s * 1378, 1532, 12905, 226, 191, 567);
    b.box('white', s * 1378, 1502, 13268, 209, 42, 23, 0, 0, 0, 'windows');
    gallery(b, x, 1713, 13484, 681, 413);
    mast(b, x + s * 247, 1723, 13549, 414);
    b.box('mid', s * 1348, 1762, 12652, 93, 121, 331);
    for (let j = 0; j < 12; j++) {
      const a = (PI * j) / 6;
      b.cylinder(
        'zinc',
        s * 1486,
        1540 + Math.sin(a) * 319,
        12640 + Math.cos(a) * 319,
        24,
        94,
        6,
        24,
        'metal',
        0,
        PI / 2
      );
    }
  }
  repeatRadial(layers[3], b.finish(), 'Spine and bearing equipment', 0, 0, 8, 0, 2940);
}

function feedWorks() {
  const b = new Forge('Loading and inspection gantries');
  for (const z of [4105, 5690, 7930, 10022, 12540]) {
    const y = 1040 + 0.039 * z;
    for (const s of S) {
      const x = s * 338;
      b.panel('steel', x, y + 43, z, 74, 456, 163);
      b.box('iron', x, y + 216, z, 114, 89, 225);
      b.beam('silver', [x, y + 132, z], [x * 0.62, y + 258, z], 23, 31);
      b.beam('mid', [x, y + 121, z], [x, y - 84, z - 184], 34);
      b.box('white', x, y + 261, z, 27, 29, 22, 0, 0, 0, 'neon');
      for (const k of S) b.beam('smoke', [x, y + 217, z + k * 81], [-x, y + 217, z + k * 81], 24);
    }
    b.box('graphite', 0, y + 256, z, 811, 72, 205);
    b.panel('zinc', 104, y + 312, z, 238, 63, 136);
    b.box('iron', 0, y + 244, z + 109, 444, 48, 17, 0, 0, 0, 'vents');
    for (const s of S) b.box('white', s * 189, y + 206, z + 109, 103, 9, 20, 0, 0, 0, 'glow');
  }
  for (const s of S) {
    for (let j = 0; j < 25; j++) {
      const z = 3390 + j * 398,
        y = 1040 + z * 0.039;
      const x = s * 301;
      b.beam('smoke', [x, y - 68, z], [x, y - 52, z + 398], 17, 22);
      b.beam('zinc', [x, y - 191, z], [x, y - 175, z + 398], 14, 17);
      for (const k of [0, 1]) {
        const p = z + k * 199;
        b.beam('mid', [x, y - 189, p], [x, y - 56, p + 102], 12);
        b.beam('steel', [x, y - 56, p + 102], [x, y - 174, p + 199], 12);
      }
      if (j % 2 === 1) b.box('white', x, y + 27, z, 17, 17, 52, 0, 0, 0, 'glow');
    }
    for (const z of [5740, 10022]) {
      const y = 1040 + z * 0.039;
      const x = s * 1208;
      b.block('steel', x, y + 262, z, 376, 172, 867, 40, 'armour');
      for (let k = -2; k <= 2; k++) b.box('iron', x, y + 361, z + 145 * k, 303, 37, 111, 0, 0, 0, 'vents');
      b.box('zinc', x - s * 165, y + 294, z, 65, 52, 658, 0, 0, 0, 'windows');
      mast(b, x, y + 356, z - 332, 284);
      b.panel('slate', s * 1010, y + 142, z + 476, 327, 348, 189);
      b.beam('mid', [s * 1031, y + 271, z + 456], [s * 413, y + 224, z + 456], 61, 67);
      b.beam('silver', [s * 997, y + 112, z + 456], [s * 606, y + 248, z + 456], 38, 32);
      b.box('warm', s * 450, y + 213, z + 456, 119, 71, 85);
    }
  }
  repeatRadial(layers[4], b.finish(), 'Transfer halls', 0, 0, 8, PI / 8, 1100);
}

function towers() {
  const tower = new Forge('Casing and circulation manifolds');
  // Radial armoured saddles tie the exchanger halls into the chamber.
  tower.loft(
    'steel',
    [
      [5530, outline(1124, 417, 94, 4612)],
      [5970, outline(1134, 696, 97, 4910)],
      [6850, outline(851, 728, 110, 4922)],
      [7414, outline(689, 494, 84, 4661)],
    ],
    'armour'
  );
  tower.panel('iron', 0, 6428, 5283, 768, 717, 105);
  tower.box('carbon', 0, 6442, 5340, 646, 584, 43, 0, 0, 0, 'vents');
  for (let k = -4; k <= 4; k++) {
    tower.box('mid', 0, 6446 + 60 * k, 5390, 694, 23, 116, 0, -0.25);
  }
  for (let s of S) {
    tower.beam('zinc', [s * 453, 5912, 5252], [s * 358, 6864, 5267], 101, 113, 'armour');
    tower.beam('slate', [s * 358, 6864, 5267], [s * 279, 7430, 4855], 94, 117);
    tower.box('graphite', s * 389, 6385, 5314, 69, 780, 66);
    tower.track(
      'mid',
      [
        [s * 683, 5784, 4782],
        [s * 664, 6150, 5108],
        [s * 552, 6797, 5127],
        [s * 484, 7103, 4686],
      ],
      55,
      8
    );
    for (let i = 0; i < 3; i++) tower.box('zinc', s * (652 - i * 50), 6130 + i * 281, 5114, 194, 56, 137);
    tower.panel('smoke', s * 654, 6947, 4964, 301, 305, 311);
    tower.box('white', s * 654, 6983, 5124, 255, 24, 27, 0, 0, 0, 'windows');
  }
  gallery(tower, 0, 6847, 5365, 947, 319);
  gallery(tower, 0, 5970, 5296, 1011, 194);
  repeatRadial(layers[5], tower.finish(), 'Coolant tower', 0, 0, 16, PI / 16);
  const wall = new Forge('Accelerator shielding');
  wall.loft(
    'slate',
    [
      [7132, outline(1239, 417, 99, 4580)],
      [7690, outline(1186, 697, 123, 4640)],
      [8451, outline(983, 627, 138, 4529)],
      [9315, outline(674, 307, 57, 4377)],
    ],
    'armour'
  );
  wall.box('carbon', 0, 8058, 4886, 780, 697, 166, 0, -0.195, 0, 'vents');
  for (let s of S) {
    wall.beam('steel', [s * 474, 7534, 4988], [s * 325, 9125, 4537], 116, 159, 'armour');
    wall.pipe('silver', [s * 238, 7700, 5075], [s * 201, 8808, 4718], 44);
    wall.box('zinc', s * 515, 8210, 4754, 68, 658, 175, 0, -0.206);
    wall.box('smoke', s * 338, 7467, 4903, 218, 374, 382);
  }
  for (let k = -2; k <= 2; k++) wall.panel('iron', 0, 8030 + k * 178, 4993 - k * 55, 715, 59, 138, 0, -0.24);
  wall.box('graphite', 0, 8534, 4867, 748, 187, 221);
  wall.box('zinc', 0, 8537, 4980, 657, 57, 26, 0, 0, 0, 'windows');
  gallery(wall, 0, 8410, 4998, 1014, 293);
  mast(wall, -398, 8423, 5032, 587);
  repeatRadial(layers[6], wall.finish(), 'Accelerator shield');
}

function throat() {
  const b = new Forge('Replaceable throat tiles');
  // Three courses of refractory plates line the inner face. Long rakes
  // lead from the clamping ring down to the segmented magnetic banks.
  for (let j = 0; j < 3; j++) {
    const z = [2779, 2807, 2876][j],
      y = [10101, 10392, 10687][j];
    b.box('carbon', 0, y, z, 249, 275, 81, 0, 0.131, 0, 'armour');
    for (const s of S)
      b.box(j === 1 ? 'soot' : 'iron', s * 63, y, z - 56, 115, 248, 41, 0, 0.131, 0, 'armour');
    b.box('mid', 0, y + 126, z - 34, 232, 13, 95, 0, 0.131);
  }
  b.panel('iron', 0, 10856, 3043, 261, 95, 307);
  b.box('zinc', 0, 10908, 3036, 217, 18, 231);
  b.panel('steel', 0, 10952, 3223, 246, 91, 153);
  b.box('carbon', 0, 10990, 3225, 188, 19, 119, 0, 0, 0, 'vents');
  repeatRadial(layers[7], b.finish(), 'Refractory cassette', 0, 0, 64);
  const strut = new Forge('Nozzle service spine');
  for (const s of S) {
    strut.beam('iron', [s * 312, 9380, 4441], [s * 269, 10406, 3738], 114, 123, 'armour');
    strut.beam('zinc', [s * 312, 9472, 4462], [s * 266, 10457, 3780], 36, 51);
    strut.box('graphite', s * 339, 9449, 4536, 85, 807, 137, 0, -0.21);
    strut.box('mid', s * 317, 10744, 3492, 104, 367, 187, 0, -0.24);
  }
  strut.block('steel', 0, 9255, 4571, 621, 334, 274, 67, 'armour');
  strut.box('iron', 0, 9258, 4712, 519, 243, 53, 0, 0, 0, 'vents');
  for (let k = -3; k <= 3; k++) strut.panel('smoke', k * 69, 9257, 4752, 23, 244, 64);
  gallery(strut, 0, 9070, 4769, 876, 337);
  strut.box('white', 0, 9458, 4652, 375, 32, 41, 0, 0, 0, 'windows');
  strut.panel('steel', 0, 10569, 3753, 500, 243, 213, 0, -0.55);
  strut.box('carbon', 0, 10580, 3879, 406, 196, 64, 0, -0.55, 0, 'vents');
  for (let k = 0; k < 4; k++) strut.box('mid', 0, 10495 + k * 54, 3943 - k * 35, 428, 20, 85, 0, -0.47);
  strut.box('mid', 0, 10848, 3533, 478, 206, 212, 0, -0.44, 0, 'armour');
  strut.box('graphite', 0, 10936, 3487, 441, 64, 153);
  strut.box('zinc', 0, 10888, 3646, 363, 21, 56, 0, 0, 0, 'windows');
  repeatRadial(layers[7], strut.finish(), 'Tower access', 0, 0, 16);
}

export function plant() {
  field();
  supports();
  feedWorks();
  towers();
  throat();
}
