import {
  T,
  PI,
  D,
  TAU,
  S,
  v,
  xz,
  random,
  map,
  grain,
  newMat,
  orbit,
  Forge,
  datum,
  mainR,
  front,
  sector,
  pier,
  towers,
} from './works.js';

function paintDeck() {
  const tx = map(
    4096,
    4096,
    (c, W, H) => {
      c.fillStyle = '#4b5256';
      c.fillRect(0, 0, W, H);
      for (let j = 0; j < 128; j++)
        for (let i = 0; i < 128; i++) {
          const v = 77 + Math.floor(random() * 10);
          c.fillStyle = 'rgb(' + v + ',' + (v + 7) + ',' + (v + 10) + ')';
          c.fillRect(i * 32, j * 32, 31.5, 31.5);
        }
      c.translate(W / 2, H / 2);
      c.scale(W / 2520, H / 2520);
      const circle = (r, w, color, dash = []) => {
        c.strokeStyle = color;
        c.lineWidth = w;
        c.setLineDash(dash);
        c.beginPath();
        c.arc(0, 0, r, 0, TAU);
        c.stroke();
        c.setLineDash([]);
      };
      circle(1103, 127, '#363e45');
      circle(883, 62, '#373d44');
      circle(533, 43, '#30363b');
      circle(1235, 28, '#242a31');
      for (let r of [551, 692, 837, 850, 884, 915, 1037, 1103, 1169, 1226]) circle(r, 1.25, '#b1b5b3');
      for (let r of [847, 918, 1032, 1173, 1217]) circle(r, 2, '#be8b48');
      for (let r of [866, 901, 1071, 1135, 1203]) circle(r, 1.17, '#b7bec1', [9, 9]);
      for (let j = 0; j < 180; j++) {
        c.save();
        c.rotate(j * 2 * D);
        c.fillStyle = '#b9b8b2';
        c.fillRect(-0.7, 1217, 1.4, 16);
        if (j % 2 === 0) c.fillRect(-0.6, 925, 1.2, 11);
        if (j % 5 === 0) {
          c.fillStyle = '#64686a';
          c.fillRect(-2, 940, 4, 81);
        }
        c.restore();
      }
      for (let s = 0; s < 3; s++) {
        let a = sector(s);
        c.save();
        c.rotate(-a);
        for (let i of [-1, 0, 1]) {
          c.save();
          c.rotate(-i * 23 * D);
          c.fillStyle = '#343b43';
          c.fillRect(-51, 504, 102, 690);
          c.fillStyle = '#454e54';
          c.fillRect(-46, 535, 92, 594);
          for (let x of [-46, -38, -4, 4, 38, 46]) {
            c.fillStyle = Math.abs(x) === 46 ? '#d39849' : '#bbbec0';
            c.fillRect(x, 515, 1.18, 677);
          }
          for (let x of [-21, 21]) {
            c.fillStyle = '#d7d5c8';
            for (let z = 558; z < 1100; z += 20) c.fillRect(x, z, 1, 8);
          }
          for (let x of [-128, 55]) {
            c.strokeStyle = '#ccd0c9';
            c.lineWidth = 1.06;
            c.strokeRect(x, 652, 72, 147);
            c.fillStyle = '#373d42';
            c.fillRect(x + 2, 653, 68, 145);
            c.fillStyle = '#c4c6bf';
            for (let j = 0; j < 12; j++) c.fillRect(x, 657 + j * 12, 37, 0.88);
          }
          c.font = 'bold 36px Arial';
          c.fillStyle = '#d3cfbd';
          c.textAlign = 'center';
          c.fillText('0' + (3 * s + i + 2), 0, 985);
          c.restore();
        }
        c.restore();
      }
      grain(c, W, H, 13);
    },
    false
  );
  const material = newMat('Launch Deck', { map: tx, metalness: 0.135, roughness: 0.87, vertexColors: false });
  const plate = new T.Mesh(new T.RingGeometry(509.8, 1260, 288).rotateX(-PI / 2), material);
  plate.receiveShadow = true;
  plate.name = 'Vehicle lanes';
  plate.position.y = datum;
  pier.add(plate);
}
export function foundation() {
  const b = new Forge('Annular platform');
  b.ring('carbon', 0, datum - 10, 0, 510, 1258, 19, 240, 0, TAU, 'plate');
  b.ring('iron', 0, datum - 52, 0, 512, 1189, 81, 192, 0, TAU, 'plate');
  b.ring('steel', 0, datum - 42, 0, 502, 526, 83, 192, 0, TAU, 'plate');
  b.ring('slate', 0, datum - 6.5, 0, 1244, 1264, 12, 232);
  b.ring('steel', 0, datum - 87, 0, 1142, 1252, 12, 226);
  b.ring('deep', 0, 69, 0, 540, 590, 120, 144);
  for (let i = 0; i < 180; i++) {
    let ang = i * 2 * D;
    b.local(...xz(ang, 0), ang, (g) => {
      for (let x of [-17, 17]) {
        g.beam('zinc', [x, datum - 13, 1252], [0, datum - 81, 1243], 2.8, 3.65);
        g.beam('steel', [x, datum - 23, 1240], [x, datum - 65, 1191], 2.9);
      }
      g.box('steel', 0, datum - 44, 1252, 3, 73, 5);
      if (i % 2 === 0) {
        g.box('slate', 0, datum - 13, 1264, 12, 3, 4);
        g.box('snow', 0, datum - 12, 1266, 7, 1, 1, 0, 0, 0, 'glow');
      }
      g.box('iron', 0, datum - 6, 506, 12, 6.5, 22);
      if (i % 5 === 0) {
        g.block('iron', 0, 46, 1093, 94, 136, 137, 12);
        g.block('carbon', 0, 15, 1093, 99, 42, 146, 10);
        g.block('zinc', 0, 36, 1093, 96, 4.9, 140, 11);
      }
    });
  }
  for (let i = 0; i < 18; i++) {
    let a = front + 10 * D + 20 * i * D;
    b.local(...xz(a, 1233), a, (g) => {
      g.block('carbon', 0, 44, 0, 92, 136, 98, 15);
      g.block('mid', 0, 56, 0, 82, 141, 117, 12);
      g.block('zinc', 0, 31, 0, 87, 4, 118, 12);
      g.block('iron', 0, 116, 0, 117, 53, 140, 10);
      g.block('slate', 0, 148, 0, 124, 5, 153, 8);
      for (let x of [-32, 32]) g.box('steel', x, 60, 59, 13, 111, 9);
      g.box('paint', 0, 140, 76, 99, 2.3, 3);
      g.box('carbon', 0, 126, 70, 64, 22, 7);
    });
  }
  for (let i = 0; i < 90; i++) {
    const a = i * 4 * D;
    b.local(...xz(a, 0), a, (g) => {
      for (let r of [852, 1036, 1172, 1222, 1256]) {
        g.box('slate', 0, datum + 0.41, r, 5, 0.5, 1.23);
        g.box(
          r === 1222 ? 'paint' : 'ivory',
          0,
          datum + 0.76,
          r,
          2,
          0.27,
          0.74,
          0,
          0,
          0,
          r === 1222 ? 'glow' : 'cold'
        );
      }
    });
  }
  const base = b.finish();
  pier.add(base);
  paintDeck();
}
function spike() {
  const b = new Forge('Tether mast');
  // Four service stacks surround the shaft. Recessed steel trusses face the central shaft and sea.
  b.block('carbon', 0, 1091, 0, 162, 1482, 165, 14);
  b.block('iron', 0, 275, 0, 183, 542, 202, 20);
  for (let s of S) {
    b.box('deep', 0, 1160, s * 87, 111, 1300, 37);
    b.panel('steel', 0, 1165, s * 103, 67, 1245, 11);
    for (let f of S) {
      b.box('steel', s * 69, 1075, f * 81, 21, 1431, 40);
      b.box('zinc', s * 73, 1119, f * 100, 5, 1374, 5);
      b.box('black', s * 56, 1163, f * 102, 9, 1242, 12);
      b.box('slate', s * 47, 1178, f * 105, 4.5, 1295, 4);
      b.pipe('iron', [s * 35, 515, f * 106], [s * 35, 1783, f * 106], 5, 10);
      b.pipe('mid', [s * 25, 521, f * 108], [s * 25, 1771, f * 108], 2.2, 8);
    }
    for (let i = 0; i < 18; i++) {
      let y = 579 + i * 66;
      b.box('iron', 0, y, s * 117, 131, 7, 27);
      b.box('mid', 0, y + 4, s * 121, 100, 3.8, 26);
      b.box('steel', 0, y + 36, s * 110, 29, 51, 9);
      for (let x of [-56, 56]) b.beam('mid', [x, y, s * 122], [0, y + 63, s * 122], 5, 6);
      if (i % 3 === 0) b.box('ivory', 0, y + 5, s * 134, 63, 1.9, 1.97, 0, 0, 0, 'cold');
    }
    b.panel('snow', s * 85, 1150, -6, 15, 1276, 137);
    for (let i = 0; i < 7; i++) {
      let y = 617 + i * 178;
      b.panel(i % 3 ? 'snow' : 'ivory', s * 93, y, -6, 5, 175, 134);
      for (let z of [-67, 62]) b.box('slate', s * 96, y, z, 3.5, 176, 1.93);
      for (let f of S) b.box('iron', s * 95.8, y + 82, f * 61, 1.7, 8.12, 5.3);
    }
    b.box('deep', s * 78, 1076, 85, 36, 1123, 44);
    for (let i = 0; i < 21; i++) {
      const y = 550 + i * 52;
      b.beam('mid', [s * 78, y, 105], [s * 93, y + 51, 63], 4.1);
      b.beam('zinc', [s * 94, y, 103], [s * 94, y + 51, 65], 2.71);
      b.box('steel', s * 92, y, 85, 10, 3.62, 49);
    }
    b.panel('steel', s * 88, 1674, 50, 12, 316, 62);
    for (let z of [-34, -7, 41]) b.pipe('zinc', [s * 101, 1572, z], [s * 101, 1827, z], 2.7);
    for (let y of [580, 1110, 1463, 1574, 1736, 1828]) {
      b.box('carbon', s * 94, y, 2, 52, 9, 127);
      b.box('slate', s * 95, y + 5, 3, 56, 3, 135);
      b.box('red', s * 125, y + 9, 63, 4, 2, 4, 0, 0, 0, 'beacon');
      for (let z of [-50, 48]) b.beam('iron', [s * 86, y - 39, z], [s * 116, y, z], 5, 4);
    }
    // Outer knee, three-sided taper between the enclosed corridor and the tower.
    b.loft(
      'snow',
      [
        [
          0,
          [
            [-102, -105],
            [-50, -105],
            [-50, 308],
            [-102, 308],
          ],
        ],
        [
          160,
          [
            [-102, -105],
            [-50, -105],
            [-50, 302],
            [-102, 302],
          ],
        ],
        [
          560,
          [
            [-96, -90],
            [-67, -90],
            [-67, 103],
            [-96, 103],
          ],
        ],
      ].map(([y, P]) => [y, s > 0 ? P : P.map(([x, z]) => [-x, z]).reverse()])
    );
    b.panel('slate', s * 102, 109, 42, 8, 211, 73);
    b.box('carbon', s * 105, 65, 152, 12, 130, 99);
    b.box('black', s * 111, 50, 152, 4, 100, 81);
    b.box('ivory', s * 115, 106, 152, 7.3, 10, 96);
    for (let f of S) b.box('zinc', s * 113, 56, 152 + f * 49, 14, 112, 10);
    for (let j = 0; j < 4; j++) {
      const z = 77 + j * 15;
      b.track(
        j % 2 ? 'slate' : 'iron',
        [
          [s * 116, 0, z],
          [s * 116, 91, z],
          [s * 110, 143, z - 59],
          [s * 107, 241, z - 59],
        ],
        4.73
      );
    }
    b.beam('zinc', [s * 103, 161, 300], [s * 98, 545, 105], 9, 10);
    b.beam('iron', [s * 63, 156, 292], [s * 65, 551, 114], 19, 23);
    for (let i = 0; i < 8; i++) b.box('slate', s * 103, 205 + i * 41, 111 - i * 9, 2, 1.3, 253 - i * 20);
  }
  b.panel('carbon', 0, 357, 201, 135, 452, 66, 0, -0.463);
  for (let i = 0; i < 22; i++) {
    let y = 161 + i * 17.8;
    b.box('steel', 0, y, 342 - (y - 161) * 0.49, 105, 7, 13, 0, -0.46);
    for (let s of S) b.box('iron', s * 42, y, 345 - (y - 161) * 0.49, 11, 18, 14, 0, -0.46);
  }
  for (let i of [0, 1]) {
    b.block('carbon', 0, 568 + i * 14, 37, 251, 14, 238, 28);
    b.block('shell', 0, 575 + i * 14, 33, 255, 4, 244, 27);
  }
  b.block('iron', 0, 1780, 0, 189, 91, 216, 19);
  for (let s of S) {
    for (let i = 0; i < 13; i++) b.box('zinc', -59 + i * 9.82, 1768, s * 112, 4.6, 85, 10.1);
    b.box('ivory', 0, 1811, s * 119, 157, 7, 16);
    b.box('steel', s * 96, 1787, 0, 17, 58, 176);
  }
  for (let h of [1825, 1841]) {
    b.block('carbon', 0, h, -32, 249, 15, 326, 28);
    b.block('shell', 0, h + 7, -32, 253, 2, 331, 29);
  }
  for (let s of S) {
    for (let z of [-165, 107]) {
      b.box('zinc', s * 97, 1855, z, 51, 15, 46);
      b.box('red', s * 119, 1868, z, 4.8, 5, 5, 0, 0, 0, 'beacon');
      b.pipe('shell', [s * 105, 1856, z], [s * 105, 1892, z], 1.32);
    }
    b.beam('slate', [s * 86, 1754, -62], [s * 86, 1822, -182], 12);
  }
  for (let x of [-68, 0, 68]) {
    b.cylinder('iron', x, 1858, 9, 31, 18, 12, 25);
    b.cylinder('shell', x, 1875, 9, 23, 22, 12, 17);
    b.cylinder('carbon', x, 1888, 9, 19, 9, 18);
    b.cylinder('iron', x, 3155, 9, 12, 2540, 12);
    // Three through-tethers continue from these collars to the orbital truss.
    b.cylinder('carbon', x, 4350, 9, 7.4, 750, 12);
    for (let y of [1901, 1969, 2316, 2440, 3100, 3920, 4350]) {
      b.cylinder('steel', x, y, 9, 16, 13, 12);
      b.cylinder('slate', x, y + 8, 9, 14, 2.11, 12);
    }
  }
  for (let y of [2316, 3100, 3920]) {
    b.block('steel', 0, y, -43, 204, 16, 165, 16);
    b.box('zinc', 0, y + 8, -89, 208, 6, 79);
    b.box('iron', 0, y, -153, 59, 14, 135);
    for (let s of S) b.beam('zinc', [s * 64, y + 117, 0], [s * 67, y, -106], 7);
  }
  // Enclosed logistics spine
  b.block('steel', 0, 58, 564, 182, 129, 535, 18);
  b.block('carbon', 0, 143, 554, 198, 25, 571, 17);
  for (let s of S) {
    b.panel('ivory', s * 94, 116, 562, 20, 89, 512);
    b.panel('snow', s * 69, 175, 562, 76, 11, 495, 0, 0, -s * 0.499);
    b.panel('iron', s * 103, 73, 581, 8.2, 28, 387);
    for (let j = 0; j < 23; j++) {
      b.box('deep', s * 105, 131, 378 + j * 16, 5, 14, 14);
      b.box('zinc', s * 106, 80, 378 + j * 16, 7, 4, 15);
    }
    b.box('mid', s * 89, 27, 574, 31, 49, 513);
    b.box('ivory', s * 114, 49, 584, 33, 7, 368);
    b.box('zinc', s * 75, 160, 801, 27, 22, 190);
    b.face('cargo', s * 105.6, 96, 584, 141, 15, (s * PI) / 2);
  }
  b.panel('snow', 0, 192, 566, 103, 14, 496);
  for (let z of [372, 428, 594, 661, 731]) b.panel('iron', 0, 199, z, 72, 5, 32);
  b.box('black', 0, 42, 833, 138, 91, 23);
  for (let i of S) b.box('shell', 74 * i, 65, 842, 12, 129, 33);
  b.box('ivory', 0, 121, 845, 172, 16, 45);
  b.box('iron', 0, 153, 828, 179, 48, 39);
  b.face('se-1', 0, 152, 848.1, 118, 27);
  for (let z of [202, 329]) {
    b.block('iron', 0, 143, z, 201, 79, 60, 12);
    b.cylinder('zinc', 0, 152, z, 33, 175, 16, 33, 'metal', 0, PI / 2);
  }
  for (let s of S)
    for (let dx of [0, 16]) {
      b.pipe('mid', [s * (54 + dx), 149, 320], [s * (54 + dx), 219, 243], 7);
      b.pipe('steel', [s * (54 + dx), 160, 312], [s * (54 + dx), 196, 267], 10);
    }
  return b.finish();
}
export function mainTowers() {
  const spine = spike(),
    c = new Forge('Ring connections');
  for (let y of [571, 1601, 1653]) {
    let big = y === 571,
      r = big ? 614 : 565,
      t = big ? 64 : 8;
    c.ring('steel', 0, y, 0, r - t, r + t, big ? 49 : 6, 156);
    c.ring(big ? 'shell' : 'slate', 0, y + (big ? 26 : 4), 0, r - t - 3, r + t + 3, big ? 6 : 2, 156);
    if (big) for (let h of [-21, -9, 4, 16]) c.ring('zinc', 0, y + h, 0, r + t, r + t + 8, 4, 144);
  }
  for (let i = 0; i < 144; i++) {
    let a = i * 2.5 * D;
    c.local(...xz(a, 0), a, (g) => {
      g.box('mid', 0, 572, 682, 4.5, 68, 22);
      if (i % 4 === 0) {
        g.block('ivory', 0, 606, 614, 55, 7, 81, 6);
        g.box('red', 0, 613, 681, 4, 3.1, 4, 0, 0, 0, 'beacon');
      }
      g.beam('steel', [-12, 1601, 565], [12, 1653, 565], 2.5);
      if (i % 2 === 0) g.box('iron', 12, 1627, 565, 1.9, 52, 4);
    });
  }
  const ring = c.finish();
  ring.position.y = datum;
  towers.add(ring);
  for (let i = 0; i < 3; i++) {
    let a = sector(i) + 60 * D;
    const g = orbit(towers, spine, 'Anchor ' + (i + 1), a, mainR, datum);
    const b = new Forge('Stay rigging');
    for (let s of S) {
      for (let j of [-1, 0, 1]) {
        const x = s * (57 + j * 14),
          z = 1924 + j * 32;
        b.pipe('carbon', [x, 1545 + j * 32, 103], [x * 1.53, 24, z], 2.45, 8);
        b.pipe('steel', [x * 1.53, 24, z], [x * 1.426, 157, z - 163], 4.73, 8);
        b.pipe('iron', [x, 562, 137], [x * 1.095, 199, 711], 3.59);
        b.pipe('carbon', [x, 573, 149], [s * (464 + j * 48), 28, 863], 2.29);
        b.pipe('slate', [x, 563, 145], [x * 1.01, 531, 197], 8);
        b.box('zinc', x, 552, 142, 17, 20, 31);
      }
      b.beam('iron', [s * 60, 386, 427], [s * 45, 215, 316], 4.1);
      for (let j of [-1, 0, 1]) {
        let z = 1913 + j * 32;
        b.block('iron', s * (57 + j * 14) * 1.53, 19, z, 28, 33, 51, 4);
      }
      for (let y of [0, 1, 2]) {
        b.block('iron', s * (464 + (y - 1) * 48), 17, 863, 39, 37, 65, 7);
      }
    }
    g.add(b.finish());
  }
}
