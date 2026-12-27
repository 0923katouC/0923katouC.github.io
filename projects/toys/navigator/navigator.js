import {
  T,
  PI,
  TAU,
  S,
  v,
  xz,
  group,
  place,
  orbit,
  Forge,
  asset,
  steps,
  smooth,
  serial,
  unit,
  use,
  rig,
  polar,
  repeat,
  hoop,
  boltRing,
  vessel,
  beamGrid,
} from '../model-kit/orbit-core.js';
import { wheel } from './wheel.js';
import { cabin } from './habitat.js';
export function build() {
  asset.name = 'NAVIGATOR';
  const rotor = group(asset, 'RotaryAssembly');
  wheel(rotor);
  const ports = unit(
    rotor,
    'N06',
    '运输艇出发平台',
    '四处出发口沿外环内缘布置。舱门分开后，承载台向轮心方向伸出。',
    [0, 39, 0]
  );
  for (let i = 0; i < 4; i++) launch(orbit(ports, new T.Group(), 'Port' + i, (i * PI) / 2, 302, 0, PI), i);
  const arm = unit(asset, 'N07', '单侧长臂', '长臂从轴心跨过环面，末端轮组与外缘导轨相接。', [0, 352, 0]);
  const bearing = unit(asset, 'N08', '中心主轴', '轴承、连接节、对接法兰、径向仪器架和桁架过渡段。');
  const tanks = unit(
    asset,
    'N09',
    '贮箱与框架',
    '三道六边形框架包围分节贮箱，中央管路贯穿各段。',
    [0, -241, 0]
  );
  const fins = unit(
    asset,
    'N10',
    '尾部翼组',
    '六组外伸翼片、支承环和逐片排列的散热肋。用途按外形推定。',
    [0, -381, 0]
  );
  const thrust = unit(
    asset,
    'N11',
    '尾部推进组',
    '喷口、集流管、环形箍和外护板。背面机位可查看喷管内壁。',
    [0, -499, 0]
  );
  boom(arm);
  spine(bearing);
  tankFarm(tanks);
  heat(fins);
  jets(thrust);
  cabin(rotor);
  rig('spin', [rotor], (q) => (rotor.rotation.y = TAU * q));
  steps.push(
    ['spin', '环体转角', '°', 360, 36],
    ['dock', '舱门与出发台', '%', 100, 6],
    ['table', '泊位转台', '°', 90, 3]
  );
  const anchor = group(asset, 'NAV_NOMINAL_AXIS');
  anchor.userData.purpose = 'Wheel centre, +Y forward';
}
function launch(p, id) {
  const b = new Forge('Launch bay ' + id);
  // Recessed throat with four lower lights and hinged roof beams.
  b.block('carbon', 0, -11.4, -3, 71.8, 9.5, 28, 2.53);
  b.panel('ivory', 0, -10.7, 9.8, 68.9, 9, 4.3);
  b.box('iron', 0, -6.51, 8.781, 68.246, 0.864, 6.92);
  b.box('iron', 0, 11.54, -0.429, 69.39, 3.75, 18.43);
  b.block('ivory', 0, 13.53, -2.45, 68.9, 1.826, 24, 1.62);
  b.box('graphite', 0, 1.833, -24.433, 35.06, 15.9, 1.393);
  b.box('mid', 0, -6.179, -16.294, 34.7, 1.048, 20.33);
  b.box('zinc', 0, 9.272, -12, 34.89, 1.1, 27.76);
  for (let i = 0; i < 4; i++) {
    let z = 1 - i * 6;
    b.box('iron', 0, 8.445, z, 34.68, 1.114, 1.88);
    b.box('white', 0, 7.913, z, 12.361, 0.308, 0.531, 0, 0, 0, 'cold');
    for (let s of S) {
      b.panel('steel', s * 16.332, 1.031, z, 1.65, 14.517, 5.911);
      b.box('zinc', s * 15.38, 1.031, z, 0.417, 12.344, 1.523);
    }
  }
  for (let s of S) {
    const x = s * 26;
    b.panel('shell', x, 2.831, -1.573, 17.33, 19.02, 13.3);
    b.box('steel', x, 3.542, 10.148, 14.87, 15.902, 1.301);
    b.panel('ivory', x, 3.612, 10.626, 13.39, 14.408, 1.73);
    for (let j of [-1, 0, 1]) {
      b.box('iron', x, 3.851 + j * 4.38, 11.534, 13.4, 0.171, 0.43);
      b.box('zinc', x, 4.1 + j * 4.38, 11.571, 13.376, 0.148, 0.28);
    }
    b.box('deep', x, 9.309, 11.63, 10.022, 0.948, 0.682);
    for (let i of [-1, 0, 1]) b.box('white', x + i * 2.49, 9.321, 12, 2.137, 0.62, 0.33, 0, 0, 0, 'cold');
    b.box('iron', s * 17.641, 2.96, 10.04, 2.708, 18.75, 1.01);
    b.box('slate', s * 17.647, 2.76, 10.538, 2.15, 18.35, 1.337);
    for (let j of [2, 6, 10, 14]) b.box('carbon', s * 17.64, j - 4, 11.236, 1.41, 2, 0.561);
    for (let k of [8.1, 25.41]) {
      b.box('graphite', s * k, -11, 12.05, 7.44, 2.21, 0.63);
      for (let j = 0; j < 4; j++)
        b.box('white', s * k + (j - 1.5) * 1.58, -11, 12.4, 1.199, 1.56, 0.22, 0, 0, 0, 'glow');
    }
    for (let k of [15.6, 31.08]) {
      b.box('mid', s * k, -11.3, 12.011, 0.54, 8.16, 0.57);
      b.pipe('zinc', [s * k, 13.342, -11.08], [s * k, 13.342, 12.1], 0.377);
      b.track(
        'brass',
        [
          [s * k, 12.96, -7],
          [s * k, 16.26, -5],
          [s * k, 16.28, 5.32],
          [s * k, 12.961, 8.3],
        ],
        0.169
      );
    }
    b.beam('iron', [s * 34, 6, 7], [s * 21, 14, -6], 0.862);
    b.beam('zinc', [s * 34, -4.6, 6], [s * 19, -5.9, 18], 1.123);
    b.box('steel', s * 14.71, -5.848, 8, 2.24, 2.022, 33.1);
    b.box('platinum', s * 14.71, -4.711, 8, 0.79, 0.426, 33.1);
    b.cylinder('zinc', s * 14.78, 2.983, 12.41, 0.71, 16.739, 10);
    b.box('iron', s * 14.71, 11.83, 12.77, 1.182, 1.932, 4.8);
    b.beam('shell', [s * 14.71, 10.989, 12.74], [s * 14.71, -5.262, 25.776], 1.44, 1.229);
    b.pipe('platinum', [s * 14.71, -5.31, 25.08], [s * 14.71, 10.649, 12.6], 0.413);
    b.pipe('iron', [s * 14.71, 14.2, 2.46], [s * 14.71, 11.837, 13.58], 0.638);
    b.box('steel', s * 14.816, -5.78, 25.196, 3.527, 2.937, 4.291);
    b.box('white', s * 14.74, -5.284, 27.47, 0.815, 1.102, 0.392, 0, 0, 0, 'glow');
    b.box('orange', s * 12.6, 10.32, 10.91, 1.8, 1.78, 0.449, 0, 0, 0, 'glow');
    for (let i = 0; i < 6; i++) b.box('slate', s * (18.743 + 2.068 * i), 13.78, 4, 1.585, 1.192, 9.558);
  }
  b.box('iron', 0, 10.747, 11.46, 34.19, 4.99, 2.41);
  b.face('deck17', 0, 10.81, 12.73, 13.821, 4.38);
  b.box('zinc', 0, -6.338, 20.26, 29.9, 1.929, 1.427);
  b.face('stripes', 0, -6.22, 21.035, 24.456, 1.225);
  use(p, b);
  let doors = [];
  for (let s of S) {
    const door = group(p, 'Hatch_' + id + '_' + s);
    const f = new Forge('Blast shutter');
    f.block('zinc', 0, 1.61, 6.91, 14.46, 13.712, 2.117, 0.437);
    f.panel('shell', 0, 1.384, 8.1, 13.799, 12.589, 0.702);
    for (let j of [-1, 0, 1]) {
      f.panel('slate', 0, 1.67 + 3.264 * j, 8.547, 12.609, 2.971, 0.36);
      f.panel('ivory', 0, 1.69 + 3.264 * j, 8.738, 12.032, 2.454, 0.221);
    }
    f.box('iron', s * 6.095, 1.54, 8.894, 1.245, 11.624, 0.41);
    for (let j of S) f.box('orange', s * 6.108, 1.521 + j * 4.287, 9.147, 0.917, 1.042, 0.121);
    f.face('warn', 0, -3.173, 8.913, 8.31, 1.421);
    use(door, f);
    doors.push(door);
  }
  const sled = group(p, 'LaunchSlide_' + id);
  const fb = new Forge('Cart');
  fb.block('iron', 0, -4.322, 0, 27.096, 1.731, 26.347, 1.84);
  fb.block('shell', 0, -3.346, 0, 26.755, 0.33, 25.918, 1.419);
  fb.box('zinc', 0, -4.26, 13.19, 24.417, 1.81, 1.809);
  fb.face('stripes', 0, -4.29, 14.119, 22.51, 0.9);
  for (let x of S)
    for (let z of S) fb.block('steel', x * 11.935, -3.11, z * 10.734, 1.689, 0.817, 3.733, 0.188);
  use(sled, fb);
  const disc = group(sled, 'Turntable_' + id);
  const d = new Forge('Turnplate');
  d.cylinder('carbon', 0, -3.112, 0, 11.65, 0.463, 60);
  d.cylinder('zinc', 0, -2.862, 0, 11.07, 0.294, 60, 11.07, 'plate');
  hoop(d, 'brass', 10.56, -2.674, 0.214, 0.152, 56);
  for (let x of S)
    for (let z of S) {
      d.box('iron', x * 5.91, -2.476, z * 5.73, 2.831, 0.68, 1.306);
      d.box('ivory', x * 5.921, -2.082, z * 5.736, 1.437, 0.153, 0.717);
    }
  d.box('mark', 0, -2.556, 7.43, 0.46, 0.1, 3.622);
  d.box('mark', 0, -2.557, 5.784, 4.327, 0.11, 0.46);
  use(disc, d);
  rig('dock', [...doors, sled], (q) => {
    doors.forEach((o, i) => (o.position.x = S[i] * (7.25 + 15.47 * smooth(q, 0, 0.374))));
    sled.position.z = -10.39 + 34.82 * smooth(q, 0.379, 1);
  });
  rig('table', [disc], (q) => (disc.rotation.y = (smooth(q) * PI) / 2));
}
function boom(p) {
  const b = new Forge('Travelling beam');
  b.cylinder('iron', 0, 37.4, 0, 22.87, 15.67, 40);
  b.cylinder('ivory', 0, 45.61, 0, 19.17, 3.792, 40);
  b.cylinder('zinc', 0, 48.125, 0, 15.08, 1.83, 32);
  b.cylinder('carbon', 0, 49, 0, 10.97, 2.99, 32);
  b.cylinder('titanium', 0, 50, 0, 6.2, 4.66, 24);
  b.cylinder('white', 0, 52.388, 0, 3.4, 0.55, 16, 3.4, 'cold');
  boltRing(b, 17.186, 48.145, 20, 0.815, 'iron', 1.24);
  beamGrid(b, [15.5, 40, 0], [397, 40, 0], 12.811, 9.15, 31, 1.341, 'ivory');
  for (let s of S) {
    b.panel('ivory', 206.84, 41.51, s * 6.37, 374.46, 6.02, 2.291);
    b.box('iron', 206.88, 38.44, s * 4.61, 373, 6.62, 1.35);
    b.pipe('brass', [28, 39.81, s * 7.322], [385, 39.81, s * 7.322], 0.631);
    for (let i = 0; i < 16; i++) {
      const x = 34 + i * 22.63;
      b.box('mid', x, 40, s * 7.82, 0.975, 9.767, 2.28);
      b.box('zinc', x, 45.32, s * 3.98, 6.156, 1.288, 2.114);
    }
  }
  for (let x of [88, 191, 315]) {
    b.block('zinc', x, 38.988, 0, 18.729, 16.817, 18.199, 3.2);
    b.block('ivory', x, 47.906, 0, 16.7, 2.337, 16.81, 1.68);
    b.paint('vents', x, 49.091, 0, 9.8, 8.11);
  }
  b.block('iron', 395.9, 35, 0, 38.33, 21.42, 26.75, 6.117);
  for (let s of S) {
    b.block('ivory', 397, 41, s * 14.3, 32.06, 12, 8.03, 1.51);
    b.box('steel', 412, 17.19, s * 9, 9, 33, 7);
    b.cylinder('graphite', 401.85, 26.89, s * 9, 6.94, 6.73, 24, 6.94, 'rubber', PI / 2);
    b.cylinder('slate', 401.85, 26.89, s * 12.47, 4.2, 1.21, 16, 4.2, 'metal', PI / 2);
    b.box('red', 415.38, 39, s * 11, 2.7, 4.77, 4.193, 0, 0, 0, 'beacon');
  }
  b.paint('u-dark', 395, 46.22, 0, 14, 8.48, -PI / 2);
  use(p, b);
}
function spine(p) {
  const b = new Forge('Main axis');
  b.cylinder('iron', 0, -145, 0, 13.473, 343, 28);
  b.cylinder('slate', 0, -15, 0, 24.95, 91.67, 40, 24.95, 'plate');
  b.cylinder('iron', 0, 25, 0, 26, 9, 36);
  b.cylinder('ivory', 0, 29, 0, 25.2, 5, 40);
  for (let y of [-221, -214, -168, -141, -87, -65, -56, -34, -7, 3, 18])
    b.cylinder('pewter', 0, y, 0, y < -72 ? 17 : 26.918, 3.618, 32);
  for (let j = 0; j < 2; j++) {
    const y = -113 - j * 88;
    b.cylinder('shell', 0, y, 0, 17.2, 56, 24, 17.2, 'plate');
    for (let i = 0; i < 10; i++) b.cylinder('zinc', 0, y - 24 + i * 5.55, 0, 17.916, 1.35, 24);
  }
  repeat(12, (a) =>
    polar(b, a, (g) => {
      g.box('mid', 0, -134, 17, 3.99, 178, 4.215);
      g.box('tan', 0, -42, 25.5, 2.59, 39, 2.91);
      for (let y of [-62, -85, -136, -227]) g.box('iron', 0, y, 19.61, 4.361, 5.51, 4.579);
    })
  );
  b.cylinder('iron', 0, -246, 0, 26, 25, 28, 26, 'plate');
  b.cylinder('ivory', 0, -265, 0, 18, 16, 28, 26);
  b.cylinder('zinc', 0, -359, 0, 10.08, 203, 16);
  b.cylinder('carbon', 0, -299, 0, 17, 43, 16);
  b.cylinder('ivory', 0, -378, 0, 11.74, 105, 24, 11.74, 'plate');
  for (let i = 0; i < 10; i++)
    b.cylinder(i % 2 ? 'shell' : 'iron', 0, -338 - i * 11.412, 0, 12.991, 2.086, 24);
  repeat(4, (a) =>
    polar(b, a, (g) => {
      beamGrid(g, [0, -302, 12], [0, -302, 47], 7, 9, 4, 1.1);
      g.box('slate', 0, -302, 45, 39, 48, 3);
      g.face('solar', 0, -302, 46.65, 37.2, 46.51);
      g.face('solar', 0, -302, 43.39, 36, 45, PI);
      for (let x of S) {
        g.box('shell', x * 18.99, -302, 45, 1.094, 49, 4);
        g.pipe('iron', [0, -326, 11], [x * 16, -319, 43], 0.546);
      }
      for (let j = 0; j < 5; j++) g.box('slate', 0, -322 + j * 10, 47, 37, 0.553, 0.551);
    })
  );
  b.cylinder('iron', 0, -445, 0, 25, 30, 20, 14.4);
  b.cylinder('shell', 0, -455, 0, 28.68, 6.77, 24);
  b.cylinder('brass', 0, -459, 0, 25.25, 3.26, 24);
  use(p, b);
}
function tankFarm(p) {
  const b = new Forge('Cryogenic rack');
  b.cylinder('iron', 0, -641, 0, 14, 365, 20);
  for (let y of [-472, -574, -676]) {
    b.cylinder('iron', 0, y, 0, 41, 8, 12);
    b.cylinder('slate', 0, y + 4, 0, 44.9, 6, 12);
    for (let z of S) b.ring('titanium', 0, y + z * 10, 0, 47, 60, 3.631, 6, PI / 6);
    repeat(6, (a, i) => {
      const x = xz(a, 57, y + 10),
        q = xz(a + PI / 3, 57, y + 10);
      b.beam('ivory', x, q, 3.55);
      for (let j = 0; j < 6; j++) {
        let t = v(...x).lerp(v(...q), j / 6),
          f = v(...x).lerp(v(...q), (j + 1) / 6);
        b.beam(
          'steel',
          t.toArray(),
          f
            .clone()
            .add(v(0, -20, 0))
            .toArray(),
          1.831
        );
        b.beam(
          'shell',
          t.toArray(),
          t
            .clone()
            .add(v(0, -20, 0))
            .toArray(),
          1.951
        );
        b.pipe(
          'pewter',
          t
            .clone()
            .add(v(0, 4, 0))
            .toArray(),
          t
            .clone()
            .add(v(0, -13, 0))
            .toArray(),
          1.922,
          8
        );
      }
      polar(b, a, (g) => {
        g.box('iron', 0, y, 54, 6.56, 25.678, 5.92);
        g.box('orange', 0, y + 1.51, 57.01, 5, 12.4, 0.71);
      });
    });
  }
  for (let i = 0; i < 4; i++) {
    const y = i < 3 ? -521 - i * 102 : -782;
    repeat(
      6,
      (a, j) =>
        polar(
          b,
          a,
          (g) => {
            let h = i < 3 ? 91 : 108;
            vessel(g, 0, y, 27.061, 12.338, h, 'ivory', 16, 2);
            g.pipe('zinc', [0, y - h * 0.55, 16], [0, y + h * 0.54, 16], 1.75);
            g.box('slate', 0, y, 39.614, 2.75, h * 0.632, 1.15);
            for (let k of S)
              g.pipe(
                k < 0 ? 'brass' : 'pewter',
                [k * 8.4, y - h * 0.46, 36.28],
                [k * 8.4, y + h * 0.462, 36.28],
                0.718
              );
            g.face('u-dark', 0, y + 12, 40.33, 8.1, 5);
            g.box('jasper', 0, y - h * 0.26, 39.641, 7.433, 1.29, 1.245);
          },
          0
        ),
      PI / 6
    );
  }
  b.cylinder('mid', 0, -841, 0, 27, 15, 12, 40);
  b.cylinder('ivory', 0, -849, 0, 24.8, 2.493, 20);
  use(p, b);
}
function heat(p) {
  const b = new Forge('Aft core');
  b.cylinder('steel', 0, -883, 0, 31.6, 64.05, 18, 17.08, 'plate');
  b.cylinder('mid', 0, -942, 0, 37, 76, 18, 31.71);
  b.cylinder('graphite', 0, -996, 0, 24.76, 34, 20, 37);
  for (let y of [-851, -885, -901, -917, -964, -976, -1006])
    b.cylinder(y % 2 ? 'iron' : 'shell', 0, y, 0, y < -975 ? 30.61 : y < -889 ? 38 : 27, 5.8, 24);
  use(p, b);
  const f = new Forge('Radiator vane');
  beamGrid(f, [0, -924, 28], [0, -944, 111], 14, 16, 7, 2.05, 'zinc');
  f.panel('mid', 0, -934, 63, 11, 44, 70, 0, 0.231);
  for (let s of S) {
    f.beam('shell', [s * 7, -884, 20], [s * 7, -947, 108], 4.56);
    f.beam('slate', [s * 6, -966, 22], [s * 6, -951, 95], 3.67);
    f.box('titanium', s * 8, -947, 88, 3.972, 26.68, 37.715);
    f.box('brass', s * 10, -947, 101, 1.38, 27.42, 3.53);
  }
  for (let j = 0; j < 13; j++) {
    const r = 47 + j * 4.8;
    f.block(j % 3 === 0 ? 'pewter' : 'iron', 0, -934.67 - j * 0.76, r, 24.12, 47 - j, 2.09, 0.56, 'metal');
  }
  f.box('red', 0, -942, 111.32, 7.24, 11.01, 2.475, 0, 0, 0, 'beacon');
  const fan = f.finish();
  repeat(6, (a, i) => orbit(p, fan, 'Vane ' + serial(i + 1), a, 0));
}
function jets(p) {
  const b = new Forge('Aft manifold');
  b.cylinder('carbon', 0, -1033, 0, 40, 40, 20, 23);
  b.cylinder('steel', 0, -1068, 0, 42, 39, 24, 42, 'plate');
  for (let y of [-1015, -1022, -1048, -1054, -1076, -1086])
    b.cylinder('zinc', 0, y, 0, y > -1030 ? 29 : 43, 3, 28);
  repeat(12, (a, i) =>
    polar(b, a, (g) => {
      g.block('mid', 0, -1062, 41, 11.644, 51, 6.86, 1.55);
      g.box('graphite', 0, -1066, 45, 8.7, 42, 2.9);
      g.face('vents', 0, -1067, 46.57, 7.26, 33.71);
      g.pipe('brass', [-5.7, -1036, 44], [-5.7, -1084, 44], 0.832);
      g.track(
        'titanium',
        [
          [1.7, -1021, 27.4],
          [1.7, -1041, 45.76],
          [1.7, -1080, 45.76],
          [1.7, -1091, 35.19],
        ],
        1.391
      );
    })
  );
  use(p, b);
  const n = new Forge('Bell');
  n.cylinder('graphite', 0, -1090, 0, 8.41, 13.5, 20, 11.735);
  n.cylinder('foil', 0, -1099, 0, 6.01, 6.449, 24, 8.321);
  const nozzle = new T.CylinderGeometry(6.54, 12.15, 23.776, 36, 3, true);
  n.mesh(nozzle, 'anodized', 'steelBlue', new T.Matrix4().makeTranslation(0, -1112.56, 0));
  const inside = new T.CylinderGeometry(11.329, 5.965, 23.776, 36, 3, true);
  const M = new T.Matrix4()
    .makeScale(-1, 1, 1)
    .multiply(new T.Matrix4().makeRotationX(PI))
    .setPosition(0, -1112.54, 0);
  inside.attributes.normal.array.forEach((x, i, arr) => (arr[i] = -x));
  n.mesh(inside, 'graphite', 'metal', M);
  for (let i = 0; i < 5; i++)
    hoop(n, i === 4 ? 'slate' : 'iron', 6.99 + 1.262 * i, -1102.3 - i * 5.55, 1.323, 1.133, 36);
  n.cylinder('black', 0, -1102, 0, 5.86, 1.01, 24);
  hoop(n, 'copper', 5, -1102.66, 0.362, 0.372, 24);
  repeat(12, (a) => {
    n.pipe('steel', xz(a, 7, -1102), xz(a, 12.15, -1124.1), 0.411, 5);
  });
  const exhaust = n.finish();
  repeat(6, (a, i) => orbit(p, exhaust, 'Nozzle ' + i, a, 26));
  place(p, exhaust, 'Nozzle core', 0, -3.87, 0);
}
