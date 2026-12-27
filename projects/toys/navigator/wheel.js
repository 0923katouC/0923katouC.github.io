import {
  T,
  PI,
  D,
  TAU,
  S,
  v,
  xz,
  mix,
  orbit,
  Forge,
  serial,
  unit,
  use,
  polar,
  repeat,
  hoop,
  arc,
  boltRing,
  pipeArc,
  along,
  rib,
  beamGrid,
} from '../model-kit/orbit-core.js';

// Wheel mid-plane is local Y=0, bow points along +Y. Angular origin is +Z.
export function wheel(rotor) {
  const rim = unit(rotor, 'N01', '外缘桁架', '双层环轨、径向隔框和交叉拉杆。沿周向分成 48 跨。', [0, 212, 0]);
  const belt = unit(
    rotor,
    'N02',
    '外环舱段',
    '分段舱壳、对接框、加强肋、外露机柜、窗带和环向管路。',
    [0, 102, 0]
  );
  const spokes = unit(
    rotor,
    'N03',
    '主辐臂与张索',
    '四条主桁梁呈十字交叉布置。其余载荷由扇形拉索网传向中环。',
    [0, 0, 0]
  );
  const hub = unit(
    rotor,
    'N04',
    '内环与轴承',
    '沿轴向错层布置的内环、环形管束和中心回转支承。',
    [0, -104, 0]
  );
  const shield = unit(
    rotor,
    'N05',
    '背面分瓣阵列',
    '从背面可以看到两道分区边界、倾斜面板和承力锥架。面板用途未在正视图上标明。',
    [0, -224, 0]
  );
  outerTruss(rim);
  habitat(belt);
  web(spokes);
  inner(hub);
  reverse(shield);
}
function outerTruss(p) {
  const b = new Forge('Circumferential chords');
  for (let s of S) {
    hoop(b, 'ivory', 403.72, s * 15.23, 2.56, 2.44, 240);
    hoop(b, 'slate', 399.9, s * 13.74, 1.22, 1.48, 240);
    hoop(b, 'shell', 358, s * 12.84, 2.39, 1.8, 192);
    hoop(b, 'iron', 361.77, s * 11.914, 2.18, 1.52, 192);
    hoop(b, 'zinc', 354.16, s * 11.64, 2.18, 1.51, 192);
  }
  hoop(b, 'platinum', 401.85, 19.274, 4.705, 1.352, 288, 'mirror');
  hoop(b, 'zinc', 403, 0, 1.3, 1.4, 240);
  hoop(b, 'steel', 358, 0, 3.12, 5.61, 192);
  use(p, b);
  const a = new Forge('Truss bay'),
    da = TAU / 48;
  for (let s of S) {
    const A = xz(0, 402.9, s * 15.17),
      B = xz(da, 403, s * 15.17),
      M = xz(da * 0.5, 358.5, s * 12.42);
    a.beam('shell', A, M, 1.66, 1.434);
    a.beam('slate', M, B, 1.69, 1.36);
    a.beam('zinc', xz(0, 358, s * 12.3), A, 1.407, 1.298);
    a.beam('steel', xz(0, 358, s * 12.3), xz(da, 403, s * 15.23), 0.89);
    a.beam('steel', A, xz(da, 358, s * 12.16), 0.921);
    a.beam('slate', A, xz(0, 358, -s * 12.3), 1.06);
    a.beam('ivory', A, xz(da, 403, -15.17 * s), 0.96);
    a.beam('mid', xz(0, 358, s * 12), xz(da / 2, 358, -12 * s), 1.156);
    a.beam('zinc', xz(da / 2, 358, -12 * s), xz(da, 358, 12 * s), 1.156);
    a.block('ivory', 0, 15.1 * s, 402.46, 4.833, 3.44, 4.475, 0.732, 'metal');
    a.box('iron', 0, s * 11.6, 365, 3.82, 2.64, 10.7);
    a.box('brass', 0, s * 11.66, 360.72, 4.1, 2.861, 1.615);
  }
  a.box('steel', 0, 0, 402.5, 2.566, 31.88, 2.63);
  a.box('zinc', 0, 17.48, 401.85, 3.77, 3.247, 3.42);
  a.box('iron', 0, 0, 357.2, 6, 27.41, 5.65);
  a.box('slate', 0, 0, 360.7, 4.1, 22, 1.43);
  for (let y of [-9.3, 0, 9.3]) a.box('titanium', 0, y, 363, 5.6, 1.39, 3.127);
  const proto = a.finish();
  repeat(48, (angle, i) => orbit(p, proto, 'Truss ' + serial(i + 1), angle, 0));
  const l = new Forge('Segment beacons');
  repeat(12, (angle, i) =>
    polar(l, angle, (g) => {
      for (let s of S) {
        g.box('iron', 0, s * 15.82, 400.1, 11.56, 2.628, 7.61);
        g.box('ivory', 0, s * 17.18, 401.3, 7.1, 1.893, 5.66);
        g.box('red', 0, s * 18.31, 398.18, 2, 1.31, 1.636, 0, 0, 0, 'beacon');
      }
      g.box('shell', 0, 0, 354, 12, 32.5, 12);
      for (let x of S) {
        g.box('iron', x * 4.2, 0, 360.9, 1.13, 28, 2.51);
        g.box('orange', x * 3.26, 0, 361, 0.87, 28, 2);
      }
    })
  );
  use(p, l);
}
function habitat(p) {
  let a = new Forge('Pressurized torus');
  for (let [k, r, y, w, h] of [
    ['carbon', 329.2, -0.34, 47.7, 19.72],
    ['iron', 346, 0, 10, 24.82],
    ['shell', 304, -1, 6, 24.4],
    ['zinc', 350, 0, 4.45, 24.08],
    ['platinum', 316.8, 0, 4.9, 25.17],
    ['black', 322, 11.2, 4, 2],
    ['carbon', 306, 0, 4, 21],
  ]) {
    // Leave open sectors through the pressure torus where the four decks retract.
    if (r < 340) {
      const gap = PI / 48;
      for (let j = 0; j < 4; j++) {
        let ai = (j * PI) / 2 + gap,
          ae = ((j + 1) * PI) / 2 - gap;
        let seg = (u, v) => arc(a, k, r, y, w, h, (u + v) / 2, v - u, Math.round(((v - u) * 96) / PI));
        if (r === 329.2 && j === 0) {
          seg(ai, PI / 8 - gap);
          seg(PI / 8 + gap, ae);
        } else seg(ai, ae);
      }
    } else hoop(a, k, r, y, w, h, 192);
  }
  for (let s of S)
    for (let r of [304.2, 310.1, 325.7, 329.2, 340.2, 349.65])
      hoop(a, r === 329.2 ? 'copper' : r === 340.2 ? 'iron' : 'zinc', r, s * 11.74, 1.143, 2.155, 192);
  use(p, a);
  const b = new Forge('Sector shell');
  const da = TAU / 48;
  arc(b, 'ivory', 310, 0.61, 13.95, 22.74, 0, da * 0.971, 4, 'plate');
  arc(b, 'iron', 332, 0.12, 25.11, 20.716, 0, da * 0.966, 4, 'plate');
  arc(b, 'slate', 346, -1, 8.8, 23.73, 0, da * 0.967, 4, 'plate');
  for (let s of S) {
    b.block('ivory', 0, -0.26, 353.35, 8.76, 25.977, 6.19, 1.42);
    b.block('iron', s * 14.522, 0.08, 354, 11.458, 15.386, 4.028, 0.621, 'metal');
    b.box('titanium', s * 14.523, 0, 356.49, 9.24, 8.04, 1.548);
    b.box('iron', s * 14.523, 0, 357.52, 9.41, 1.841, 1.46);
    for (let y of [-9.37, 9.37]) b.box('red', s * 3.59, y, 356.73, 1.215, 2.171, 1.21);
    b.box('ivory', s * 19.984, 0, 342.84, 1.238, 25.98, 22.72);
    b.box('mid', s * 20.361, 0, 330, 2.46, 22.79, 6.233);
    b.box('graphite', s * 13.43, 0, 302.981, 12.429, 5.188, 1.417);
    for (let i = 0; i < 4; i++)
      b.box('shell', s * (9.2 + i * 2.776), -0.082, 302.21, 1.034, 1.611, 0.33, 0, 0, 0, 'porthole');
    for (let j of S) {
      const y = j * 11.23;
      b.block('shell', s * 14.926, y, 340.28, 8.193, 4.968, 13.1, 1.02);
      b.block('iron', s * 5.03, y, 334.11, 8.89, 4.84, 17.53, 1.11, 'metal');
      b.box('slate', s * 5.064, y + j * 2.53, 333.94, 7.525, 0.89, 13.5);
      b.box('graphite', s * 5.064, y + j * 3.09, 339.72, 7.561, 0.251, 2.37);
      b.box('pewter', s * 11.06, y + j * 0.541, 320.59, 7.447, 3.06, 5.81);
      b.box('orange', s * 16.733, y + j * 2.78, 345.17, 3.177, 1.117, 1.291);
      b.box('deep', s * 12.875, y + j * 0.69, 310.77, 12.227, 1.83, 4.594);
      for (let i = 0; i < 5; i++)
        b.box(
          'white',
          s * (8.717 + 2.155 * i),
          y + j * 1.73,
          310.77,
          1.43,
          0.69,
          1.74,
          0,
          0,
          0,
          i === 1 ? 'cold' : 'glass'
        );
      b.pipe('brass', [s * 2.76, y + j * 4.378, 329], [s * 2.76, y + j * 4.378, 340.197], 0.476);
      b.pipe('mid', [s * 17, y + j * 3.385, 334], [s * 11.206, y + j * 3.385, 334], 0.881);
    }
  }
  for (let j of S) {
    b.cylinder('iron', 0, j * 12.49, 313.5, 5.83, 3.335, 12);
    b.cylinder('slate', 0, j * 14.476, 313.5, 4.413, 0.747, 12);
    b.cylinder('carbon', 0, j * 14.886, 313.5, 3.438, 0.68, 12);
    b.cylinder('iron', 0, j * 15.622, 313.5, 2.061, 1.22, 10);
    for (let z of [326, 344.73]) b.box('titanium', 0, j * 13.16, z, 16.791, 1.196, 1.199);
  }
  b.paint('vents', -14.982, 13.77, 340.05, 6.056, 8.413);
  b.paint('stripes', 5, 14.37, 333.76, 5.78, 2.155);
  b.face('stencil', 0, 2.226, 356.69, 5.8, 2.214);
  b.paint('stencil', 14.97, 13.777, 340, 6.164, 3.082);
  const proto = b.finish();
  repeat(48, (a, i) => {
    if (i !== 3 && i % 12 !== 0) orbit(p, proto, 'Pressure section ' + serial(i + 1), a, 0);
  });
  const r = new Forge('Service corridors');
  repeat(8, (a, i) =>
    polar(r, a, (f) => {
      if (i % 2 === 0) {
        f.block('steel', 0, 0, 343, 43.3, 31.41, 30.51, 2.81);
        for (let s of S) {
          f.box('iron', 0, s * 10.441, 315.19, 42.616, 3.31, 30);
          f.panel('ivory', 0, s * 14.841, 326, 44.26, 5.8, 55.4);
          f.box('steel', s * 19.771, 0, 318, 4.65, 25.4, 31);
          for (let x of S) f.box('zinc', x * 14.18, s * 17.914, 327, 2.64, 2.19, 51.561);
        }
        f.paint('iss', 0, 17.814, 333, 21.1, 13.61);
        f.paint('vents', 0, 17.814, 314, 14.73, 9.55);
      } else {
        f.block('ivory', 0, 0, 328, 24, 33.61, 57.76, 2.82);
        for (let j of S) {
          f.box('iron', j * 9.72, 0, 328, 3.38, 36.726, 58.71);
          f.box('mid', j * 9.52, 0, 332, 1.61, 38.36, 47.87);
          for (let s of S) {
            let y = 17.74 * s;
            f.box('brass', j * 6.2, y, 326, 1.4, 1.74, 49.921);
            f.box('zinc', j * 11.2, y, 303, 4.981, 3.89, 7.444);
            f.box('pewter', j * 11.2, y, 344, 4.977, 3.749, 8.43);
          }
        }
        f.box('iron', 0, 17.31, 335, 15, 1.566, 16.9);
        f.paint('iss', 0, 18.194, 335, 12.1, 7.851);
        f.paint('vents', 0, 16.941, 315, 9.805, 15.44);
        f.box('paint', 0, 19, 346, 7.57, 1.01, 1.753, 0, 0, 0, 'glow');
      }
    })
  );
  use(p, r);
}
function web(p) {
  const b = new Forge('Radial tension field');
  repeat(
    24,
    (a, i) => {
      const from = xz(a, 300, 0);
      for (let s of S) {
        const t = a + s * 7.5 * D;
        for (let f of S) {
          let A = xz(a, 301.62, 9.5 * f),
            B = xz(t, 198.45, 11.7 * f);
          b.pipe(i % 3 === 0 ? 'titanium' : 'slate', A, B, 0.736, 6);
          rib(b, 'ivory', A, B, 0.059, 1.31);
          rib(b, 'zinc', A, B, 0.929, 1.45);
        }
        b.pipe('iron', xz(a, 302, 9 * s), xz(t, 187, -13 * s), 0.413, 5);
      }
    },
    7.5 * D
  );
  repeat(
    4,
    (a) =>
      polar(b, a, (g) => {
        beamGrid(g, [0, 7, 29], [0, 7, 326], 9.2, 9.2, 24, 1.39, 'ivory');
        g.box('iron', 0, 7, 170, 5.718, 6.671, 289.4);
        g.box('shell', 0, 11, 180, 3.15, 1.61, 283);
        for (let j = 0; j < 9; j++) {
          let z = 73 + j * 27;
          g.box('steel', 0, 6.587, z, 12.2, 13, 3.328);
          g.box('slate', 0, 13.45, z, 9.16, 1.117, 1.99);
        }
        g.block('zinc', 0, 7, 184.77, 21, 29, 24, 3);
        g.block('ivory', 0, 20.884, 184.77, 17.72, 5.16, 21.688, 2);
        g.cylinder('carbon', 0, 23.493, 184.77, 5.46, 1.67, 12);
        g.cylinder('pewter', 0, 24.55, 184.77, 3.53, 1.334, 10);
        for (let s of S) g.beam('slate', [0, 9, 227], [s * 14, 8, 298], 1.94);
      }),
    PI / 4
  );
  use(p, b);
}
function inner(p) {
  const b = new Forge('Hub wheel');
  for (let [k, r, w, h, y] of [
    ['carbon', 188, 33, 29, 0],
    ['mid', 201.94, 5.31, 33.47, 1],
    ['shell', 169, 4.58, 31.986, 0.81],
    ['slate', 162.96, 7.26, 15.83, -4],
    ['iron', 141, 6.96, 8.63, -5],
    ['graphite', 91.73, 15.42, 18.963, 10],
    ['ivory', 92.11, 14.168, 4.672, 20.5],
    ['shell', 82.38, 2.75, 19, 11],
    ['brass', 97.5, 2.311, 4.934, 17.192],
    ['iron', 35.47, 11.12, 25, 12],
    ['ivory', 32, 5.33, 6.51, 26],
  ])
    hoop(b, k, r, y, w, h);
  for (let s of S) {
    for (let r of [172, 177, 195, 201]) hoop(b, r === 195 ? 'foil' : 'zinc', r, s * 15.8, 2.3, 1.465);
    hoop(b, 'iron', 107, s * 4, 2, 2.31);
  }
  repeat(48, (a, i) =>
    polar(b, a, (g) => {
      g.block(i % 3 === 1 ? 'slate' : 'shell', 0, 14.4, 185.19, 21.93, 5.949, 17.98, 1.53);
      g.box('steel', 0, 17.53, 185.33, 18.15, 0.826, 13.7);
      g.box(i % 2 ? 'pewter' : 'tan', 0, 18.156, 185.23, 16.91, 1, 11.8);
      g.box('iron', 0, 18.918, 185, 13.21, 0.523, 3.71);
      g.box('zinc', 0, 0, 205, 9.81, 21.233, 6.174);
      for (let j of S) {
        g.box('graphite', j * 6, 0.81, 207.2, 2.2, 16.261, 2.21);
        g.box('ivory', j * 6.44, 18.26, 191.8, 2.2, 1.387, 3.21);
      }
      g.box('iron', 0, 3.5, 99.7, 2.22, 19, 2.42);
      g.box('titanium', 0, 20.173, 91.8, 1.07, 5.1, 14.85);
      if (i % 2 === 0) g.box('snow', 0, 22.926, 91, 1.58, 1.15, 6.1, 0, 0, 0, 'glow');
      g.beam('zinc', [0, -4, 140], [0, -4, 161], 2.73);
      if (i % 12 === 0) g.box('red', 0, 13.2, 209.5, 2, 1.7, 2.7, 0, 0, 0, 'beacon');
    })
  );
  // Two segmented flexible tubes and two service runs alternate along the inner torus.
  repeat(4, (a, i) => {
    const L = PI * 0.5 - 0.259;
    if (i % 2 === 0) {
      pipeArc(b, 'slate', 181.36, 24.5, 5.186, a, L, 29);
      for (let j = 0; j < 36; j++) {
        let t = a - L * 0.49 + (L * 0.98 * j) / 35;
        b.pipe(
          j % 6 ? 'pewter' : 'ivory',
          xz(t - 0.005, 181.36, 24.5),
          xz(t + 0.005, 181.36, 24.5),
          5.51,
          10
        );
      }
    } else {
      for (let j of [-1, 0, 1])
        pipeArc(b, j === 0 ? 'copper' : 'iron', 184.9 + j * 4.16, 21.55, 1.66, a, L, 26);
      for (let j = 0; j <= 8; j++)
        polar(b, a - L * 0.5 + (L * j) / 8, (g) => {
          g.box('ivory', 0, 21.783, 184.2, 2.23, 5.76, 18);
          g.box('jasper', 0, 25, 185, 2.15, 1.37, 7.62);
        });
    }
  });
  repeat(4, (a) =>
    polar(b, a, (g) => {
      beamGrid(g, [0, 15, 31.85], [0, 15, 85], 6.3, 7.24, 7, 1.067, 'ivory');
      g.box('iron', 0, 12, 55, 5.9, 5.6, 54.12);
      g.box('slate', 0, 2, 103, 6.29, 9.225, 10.74);
    })
  );
  boltRing(b, 32, 29.91, 28, 0.915, 'iron', 1.31);
  use(p, b);
}
function reverse(p) {
  const b = new Forge('Rear panel sectors');
  repeat(24, (a, i) => {
    const S0 = TAU / 24;
    for (let [r, R, y, t] of [
      [151, 201, -56, -46],
      [207, 220, -44.8, -42],
      [223, 274, -41.4, -31.2],
    ]) {
      // An open, shallow cone, with separate chordal plates and actual annular gaps.
      const edgeA = a - S0 * 0.481,
        edgeB = a + S0 * 0.481;

      for (let j = 0; j < 5; j++) {
        let A = mix(edgeA, edgeB, j / 5),
          B = mix(edgeA, edgeB, (j + 1) / 5);
        let g = new T.BufferGeometry();
        const pos = [...xz(A, r, y), ...xz(A, R, t), ...xz(B, R, t), ...xz(B, r, y)];
        g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
        g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 0, 1, 1, 1, 1, 0], 2));
        g.setIndex([0, 1, 2, 0, 2, 3]);
        g.computeVertexNormals();
        for (let k = 0; k < 4; k++) {
          let ang = k < 2 ? A : B;
          g.attributes.normal.setXYZ(
            k,
            -Math.sin(ang) * 0.196,
            Math.sqrt(1 - 0.196 ** 2),
            -Math.cos(ang) * 0.196
          );
        }
        b.mesh(g, (i + j) % 3 === 0 ? 0x734c38 : 0x83614d, 'plate');
        const rev = g.clone();
        rev.setIndex([2, 1, 0, 3, 2, 0]);
        const ns = rev.attributes.normal.array;
        for (let i = 0; i < ns.length; i++) ns[i] *= -1;
        b.mesh(rev, (i + j) % 4 === 1 ? 'platinum' : 'titanium', 'plate');
      }
      for (let j of S) b.pipe('iron', xz(a + S0 * 0.479 * j, r, y), xz(a + S0 * 0.479 * j, R, t), 1.07, 7);
    }
    for (let s of S) {
      const A = xz(a + S0 * 0.5 * s, 144, -56.8),
        B = xz(a + S0 * 0.5 * s, 312, -9.13);
      b.beam('zinc', A, B, 2.27, 2.33);
    }
    polar(b, a, (g) => {
      g.box('mid', 0, -54.1, 145, 8.4, 7.937, 16.957);
      g.beam('steel', [0, -54, 143], [0, -5, 138], 3.47);
      for (let s of S) g.beam('steel', [0, -53, 149], [s * 12.43, -14, 178], 1.41);
    });
  });
  for (let [r, y] of [
    [151, -56],
    [199, -46],
    [208, -45],
    [221, -42],
    [273, -31.5],
  ])
    hoop(b, 'iron', r, y, 2.711, 2.314, 168);
  repeat(
    4,
    (a) =>
      polar(b, a, (g) => {
        beamGrid(g, [0, -238, 19], [0, -56, 143], 10.89, 10, 16, 1.61, 'shell');
        g.beam('ivory', [0, -238, 19], [0, -56, 143], 6.41, 7.2);
        g.block('iron', 0, -56, 146, 22, 12.48, 21, 3);
        for (let s of S) g.pipe('iron', [s * 7.46, -191, 50], [s * 24.51, -58, 148], 1.48);
      }),
    PI / 4
  );
  repeat(8, (a, i) => {
    let A = xz(a, 27, -72),
      B = xz(a, 145, -49);
    b.pipe('titanium', A, B, i % 2 === 0 ? 1.892 : 1.42, 8);
    rib(b, 'iron', A, B, 0.91, 2.249);
  });
  hoop(b, 'slate', 22, -234, 9.41, 15.9, 48);
  use(p, b);
}
