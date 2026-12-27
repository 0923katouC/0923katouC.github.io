import {
  PI,
  D,
  S,
  xz,
  mix,
  map,
  decal,
  group,
  place,
  Forge,
  smooth,
  serial,
  unit,
  use,
  rig,
  polar,
  repeat,
  hoop,
  shipyard,
  cluster,
  rackRadius,
  berthY,
} from './core.js';

// Interface datum is the SEV cabin centre in its parked attitude, not an imported cabin.
export const shoes = [-5.875, -4.297, 4.297, 5.875].flatMap((x) => [-2.12, 2.12].map((z) => [x, 6.19, z]));
export const berths = [];
function receivingCrown() {
  let b = new Forge('Mooring gantry');
  for (let s of S) {
    const x = 38.8 * s;
    for (let t of S) {
      const z = 14.42 * t;
      b.block('graphite', x, 0, z, 8.21, 16.671, 10.91, 1.14);
      b.panel('zinc', x + 1.175 * s, 0, z, 6.911, 13.441, 10.992);
      b.panel('ivory', x + 3.865 * s, 0.418, z, 2.19, 11.73, 10.381);
      for (let y of [-5.246, 5.354]) {
        b.box('iron', x, y, z, 9.29, 0.577, 11.43);
        b.box('zinc', x + 1.15 * s, y + 0.34, z, 7.78, 0.521, 11.906);
      }
      b.cylinder('mid', x + 3.542 * s, 0.321, z, 3.28, 4.049, 16, 3.28, 'metal', 0, PI / 2);
      b.cylinder('slate', x + 5.581 * s, 0.321, z, 2.779, 1.55, 12, 2.779, 'metal', 0, PI / 2);
      b.block('shell', x, 6.861, z, 9.466, 4.168, 11.719, 1.971);
      b.box('white', x, 7.03, z + 5.991 * t, 5.11, 0.71, 0.513, 0, 0, 0, 'cold');
      b.box('brass', x + s * 2.317, 6.38, z + 6.29 * t, 0.51, 1.738, 0.543);
      b.beam('steel', [x, 6.744, z], [s * 29.474, 24.39, 0], 2.012, 1.412);
      b.beam('zinc', [x + s * 1.68, 6.304, z], [s * 30.573, 24.39, 0], 0.649, 0.611);
      b.pipe('titanium', [x, 8.176, z], [s * 31.46, 18.269, 4.9 * t], 0.913);
      b.beam('slate', [x, -4.394, z], [s * 30, -4.394, t * 20], 1.35, 1.28);
      if (t < 0) b.beam('carbon', [s * 30.2, -4.394, -20], [s * 16, -3.2, -26.551], 1.431);
    }
    b.box('steel', x, -5.68, 0, 3.92, 3.186, 31.47);
    b.box('mid', x, -3.973, 0, 4.462, 0.768, 27.252);
    b.box('iron', x, 1.431, 0, 5.311, 8.561, 15.24);
    b.panel('shell', x, 1.417, 0, 6.017, 7.175, 14.618);
    b.box('zinc', x, 9.414, 0, 3.856, 9.98, 3.496);
    b.block('ivory', s * 29.416, 23.996, 0, 7.284, 3.788, 9.532, 1.532);
    b.beam('pewter', [s * 30.172, 23.439, 0], [s * 12, 14.61, -24.233], 2, 1.866);
    b.beam('iron', [s * 33.24, -4, -20.54], [s * 9, 0, -26.443], 2.81, 1.73);
    b.pipe('slate', [s * 39.12, -5.22, -16], [s * 13, -5.22, -39], 1.327);
    b.pipe('mid', [s * 38.848, 8.886, 14.52], [s * 38.848, 13.13, 14.52], 0.333);
    b.ball('red', s * 38.848, 13.418, 14.52, 0.596, 'beacon');
  }
  b.block('steel', 0, 28.963, 0, 68.821, 6.229, 10.461, 2.45);
  b.panel('ivory', 0, 29.537, 0, 62.39, 5.44, 11.289);
  b.panel('slate', 0, 31.863, 0, 64.48, 1.31, 11.978);
  b.box('graphite', 0, 26.31, 0, 58, 0.874, 9.764);
  b.box('iron', 0, 29.611, 5.798, 30.081, 3.904, 0.782);
  for (let s of S) b.face('stripes', s * 12.85, 29.51, 6.251, 4, 1.673);
  for (let s of S) {
    b.cylinder('mid', 0, 32.44, s * 4.77, 0.347, 56, 10, 0.347, 'metal', 0, PI / 2);
    for (let i = 0; i < 5; i++) {
      let x = (5 + i * 5.02) * s;
      b.box('mid', x, 29.361, 0, 0.327, 6.344, 11.56);
      b.box('slate', x, 32.864, 0, 1.63, 1.13, 9.7);
    }
    b.paint('vents', s * 18.667, 32.594, 0, 4.42, 6.771);
    b.box('white', s * 20.28, 26, -1.576, 8.12, 0.56, 1.22, 0, 0, 0, 'glow');
    b.box('red', s * 31.08, 32.71, -0.443, 1.11, 0.911, 2.3, 0, 0, 0, 'beacon');
    b.block('iron', s * 5.1, 26.127, 0, 4.19, 3.31, 6.518, 1.084);
    b.cylinder('slate', s * 5.1, 25.847, 0, 1.986, 7.71, 16, 1.986, 'metal', PI / 2);
    for (let j of S) b.cylinder('iron', s * 5.1, 25.847, j * 3.945, 2.041, 0.616, 12, 2.041, 'metal', PI / 2);
  }
  b.block('iron', 0, 28, 0, 22.333, 8.337, 12.432, 2.499);
  b.panel('shell', 0, 28.417, 6.274, 19.776, 6.334, 0.746);
  b.face('stay', 0, 30.384, 6.742, 16, 2.21);
  b.box('carbon', 0, 27.394, 6.672, 14, 1.13, 0.511);
  for (let j = 0; j < 7; j++)
    b.box('white', j * 1.746 - 5.238, 27.337, 6.935, 0.932, 0.486, 0.294, 0, 0, 0, 'cold');
  return b.finish();
}
function magnetic() {
  let b = new Forge('Magnetic platen');
  b.block('graphite', 0, 1.591, 0, 11.88, 2.041, 5.754, 0.671);
  b.block('shell', 0, 2.517, 0, 11.94, 0.655, 5.837, 0.641);
  b.panel('zinc', 0, 2.866, 0, 9.179, 0.233, 4.271);
  b.paint('u-dark', 0, 3, 0, 3.39, 2.043);
  for (let s of S) {
    b.box('zinc', s * 5.1, 3.105, 0, 2.438, 1.014, 4.436);
    b.box('iron', s * 5.1, 3.54, 0, 1.911, 0.37, 2.381);
    b.box('brass', s * 5.1, 3.565, 0, 1.054, 0.534, 2.096);
    b.box('mid', 0, 1.66, s * 2.9, 11.868, 0.763, 0.275);
    b.box('white', 0, 1.65, s * 3.067, 4.127, 0.257, 0.121, 0, 0, 0, 'cyan');
    for (let j of [-1, 0, 1]) b.box('mid', j * 2.183, 1.616, s * 2.991, 0.258, 2.15, 0.418);
  }
  for (let [x, _, z] of shoes) {
    b.cylinder('zinc', x, 0.641, z, 0.227, 0.553, 18);
    b.cylinder('iron', x, 0.272, z, 0.233, 0.251, 18);
    b.cylinder('slate', x, 0.128, z, 0.226, 0.168, 16);
    b.cylinder('shell', x, 0.037, z, 0.211, 0.074, 16, 0.211, 'cyan');
  }
  return b.finish();
}
function jaw() {
  const b = new Forge('Capture shoe');
  b.box('iron', 1.744, 0, 0, 3.199, 7.62, 8);
  b.panel('ivory', 2.263, 0, 0, 2.574, 6.831, 8.784);
  b.box('carbon', 0.39, 0, 0, 0.78, 6.134, 6.723, 0, 0, 0, 'rubber');
  b.box('graphite', 0.326, 0, 0, 0.649, 4.22, 7.12);
  b.box('brass', 2.681, 2.265, 4.461, 1.74, 0.394, 0.142);
  for (let s of S) {
    b.box('steel', 1.93, 3.68 * s, 0, 3.241, 0.737, 8.521);
    b.box('ivory', 2.291, 3.57 * s, 0, 2.453, 0.843, 6.659);
    b.cylinder('titanium', 2.51, 1.57 * s, 4.374, 0.671, 0.816, 10, 0.671, 'metal', PI / 2);
    b.cylinder('iron', 2.51, 1.57 * s, 4.829, 0.348, 0.187, 8, 0.348, 'metal', PI / 2);
    for (let y of S)
      b.pipe('platinum', [3.21, 1.567 * s, 2.552 * y], [12.19, 1.567 * s, 2.552 * y], 0.523, 8, 'mirror');
  }
  b.pipe('graphite', [3.2, 0, 0], [12.39, 0, 0], 1.19);
  b.pipe('slate', [3.39, 0, 0], [7.661, 0, 0], 1.42);
  return b.finish();
}
function trunk() {
  const b = new Forge('Transfer tunnel');
  for (let s of S) {
    b.box('steel', s * 9, -3.48, -63, 4.19, 5.679, 80);
    b.pipe('pewter', [s * 9, -0.3, -107], [s * 9, -0.3, -25], 2.316, 10);
    b.box('graphite', s * 8.09, 8.74, -66, 3.023, 3.42, 74);
    for (let j = 0; j < 7; j++) {
      let z = -37.1 - j * 10.291;
      b.box('zinc', s * 10.114, 3, z, 3.783, 19, 2.041);
      b.beam('mid', [s * 11.133, -3.011, z], [s * 11.133, 11.221, z + 8.861], 1.278);
      b.panel('slate', s * 8.56, 5.736, z + 2.352, 2.611, 7.1, 6.384);
    }
  }
  b.block('iron', 0, 2.786, -73, 18.7, 15.32, 75.1, 3.76);
  b.cylinder('ivory', 0, 4.311, -65.136, 8.014, 61.116, 12, 8.014, 'plate', PI / 2);
  for (let j = 0; j < 6; j++) {
    let z = -45 - j * 9.722;
    b.cylinder('mid', 0, 4.311, z, 8.412, 1.567, 12, 8.412, 'metal', PI / 2);
    b.cylinder('titanium', 0, 4.311, z + 1, 8.32, 0.711, 12, 8.32, 'metal', PI / 2);
  }
  b.block('steel', 0, -7.213, -34, 31.141, 4.73, 23.034, 2.565);
  for (let side of S) b.block('steel', side * 10.924, 3.068, -34, 8.558, 16.85, 23.034, 1.277);
  b.panel('shell', 0, 8.47, -34, 29.931, 9.46, 23.96);
  b.block('ivory', 0, 13.66, -34.11, 27.742, 2.518, 21.777, 3.113);
  b.block('carbon', 0, 8.204, -21.87, 25.28, 10.007, 3.32, 1.657);
  b.block('slate', 0, 8.112, -20.447, 23.839, 9.37, 2.482, 1.934);
  b.box('graphite', 0, 9.73, -19.097, 19.313, 3.158, 0.643);
  b.box('carbon', 0, -5.764, -20.67, 17.854, 2.15, 2.8);
  for (let s of S) {
    b.panel('iron', s * 7.9, -0.71, -21.18, 2.49, 9.751, 5.04);
    b.box('brass', s * 7.951, -0.911, -18.596, 0.872, 8.46, 0.317);
    b.box('white', s * 7.954, 2.44, -18.366, 0.41, 0.81, 0.151, 0, 0, 0, 'cyan');
    b.box('titanium', s * 6.79, -0.676, -26, 0.413, 8.256, 13.82);
    for (let j = 0; j < 6; j++)
      b.cylinder('zinc', s * 7.323, -4.63 + j * 1.387, -18.48, 0.202, 0.385, 8, 0.202, 'metal', PI / 2);
  }
  for (let s of S) {
    b.box('zinc', s * 11, 3.718, -19, 3.83, 14.537, 3.65);
    b.box('ivory', s * 11, 3.919, -17.2, 3.41, 14.15, 0.707);
    b.box('iron', s * 11.546, 3.431, -16.683, 1.293, 8.37, 0.581);
    b.box('white', s * 11.546, 4.063, -16.242, 0.774, 5.022, 0.227, 0, 0, 0, 'glow');
    b.block('mid', s * 14, -3.743, -34, 10.063, 8, 21.4, 2.32);
    b.box('carbon', s * 16, -1.813, -21.72, 3, 5.938, 5.52);
    b.beam('steel', [s * 13, 9, -32], [s * 26, 26, 0], 2.03);
    b.pipe('zinc', [s * 12.3, 9.9, -32.2], [s * 26, 25, -3.1], 0.728, 10);
  }
  b.paint('u-dark', 0, 15.01, -34, 15, 9);
  return b.finish();
}
function gallery() {
  const b = new Forge('Telescopic skirt');
  // A hollow collar leaves a clear centre passage.
  for (let i of S) {
    b.box('iron', i * 5.04, 0, -4, 1.42, 6.71, 10.15);
    b.box('mid', 0, i * 3.143, -4, 10.906, 0.771, 10.21);
    b.box('ivory', i * 5.976, 0, -4, 0.66, 6.64, 9.27);
    b.box('zinc', 0, i * 3.551, -4, 11.38, 0.46, 9.31);
    b.box('carbon', i * 5.174, 0, 0.994, 1.114, 7.14, 0.641, 0, 0, 0, 'rubber');
    b.box('graphite', 0, i * 3.135, 0.994, 10.27, 0.842, 0.641);
    b.box('titanium', 0, i * 2.681, -3, 9.168, 0.158, 9);
    for (let j = 0; j < 6; j++) b.box('steel', i * 6.166, 0, -0.63 - j * 1.304, 0.544, 5.83, 0.584);
  }
  b.face('stripes', 0, -3.137, 1.349, 9.536, 0.621);
  b.face('entry', 0, 3.129, 1.349, 4.073, 0.798);
  for (let s of S) b.box('white', s * 5.023, 0, 1.332, 0.171, 4.48, 0.189, 0, 0, 0, 'cold');
  b.box('iron', 0, 0, -6.853, 9.37, 5.721, 0.777);
  b.box('slate', 0, 0, -6.391, 7.75, 4.6, 0.383);
  b.box('carbon', 0, 0, -6.039, 0.129, 4.59, 0.431);
  for (let s of S) {
    b.panel('titanium', s * 1.918, 0, -5.869, 3.48, 4.08, 0.235);
    b.box('graphite', s * 2.063, 0.47, -5.733, 2.14, 1.766, 0.127);
    b.box('indigo', s * 2.068, 0.467, -5.65, 1.838, 1.569, 0.083, 0, 0, 0, 'glass');
    b.box('brass', s * 0.496, -0.37, -5.712, 0.111, 1.151, 0.134);
    b.face('stencil', s * 2.417, -1.22, -5.73, 1.141, 0.51);
  }
  return b.finish();
}
export function buildBays() {
  const piers = unit(
    shipyard,
    'D07',
    '九组接驳泊位',
    '三组泊位，每组三个。站侧留空，坐标原点对应上一版轿厢的停靠中心。',
    [0, -370, 0]
  );
  const hooks = unit(
    shipyard,
    'D08',
    '磁吸梁与卡扣',
    '双带吊挂的八点磁吸头和四个滑动锁靴。吸盘工作面按轿厢顶盖展开状态定位。',
    [0, -234, 0]
  );
  const tubes = unit(
    shipyard,
    'D09',
    '廊桥与货舱接口',
    '密封伸缩套筒朝停靠中心伸出。前方为轿厢侧，后端接通轴向转运层。',
    [0, -514, 0]
  );
  const frame = receivingCrown(),
    platen = magnetic(),
    shoe = jaw(),
    tube = trunk(),
    adapter = gallery();
  const loop = new Forge('Dock interchange');
  for (let r of [118, 131]) for (let y of [-634, -616]) hoop(loop, 'pewter', r, y, 5.6, 5.46, 90);
  hoop(loop, 'iron', 124.51, -626, 13.411, 21.671, 96, 'plate');
  repeat(36, (a, i) =>
    polar(loop, a, (b) => {
      b.box('slate', 0, -626, 132, 5.3, 24.28, 7.816);
      if (i % 3 === 0) b.box('white', 0, -626, 136.236, 3.246, 4.31, 1.36, 0, 0, 0, 'cold');
    })
  );
  repeat(9, (a) =>
    polar(loop, a, (b) => {
      b.box('carbon', 0, -628, 94, 17.373, 21.37, 61.21);
      b.pipe('slate', [0, -617, 64], [0, -617, 121], 2.834);
    })
  );
  use(tubes, loop);
  for (let j = 0; j < 9; j++) {
    const id = serial(j + 1),
      base = cluster(Math.floor(j / 3)) + ((j % 3) - 1) * 24 * D,
      xyz = xz(base, rackRadius, berthY);
    const pier = group(piers, 'Dock_' + id, ...xyz, base),
      gear = group(hooks, 'Overhead_' + id, ...xyz, base),
      hall = group(tubes, 'Gallery_' + id, ...xyz, base);
    for (let o of [pier, gear, hall]) o.userData.separation = xz(base, 269);
    let target = group(pier, 'SEV_' + id + '_DATUM');
    target.userData = { berth: id, empty: true, interface: 'SEV upper contact array' };
    place(pier, frame, 'Frame ' + id);
    const marker = new Forge('Placard ' + id);
    const name = decal(
      'Bay ' + id,
      [
        ['NO. ' + id, 0.45, 0.851, 0.84],
        ['UEG     /     ARK', 0.87, 0.176, 0.823],
      ],
      512,
      176
    );
    marker.face(name, 0, 9.736, -18.735, 9.21, 3.061);
    for (let s of S) marker.face(name, s * 38.8, 1.153, 20.142, 5.985, 2.171);
    use(pier, marker);
    place(hall, tube, 'Pressurized passage ' + id);
    const head = place(gear, platen, 'Head_' + id, 0, 21, 0);
    const cords = [];
    for (let s of S) {
      const f = new Forge('Belt');
      f.box('honey', 0, 0.5, 0, 1.16, 1, 0.211);
      f.box('carbon', 0.462, 0.5, 0.115, 0.162, 1, 0.051);
      f.box('carbon', -0.462, 0.5, 0.115, 0.162, 1, 0.051);
      const cable = place(gear, f.finish(), 'Belt_' + id + '_' + (s < 0 ? 'L' : 'R'), s * 5.1, 0, 0);
      cords.push(cable);
    }
    rig('capture', [head, ...cords], (q) => {
      if (id !== '02') q = 0;
      const y = mix(20.137, 6.19, smooth(q));
      head.position.y = y;
      for (let c of cords) {
        c.position.y = y + 3.756;
        c.scale.y = 25.62 - c.position.y;
      }
    });
    const clamps = [];
    for (let s of S)
      for (let z of S) {
        const g = place(
          gear,
          shoe,
          'Jaw_' + id + '_' + (s < 0 ? 'L' : 'R') + (z < 0 ? 'A' : 'B'),
          s * 30.7,
          0,
          z * 14.42,
          s < 0 ? PI : 0
        );
        clamps.push(g);
      }
    rig('locks', clamps, (t) =>
      clamps.forEach(
        (o, i) => (o.position.x = (i < 2 ? -1 : 1) * mix(30.7, 24.38, id === '02' ? smooth(t) : 0))
      )
    );
    const bridge = place(hall, adapter, 'Bridge_' + id, 0, -0.692, -24.863);
    rig('bridge', [bridge], (t) => (bridge.position.z = -24.863 + 7.165 * (id === '02' ? smooth(t) : 0)));
    berths.push({ id, base, xyz, head, cords, clamps, bridge, target });
  }
}
