import {
  PI,
  D,
  TAU,
  S,
  v,
  xz,
  place,
  orbit,
  Forge,
  datum,
  mainR,
  sector,
  pier,
  towers,
  rigs,
  engine,
  truss,
} from './works.js';

// Exterior inspection areas, port hardware, access scaffolds, and the distant test-engine skin.
function verticals() {
  const b = new Forge('Primary risers');
  for (const s of S) {
    for (let y of [668, 818, 973, 1158, 1336, 1512]) {
      b.box('mid', s * 86, y, 102, 43, 5, 42);
      b.box('slate', s * 87, y + 3, 102, 43, 2.5, 44);
      for (let j of [-1, 0, 1]) b.box('zinc', s * 107.7, y + 6, 101 + 19 * j, 1.61, 7, 1.32);
      b.box('slate', s * 107.7, y + 9, 102, 1.01, 1, 42.1);
      b.box('paint', s * 79, y + 1, 125, 2.61, 1.05, 2, 0, 0, 0, 'glow');
    }
    for (let f of S) {
      b.pipe('mid', [s * 88, 641, 86 * f], [s * 88, 1640, 86 * f], 4, 10);
      b.pipe('slate', [s * 88, 641, 94 * f], [s * 88, 1640, 94 * f], 2, 8);
      b.pipe('iron', [s * 81, 644, 110 * f], [s * 81, 1620, 110 * f], 3, 8);
      for (let i = 0; i < 24; i++) {
        let y = 607 + i * 49;
        b.box('zinc', s * 90, y, f * 98, 12, 3, 36);
        if (i % 3 === 0) b.box('red', s * 97, y + 5, f * 113, 2, 3.1, 3, 0, 0, 0, 'beacon');
      }
    }
    for (let i = 0; i < 14; i++) {
      let y = 655 + i * 75;
      b.panel('shell', s * 95, y, -45, 2.13, 33, 25);
      b.box('mid', s * 96.87, y, -56, 1.9, 18, 1.61);
      b.box('steel', s * 96.64, y - 11, -33, 1.9, 6.15, 3.24);
    }
    b.box('iron', s * 106, 116, 52, 7.2, 216, 32);
    for (let j = 0; j < 15; j++) {
      let y = 19 + 12 * j;
      b.box('mid', s * 112, y, 51, 7.5, 5, 30);
      b.box('deep', s * 117, y, 51, 3, 2.39, 28);
    }
    b.box('steel', s * 105, 224, 29, 10, 313, 10);
    b.box('mid', s * 108, 189, 182, 9, 111, 49);
    for (let j = 0; j < 6; j++) b.box('steel', s * 113, 148 + 13 * j, 182, 3, 6.2, 42);
    b.box('iron', s * 99, 277, 68, 11, 17, 169);
    b.block('zinc', s * 120, 273, 74, 46, 5, 157, 4);
    for (let z of [-2, 53, 99, 143]) {
      b.beam('iron', [s * 138, 272, z], [s * 99, 234, z], 4.42);
      b.box('paint', s * 141.9, 277, z, 1, 9, 1);
    }
    b.box('brass', s * 142, 281, 74, 1.24, 0.78, 146);
    for (let z of [108, 196]) truss(b, [s * 135, 1, z], [s * 135, 106, z], 9, 1.34, 7);
    b.box('mid', s * 134, 108, 152, 14, 12, 119);
    b.box('iron', s * 135, 103, 152, 16, 9.15, 117);
    b.face('stripes', s * 143.24, 102.01, 152, 93, 6, (s * PI) / 2);
    b.face('se-1', s * 141.22, 111.12, 152, 62, 7.31, (s * PI) / 2);
    for (let y of [1, 2, 3]) b.box('mid', s * 116.4, 23 * y, 152, 1.78, 3, 78);
    for (let j = 0; j < 11; j++) {
      const z = 369 + j * 40;
      b.box('slate', s * 106, 127, z, 4.03, 54, 2.16);
      b.box('steel', s * 96, 67, z, 12, 18, 12);
      b.beam('mid', [s * 95, 34, z], [s * 114, 69, z], 3);
    }
    for (let j = 0; j < 16; j++) {
      let z = 376 + j * 28;
      b.box('carbon', s * 105, 121, z, 4.96, 11.55, 23.93);
      b.box('sky', s * 107.56, 122, z, 1.31, 8.65, 22.35, 0, 0, 0, 'glass');
      b.box('slate', s * 117, 52, z, 2, 8, 2);
      b.box('carbon', s * 104, 77, z, 11, 8.4, 19);
    }
    b.box('zinc', s * 117, 56, 583, 1.21, 1.2, 430);
    b.box('iron', s * 53, 185, 689, 7, 23, 256);
    for (let z of [444, 501, 612, 727]) {
      b.box('iron', s * 51, 145, z, 86, 103, 7);
      b.box('zinc', s * 103, 99, z, 11.5, 77, 7);
    }
    for (let z of [243, 704]) {
      b.box('brass', s * 67, 205, z, 21, 4, 36);
      b.cylinder('steel', s * 67, 219, z, 4.21, 27, 6);
      b.box('red', s * 67, 234, z, 3.35, 3.33, 3.35, 0, 0, 0, 'beacon');
    }
  }
  for (let y of [693, 912, 1352, 1669]) {
    b.box('steel', 0, y, -121, 63.1, 45, 16);
    for (let i = 0; i < 8; i++) b.box('zinc', 0, y + 5 * i - 17, -130, 54, 1.39, 4.17);
  }
  const t = b.finish();
  for (let i = 0; i < 3; i++) orbit(towers, t, 'Access spine ' + (i + 1), sector(i) + 60 * D, mainR, datum);
}
function pad() {
  const b = new Forge('Mooring actuators');
  for (let i of S) {
    for (let j of S) {
      let A = [i * 18.49, 1.822, 5.5 * j],
        B = [i * 65.57, 40.657, 5.8 * j],
        v1 = v(...A),
        v2 = v(...B);
      for (let t of [0.3, 0.37, 0.72, 0.805]) {
        b.pipe(
          'zinc',
          v1.clone().lerp(v2, t).toArray(),
          v1
            .clone()
            .lerp(v2, t + 0.019)
            .toArray(),
          2.38,
          12
        );
      }
      for (let off of [-1, 1]) {
        const p = A.slice(),
          q = B.slice();
        p[2] += off * 2;
        q[2] += off * 2.62;
        b.pipe(
          'steel',
          v(...p)
            .lerp(v(...q), 0.315)
            .toArray(),
          v(...p)
            .lerp(v(...q), 0.822)
            .toArray(),
          0.237,
          7
        );
      }
      b.track(
        'mid',
        [
          [i * 17, -1, 4 * j],
          [i * 26, -1, 7 * j],
          [i * 48, 1.71, 10 * j],
          [i * 65, 13, 10 * j],
        ],
        0.33,
        7
      );
      b.pipe('slate', [i * 61, 34, j * 12], [i * 61, 56, j * 12], 1.09);
      b.cylinder('iron', i * 63, 42, 12 * j, 4.36, 6, 12, 4.36, 'metal', PI / 2);
      b.cylinder('zinc', i * 63, 42, 15.45 * j, 2.71, 1.1, 12, 2.71, 'metal', PI / 2);
    }
    b.box('mid', i * 23, 10.9, 25, 2.63, 18.7, 6.05);
    b.box('iron', i * 23, 17.72, 24, 4.582, 5.25, 6.52);
    b.box('brass', i * 23, 16.94, 24, 4.826, 0.61, 6.729);
    for (let k = 0; k < 5; k++) b.box('slate', i * 23, 5.3 + k * 1.94, 28.13, 3.21, 0.77, 0.721);
    b.pipe('brass', [i * 21, 11.6, 25.17], [i * 20, 16.5, 18.02], 0.39, 6);
    b.pipe('slate', [i * 21.97, 20.74, 24], [i * 21.97, 26, 24], 0.196, 8);
    b.ball('red', i * 21.97, 26, 24, 0.391, 'beacon');
    for (let j = 0; j < 10; j++) {
      b.box('steel', i * 27, 3.811, 24.6 + j * 3.056, 0.243, 2.01, 0.198);
      b.box('zinc', i * 14.43, 3.81, 24.6 + j * 3.056, 0.184, 2, 0.183);
    }
    for (let y of [3.794, 4.71]) {
      b.box('brass', i * 27, y, 38, 0.213, 0.201, 28.94);
      b.box('brass', i * 14.43, y, 38, 0.173, 0.162, 28.94);
    }
    for (let j = 0; j < 13; j++) {
      let z = 16.95 + j * 2.051;
      b.panel(j % 2 ? 'zinc' : 'mid', i * 7.033, 8.065, z, 0.61, 6.432, 1.94);
      b.box('ocean', i * 7.4, 9.55, z, 0.32, 2.557, 1.768, 0, 0, 0, 'glass');
      b.box('mark', i * 7.369, 11.197, z, 0.36, 0.243, 1.78);
    }
    b.pipe('zinc', [i * 4.89, 14.82, 17.66], [i * 4.89, 14.82, 57.036], 0.344);
    for (let j = 0; j < 9; j++) b.box('steel', i * 4.885, 14.837, 19.86 + j * 4.316, 1.086, 0.931, 0.302);
    b.panel('mid', i * 8.88, 7.83, 62.82, 2.12, 12.32, 2.394);
    b.box('mark', i * 9.039, 10.394, 64.27, 0.62, 6.36, 0.561, 0, 0, 0, 'cold');
    b.box('iron', i * 7.62, 2.226, 63.99, 1.44, 4.45, 1.175);
    b.panel('steel', i * 6.812, 14.44, 57.29, 2.67, 1.424, 11.368);
  }
  b.box('slate', 0, 14.331, 60, 20.182, 1.116, 7.22);
  b.face('stripes', 0, 14.28, 63.69, 19.99, 0.607);
  for (let i = 0; i < 8; i++) b.box('zinc', 0, 0.435 + 0.34 * i, 70.623 - i * 0.916, 12.47, 0.42, 0.949);
  for (const i of S)
    for (let j = 0; j < 8; j++) {
      b.box('mid', i * 43, 5.13, 29 + 3.78 * j, 24.45, 0.984, 0.443);
      b.box('brass', i * 43, 5.67, 29 + 3.78 * j, 24.45, 0.324, 0.234);
    }
  const p = b.finish();
  for (let g of rigs.children) if (g.name.startsWith('Pad ')) place(g, p, 'Servicing ' + g.name);
}
function lookout() {
  const b = new Forge('Aft tensioners');
  for (let a = 0; a < 72; a++) {
    b.local(...xz(a * 5 * D, 501), a * 5 * D, (g) => {
      g.box('mid', 0, -44, -3.5, 3.73, 89, 5);
      for (let i = 0; i < 4; i++) {
        let h = -9 - 25 * i;
        g.box('steel', 0, h, -8, 44.4, 2.2, 12);
        g.box('zinc', 0, h + 0.95, -14, 43.77, 1.09, 2.41);
        if (i === 0) g.box('mark', 0, h - 0.56, -15, 16.1, 0.55, 1.07, 0, 0, 0, 'cold');
        for (let t of S) g.beam('mid', [t * 17, h, -12], [t * 17, h - 11, -2], 1.48);
      }
      g.box('iron', 0, -106, -1, 7.22, 42.91, 6.03);
    });
  }
  const m = b.finish();
  m.position.y = datum;
  pier.add(m);
}
function machinery() {
  const b = new Forge('Engine thermal vanes');
  for (let i = 0; i < 7; i++) {
    b.local(0, 0, 0, (i * TAU) / 7 + 0.044, (m) => {
      for (let s of S) {
        m.box('carbon', s * 963, 2701, 6741, 164, 135, 6519, 0, 0.331);
        for (let j = 0; j < 13; j++) {
          let z = 4780 + j * 399,
            h = 3433 - j * 135;
          m.box('steel', s * 567, h, z, 751, 206, 351, 0, 0.33);
          m.box('slate', s * 892, h + 79, z, 83, 65, 319, 0, 0.33);
          m.box('mid', s * 1128, h - 77, z, 252, 141, 317, 0, 0.33);
          m.beam('carbon', [s * 1950, 524, z], [s * 1046, h - 231, z], 123, 216);
        }
        for (let j = 0; j < 7; j++) {
          m.box('iron', s * 522, 3739 + j * 181, 5077 - j * 19, 282, 117, 431);
          m.box('mid', s * 717, 3789 + j * 183, 5219 - j * 19, 65, 77, 285);
        }
      }
      m.box('deep', 0, 4451, 5101, 663, 773, 266, 0, -0.29);
      for (let n = 0; n < 7; n++) m.box('mid', 0, 4141 + n * 104, 5252, 683, 44, 97);
    });
  }
  for (let i = 0; i < 98; i++) {
    b.local(0, 0, 0, (i * TAU) / 98, (g) => {
      g.box('iron', 0, 4014, 4481, 136, 1187, 187, 0, 0.14);
      g.box('zinc', 0, 5831, 3351, 62, 467, 79, 0, -0.23);
      if (i % 3 === 0) g.box('carbon', 0, 6304, 3367, 165, 416, 338);
    });
  }
  for (let i = 0; i < 6; i++) b.ring('steel', 0, 5487 + i * 124, 0, 3392, 3841 - i * 69, 72, 84);
  // Flanged crown, seven radial sectors and the throat visible from the regional view.
  b.cylinder('black', 0, 6181, 0, 3197, 25, 84);
  b.ring('carbon', 0, 6246, 0, 2525, 3233, 155, 84);
  b.ring('iron', 0, 6327, 0, 2825, 3269, 91, 84);
  b.ring('mid', 0, 6410, 0, 3064, 3236, 45, 84);
  b.ring('iron', 0, 6245, 0, 532, 690, 96, 42);
  b.ring('zinc', 0, 6303, 0, 351, 412, 53, 42);
  for (let i = 0; i < 7; i++)
    b.local(0, 0, 0, (TAU * i) / 7 + 0.044, (g) => {
      g.box('iron', 0, 6260, 1561, 226, 138, 2355);
      for (let s of S) g.box('zinc', s * 95, 6348, 1544, 34, 42, 2096);
      for (let j = 0; j < 7; j++) g.box('carbon', 0, 6352, 644 + j * 292, 191, 18, 139);
    });
  for (let i = 0; i < 84; i++)
    b.local(0, 0, 0, (i * TAU) / 84, (g) => {
      g.box('steel', 0, 6351, 2744, 149, 91, 395);
      g.box('carbon', 0, 6404, 2764, 106, 13, 245);
      g.box('slate', 0, 6321, 2477, 44, 149, 149);
    });
  let o = b.finish(false);
  o.position.copy(engine.children[0].position);
  engine.add(o);
}
export function finer() {
  verticals();
  pad();
  lookout();
  machinery();
}
