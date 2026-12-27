import {
  PI,
  TAU,
  S,
  xz,
  random,
  map,
  newMat,
  group,
  Forge,
  unit,
  use,
  arc,
} from '../model-kit/orbit-core.js';

// Local X follows the corridor; Y points toward the hub. The deck is on the outside of the spin.
export function cabin(rotor) {
  const p = unit(
    rotor,
    'N12',
    '环形通道与食堂',
    '按置景重建一个切向舱段，带气密隔框、通信终端、餐桌和固定圆凳。',
    [0, 102, 0]
  );
  const s = group(p, 'HabitatSector', ...xz(PI / 8, 333), PI / 8);
  const q = group(s, 'InteriorDatum');
  q.rotation.x = -PI / 2;
  const k = new Forge('Cutaway structure');
  for (let u of S) {
    k.block('iron', 0, 4.943, u * 8.551, 41.862, 26.544, 7.387, 1.672);
    k.panel('shell', 0, 4.736, u * 12.176, 41.681, 25.28, 1.652);
    k.panel('anodized', 0, 4.682, u * 13.077, 39.107, 20.253, 0.422);
    for (let i = -2; i <= 2; i++) {
      let x = i * 7.779;
      k.panel('ivory', x, 4.647, u * 13.34, 7.389, 19.687, 0.55);
      k.panel('iron', x, 5.662, u * 13.845, 6.531, 6.246, 0.48);
      k.panel('slate', x, 5.66, u * 14.13, 5.985, 5.72, 0.288);
      k.face('vents', x, 5.886, u * 14.32, 4.622, 4.628, u > 0 ? 0 : PI);
      k.box('titanium', x, -1.818, u * 13.756, 6.688, 1.814, 0.465);
      k.box('deep', x, -1.793, u * 14.045, 5.73, 1.36, 0.251);
      for (let j of [-1, 0, 1])
        k.box('white', x + j * 1.631, -1.779, u * 14.228, 1.26, 0.467, 0.34, 0, 0, 0, 'cold');
    }
    k.box('graphite', 0, 17.147, u * 7.23, 42.424, 14.59, 6.626);
    k.box('mid', 0, -13.831, u * 7.72, 45.153, 9.313, 7.684);
  }
  k.panel('platinum', 0, 24.444, 0, 40.04, 15.747, 20.847);
  k.panel('pewter', 0, -15.448, 0, 45.124, 12.16, 24.981);
  k.box('iron', 0, 11.727, 0, 41.226, 15.236, 11.4);
  k.box('zinc', 0, -4.641, 0, 43.51, 8.842, 10.44);
  k.box('graphite', 0, -0.217, 0, 42.43, 0.292, 9.861);
  for (let i of S) {
    k.box('zinc', i * 20.58, 1.747, 0, 1.943, 6.918, 10.76);
    k.box('iron', i * 20.583, -2, 0, 1.564, 26, 24);
  }
  use(q, k);
  const deck = new Forge('Interior deck and overhead');
  for (let j = 0; j < 20; j++) {
    const x = -19 + j * 2;
    for (let i of S) {
      deck.box('slate', x, -0.033, i * 2.28, 1.973, 0.063, 4.491);
      deck.box('iron', x, 0.003, i * 1.255, 1.958, 0.011, 0.131);
      deck.box('ivory', x, -0.024, i * 0.562, 1.905, 0.068, 1.012);
      deck.box('iron', x, 3.429, i * 1.992, 1.994, 0.23, 4.169);
      deck.box('slate', x, 3.291, i * 0.806, 1.962, 0.151, 1.551);
      deck.box('shell', x, 3.186, i * 1.314, 1.919, 0.098, 0.547);
      deck.box('white', x, 3.123, i * 1.297, 1.711, 0.046, 0.353, 0, 0, 0, 'glow');
      deck.box('carbon', x, 3.241, i * 0.533, 1.806, 0.17, 0.489);
      for (let d of S) deck.box('mid', x + 0.78 * d, 0.012, i * 0.745, 0.164, 0.017, 0.061);
    }
  }
  for (let i of S) {
    deck.box('iron', 0, 0.06, 1.646 * i, 39.96, 0.134, 0.45);
    deck.box('ivory', 0, 0.131, 1.647 * i, 39.836, 0.046, 0.309, 0, 0, 0, 'glow');
    for (let x = -19; x < 20; x++) deck.box('zinc', x, 0.167, 1.65 * i, 0.037, 0.029, 0.361);
  }
  use(q, deck);
  const wall = new Forge('Pressure bulkheads');
  for (let x of [-18.96, 0, 18.96]) {
    for (let s of S) {
      wall.box('iron', x, 1.696, 2.96 * s, 0.71, 3.37, 3.79);
      wall.box('slate', x, 1.73, 1.14 * s, 0.844, 3.226, 0.254);
      wall.box('graphite', x, 1.392, 1.006 * s, 0.91, 2.768, 0.12);
      wall.box('zinc', x, 1.408, 1.132 * s, 0.938, 2.461, 0.141);
      wall.box('steel', x, 0.163, 2.58 * s, 0.834, 0.326, 2.96);
      wall.box('orange', x, 1.62, 1.132 * s, 0.951, 0.52, 0.119);
      for (let y of [-1, 1])
        wall.beam('iron', [x, 1.385 + 1.379 * y, s * 0.623], [x, 1.385 + y * 0.976, s * 1.041], 0.24, 0.919);
    }
    wall.box('steel', x, 3.062, 0, 0.711, 0.652, 2.285);
    wall.box('graphite', x, 2.775, 0, 0.851, 0.26, 1.675);
    wall.box('white', x, 2.741, 0, 0.922, 0.064, 0.98, 0, 0, 0, 'glow');
    wall.box('pewter', x, 0.072, 0, 0.75, 0.139, 1.223);
    if (x !== 0) {
      wall.box('iron', x, 1.364, 0, 0.34, 2.75, 2.07);
      wall.box('mid', x, 1.357, 0, 0.47, 2.189, 1.682);
      wall.box('carbon', x, 1.357, 0, 0.508, 1.924, 1.386);
    }
  }
  use(q, wall);
  const mon = map(256, 160, (c, w, h) => {
    c.fillStyle = '#173a52';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#67bfd4';
    c.fillRect(4, 4, 248, 13);
    c.fillStyle = 'white';
    c.font = 'bold 11px monospace';
    c.fillText('UEG / NAVIGATOR     CTRL 02', 9, 14);
    for (let i = 0; i < 15; i++) {
      c.fillStyle = '#95e1f1';
      c.fillRect(13, 25 + i * 8, 25 + random() * 76, 3);
      c.fillStyle = i === 4 ? '#fa9749' : '#80b8cb';
      c.fillRect(174, 25 + i * 8, 20 + random() * 52, 4);
    }
    c.strokeStyle = '#d3eaf3';
    c.beginPath();
    c.arc(134, 77, 27, 0, TAU);
    c.stroke();
  });
  newMat('console', { map: mon, emissiveMap: mon, emissive: 0x97caee, emissiveIntensity: 1.18 });
  const room = new Forge('Mess and passage');
  for (let side of S) {
    room.local(0, 0, side * 4.311, side > 0 ? PI : 0, (g) => {
      for (let i = 0; i < 8; i++) {
        let x = (i - 3.5) * 4.55,
          lab = x * side < 0;
        g.panel('mid', x, 1.626, -0.06, 4.523, 3.372, 0.24);
        g.box('zinc', x, 2.855, 0.152, 4.369, 0.719, 0.262);
        g.box('shell', x, 0.379, 0.071, 4.227, 0.755, 0.241);
        g.box('iron', x, 1.686, 0.144, 3.938, 1.697, 0.169);
        g.box('carbon', x, 1.689, 0.233, 3.733, 1.52, 0.096);
        for (let sl of [-1, 0, 1])
          g.box('cobalt', x + sl * 1.17, 1.681, 0.304, 1.082, 1.304, 0.094, 0, 0, 0, 'glass');
        g.box('slate', x + 2.148, 1.626, 0.231, 0.169, 3.24, 0.343);
        g.box('white', x, 2.691, 0.297, 1.26, 0.077, 0.254, 0, 0, 0, 'cold');
        g.track(
          'graphite',
          [
            [x - 1.932, 2.21, 0.35],
            [x - 1.89, 2.797, 0.35],
            [x - 1.36, 3.014, 0.35],
            [x + 1.591, 3.014, 0.35],
            [x + 1.918, 2.863, 0.35],
          ],
          0.036
        );
        if (lab) {
          for (let loc of S) {
            let a = x + loc * 1.051;
            g.panel('iron', a, 0.594, 0.562, 1.724, 1.151, 1.09);
            g.box('slate', a, 1.103, 0.966, 1.815, 0.17, 0.65);
            g.panel('graphite', a, 1.879, 0.604, 1.577, 1.174, 0.31);
            g.face('console', a, 1.882, 0.772, 1.429, 0.951);
            g.box('iron', a, 1.289, 1.004, 1.541, 0.192, 0.573, 0, 0.628);
            for (let i = 0; i < 11; i++)
              g.box(i === 3 ? 'orange' : 'ivory', a - 0.586 + i * 0.117, 1.301, 1.224, 0.064, 0.049, 0.055);
            g.face('vents', a, 0.498, 1.121, 1.131, 0.503);
            g.pipe('sky', [a - 0.838, 0.349, 1.12], [a - 0.838, 2.407, 1.12], 0.039);
          }
        } else {
          for (let n of S) {
            let a = x + n * 1.091;
            g.box('pewter', a, 0.766, 1.291, 0.88, 0.077, 2.321);
            g.box('copper', a, 0.739, 2.455, 0.899, 0.087, 0.054);
            for (let z of [0.62, 1.981]) {
              g.box('steel', a, 0.368, z, 0.214, 0.734, 0.246);
              for (let u of S) {
                g.cylinder('iron', a + u * 0.574, 0.248, z, 0.17, 0.428, 10);
                g.cylinder('shell', a + u * 0.574, 0.109, z, 0.201, 0.078, 12);
                g.cylinder('sky', a + u * 0.574, 0.48, z, 0.223, 0.064, 18);
              }
            }
          }
        }
      }
    });
    room.box('zinc', -9.4, 3.07, 2.73 * side, 18.07, 0.488, 1.886);
    for (let i = 0; i < 8; i++) {
      let x = -17.25 + i * 2.19;
      room.box('slate', x, 2.911, 3.413 * side, 2.169, 0.593, 1.41);
      room.box('shell', x, 2.889, 2.669 * side, 2.093, 0.402, 0.133);
      room.box('carbon', x, 2.901, 2.561 * side, 0.602, 0.075, 0.116);
      room.box('white', x, 2.561, 3.171 * side, 1.637, 0.072, 0.236, 0, 0, 0, 'glow');
    }
    for (let j = 0; j < 9; j++) {
      const x = 1.18 + 2.06 * j;
      room.box('steel', x, 1.63, 2.212 * side, 2.027, 3.279, 0.47);
      room.panel('slate', x, 1.654, side * 1.957, 1.932, 3.139, 0.188);
      if (j % 3 === 1) {
        room.box('shell', x, 1.481, side * 1.824, 1.97, 2.512, 0.147);
        room.box('carbon', x, 1.663, side * 1.73, 1.846, 1.06, 0.227);
        for (let k of [-1, 0, 1]) {
          room.box('indigo', x + k * 0.589, 1.681, side * 1.595, 0.51, 0.91, 0.076, 0, 0, 0, 'glass');
          room.box('slate', x + k * 0.589, 1.081, side * 1.57, 0.57, 0.061, 0.071);
        }
        room.box('iron', x, 0.63, side * 1.737, 1.727, 0.515, 0.167);
        room.face('vents', x, 0.637, side * 1.645, 1.639, 0.399, side > 0 ? PI : 0);
        room.box('brass', x, 2.5, side * 1.626, 1.641, 0.043, 0.054);
        continue;
      }
      room.box('graphite', x, 1.808, side * 1.811, 1.488, 1.463, 0.213);
      room.face('console', x, 1.803, side * 1.69, 1.217, 1.141, side > 0 ? PI : 0);
      room.box('zinc', x, 1.032, side * 1.639, 1.514, 0.089, 0.491);
      room.box('iron', x, 1.123, side * 1.628, 1.236, 0.078, 0.218);
      for (let n = 0; n < 11; n++)
        room.box(
          n === 9 ? 'orange' : 'ivory',
          x - 0.531 + n * 0.105,
          1.143,
          side * 1.491,
          0.069,
          0.045,
          0.081
        );
      room.track(
        'iron',
        [
          [x - 0.831, 1.879, side * 1.746],
          [x - 0.731, 2.716, side * 1.746],
          [x - 0.468, 2.854, side * 1.892],
          [x + 0.661, 2.855, side * 1.861],
        ],
        0.031
      );
      for (let u of S) room.box('orange', x + 0.832, u * 0.813 + 1.624, side * 1.657, 0.098, 0.126, 0.116);
      room.box('sky', x + 0.892, 1.619, side * 1.664, 0.067, 1.911, 0.092);
      room.box('white', x, 2.807, side * 1.764, 0.88, 0.073, 0.152, 0, 0, 0, 'cold');
      room.box('carbon', x, 3.029, side * 1.923, 2, 0.278, 0.569, 0, side * 0.743);
      room.box('steel', x, 0.225, side * 1.889, 2, 0.427, 0.597, 0, -side * 0.765);
      room.face('vents', x, 0.628, side * 1.849, 1.463, 0.472, side > 0 ? PI : 0);
    }
  }
  for (let i = 0; i < 4; i++) {
    let x = -2.851 - 4.1 * i;
    room.box('shell', x, 0.772, 0, 3.61, 0.081, 0.844);
    room.box('copper', x, 0.724, 0, 3.626, 0.032, 0.858);
    for (let j of [-1, 0, 1]) {
      room.box('steel', x + j * 1.414, 0.368, 0, 0.174, 0.72, 0.458);
      for (let s of S) {
        room.cylinder('mid', x + j * 1.213, 0.246, s * 0.67, 0.154, 0.468, 10);
        room.cylinder('sky', x + j * 1.213, 0.485, s * 0.673, 0.211, 0.068, 16);
      }
    }
  }
  use(q, room);
}
