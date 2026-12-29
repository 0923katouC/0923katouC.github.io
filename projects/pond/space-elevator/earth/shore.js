import {
  PI,
  D,
  TAU,
  S,
  xz,
  random,
  choose,
  map,
  place,
  orbit,
  oct,
  Forge,
  towers,
  waterfront,
  coast,
} from './works.js';
import { crane, stack } from './civil.js?v=20261230pe1';
import { urban } from './environment.js?v=20261230pe1';
import { GABON, TYPES } from '../../../toys/planetary-engine/scale.mjs?v=20261230pe1';
const inland = 119 * D;
function city() {
  const b = new Forge('Libreville');
  let colors = [0x7d827e, 0x827e73, 0x838382, 0x9c9388, 0xb2b1a6, 0x53595d, 0xbab6ab, 0x9b8479, 0xa4a294];
  for (let i = 0; i < urban.length; i += 3) {
    let x = urban[i],
      z = urban[i + 2],
      y = urban[i + 1],
      r = Math.hypot(x, z);
    let dx = x * Math.cos(inland) - z * Math.sin(inland),
      dz = x * Math.sin(inland) + z * Math.cos(inland);
    if (
      (dz < 3650 && Math.abs(dx) < 5100) ||
      (Math.abs(dx) < 100 && dz < 8640) ||
      (dx > 1720 && dx < 2630 && dz < 5050) ||
      Math.hypot(x - GABON.east, z - GABON.south) < TYPES.drive.diameter * 0.5 + 65 ||
      r < 3710
    )
      continue;
    let h = 8 + random() * 34 + Math.pow(random(), 16) * (dz < 5700 ? 170 : 60);
    let w = 17 + random() * 24,
      d = 22 + random() * 27;
    let a = inland + Math.sin(Math.floor(dx / 880) + Math.floor(dz / 460)) * 0.72;
    b.box(choose(colors), x, y + h * 0.36 - 6, z, w, h * 1.26 + 14, d, a, 0, 0, 'city');
    if (h > 72) {
      b.box('mid', x, y + h * 0.978, z, w * 0.706, 14, d * 0.72, a);
      for (let j = 1; j < 4; j++) b.box('iron', x, y + h * 0.24 * j, z, w + 0.41, 1.5, d + 0.83, a);
    }
  }
  coast.add(b.finish(false));
  const c = new Forge('Reclaimed waterfront');
  for (let i = -7; i <= 7; i++) {
    let X = i * 558,
      H = 12 + random() * 10;
    c.block('zinc', X, 0, 4050, 585, 2 * H, 1495 + random() * 300, 32, 'floor');
    c.box('iron', X, H + 0.84, 3491, 575, 3, 73);
    c.box('slate', X + 269, H, 3801, 28, 2, 526);
    for (let k of S) c.box('mark', X, H + 3, 3491 + k * 28, 557, 0.54, 0.97);
    if (i === 0 || (i > 2 && i < 6)) continue;
    for (let u = 0; u < 3; u++) {
      let x = X + (u - 1) * 146;
      c.panel(choose(['slate', 'shell', 'ivory', 'mid', 'steel']), x, H + 22, 3716, 128, 54, 282);
      c.panel('ivory', x, H + 50, 3716, 137, 5, 291);
      for (let j = 0; j < 7; j++) c.box('mid', x, H + 53, 3597 + j * 39, 73, 3, 12);
      c.box('deep', x, H + 15, 3574, 94, 30, 4);
    }
    for (let j = 0; j < 7; j++)
      for (let k of S) {
        let x = X + (j - 3) * 72;
        c.box(choose(colors), x, H + 12, 3870 + 120 * k, 67, random() * 86 + 37, 77);
      }
  }
  // Coastal airfield on an artificial spit, parallel to the existing coast.
  c.block('mid', 2320, -4, 3770, 4184, 61, 772, 133, 'floor');
  c.box('carbon', 2311, 27.9, 3600, 3715, 3, 127);
  for (let i = 0; i < 60; i++) c.box('mark', 526 + i * 60, 29.68, 3600, 34, 0.47, 2.35);
  for (let s of S) {
    c.box('snow', 2311, 29.56, 3600 + 53 * s, 3696, 0.51, 1.5);
    for (let i = -4; i <= 4; i++) c.box('ivory', 2311 + 1728 * s, 29.84, 3600 + i * 9, 112, 0.65, 6);
  }
  for (let j = 0; j < 8; j++) {
    let x = 773 + j * 428;
    c.panel('shell', x, 52, 3976, 203, 68, 167);
    c.box('ivory', x, 91, 3976, 216, 13, 180);
    c.box('carbon', x, 52, 3888, 172, 59, 10);
  }
  for (let x of [1259, 3491]) {
    c.cylinder('slate', x, 96, 3770, 19, 139, 10, 12);
    c.cylinder('iron', x, 164, 3770, 34, 23, 10, 47);
    c.cylinder('ivory', x, 181, 3770, 47, 10, 10);
  }
  let g = c.finish(false);
  g.rotation.y = inland;
  coast.add(g);
}
function harbour() {
  const b = new Forge('Tidal barrier');
  const barrier = (a, end, r, width, height) => {
    let n = Math.ceil((end - a) / 2);
    function line(k, y, w, h, R = r) {
      b.ring(k, 0, y, 0, R - w / 2, R + w / 2, h, n, PI / 2 - end * D, (end - a) * D);
    }
    line('steel', height * 0.5 - 22, width + 22, height + 44);
    line('zinc', height - 2, width, 8);
    line('iron', height + 3, width * 0.62, 3);
    line('shell', height + 5.5, 6, 5, r - width * 0.48);
    line('shell', height + 6, 6, 6, r + width * 0.48);
    for (let i = a; i < end; i += 5) {
      const az = i * D;
      b.local(...xz(az, r), az, (z) => {
        z.block('slate', 0, 12, 0, 29, 28, width + 48, 6);
        z.cylinder('steel', 0, height + 18, 0, 2.7, 32, 6);
        z.box('red', 0, height + 36, 0, 3.82, 4, 3.82, 0, 0, 0, 'beacon');
      });
    }
  };
  barrier(11, 88, 3034, 154, 23);
  barrier(88, 182, 3019, 321, 27);
  barrier(182, 224, 3035, 126, 21);
  barrier(249, 317, 3146, 92, 19);
  barrier(-29, 9, 3137, 128, 22);
  // Deepwater gate, signal towers and mooring fingers.
  for (let a of [11, 224, 249, 317, -29, 8]) {
    b.local(...xz(a * D, 3101), a * D, (g) => {
      g.block('mid', 0, 12, 0, 91, 39, 208, 11);
      g.block('ivory', 0, 33, 17, 32, 9, 32, 2);
      g.cylinder('slate', 0, 63, 0, 12, 72, 10, 6);
      g.cylinder('jasper', 0, 92, 0, 9, 16, 12, 10);
      g.ball('mark', 0, 102, 0, 5, 'glow');
    });
  }
  for (let i = 0; i < 18; i++) {
    const theta = (252 + i * 3.28) * D;
    b.local(...xz(theta, 3173), theta, (g) => {
      let span = i % 5 === 0 ? 412 : 97;
      g.box('slate', 0, 12, span / 2, 28, 19, span);
      g.box('iron', 0, 17, span, 71, 12, 32);
    });
  }
  waterfront.add(b.finish());
  const fc = crane();
  for (let j of [0, 1, 2]) {
    const a = (-26 + j * 120) * D;
    const b = new Forge('Cargo wharf');
    b.block('steel', 0, 7, 2075, 391, 47, 593, 61);
    b.block('slate', 0, 31, 2075, 394, 9, 595, 64, 'floor');
    b.box('mid', 0, 46, 1564, 63, 17, 589, -0.01, -0.184);
    b.beam('iron', [0, 130, 1254], [0, 31, 1857], 38, 74);
    for (let i = 0; i < 4; i++) {
      b.block('carbon', 0, 45, 1313 + 127 * i, 63, 115 - 18 * i, 62, 8);
      b.box('steel', -319, 12, 1884 + i * 113, 311, 13, 42);
      for (let k of [230, 417]) b.cylinder('mid', -k, 10, 1884 + i * 113, 8, 34, 8);
    }
    b.block('iron', 0, 67, 1898, 179, 89, 83, 7);
    for (let i = 0; i < 5; i++) b.box('slate', 0, 46 + 15 * i, 1898, 189, 3, 96);
    for (let i = 0; i < 4; i++)
      for (let k of S) {
        b.cylinder('ivory', k * 103, 60, 1997 + i * 53, 24.51, 51, 16);
        b.cylinder('zinc', k * 103, 85, 1997 + i * 53, 24.61, 3, 16);
        b.cylinder('ivory', k * 103, 87, 1997 + i * 53, 15.46, 4, 16, 5);
      }
    for (let i = 0; i < 3; i++) stack(b, -68 + i * 56, 35, 2215, 12, 7, 4);
    for (let i = 0; i < 5; i++) b.box('iron', -169 + i * 85, 13, 2342, 22, 44, 61);
    const q = b.finish();
    q.rotation.y = a;
    waterfront.add(q);
    for (let i = 0; i < 4; i++) place(q, fc, 'Dock crane ' + i, 157, 35, 1882 + i * 133, 1.48 - i * 0.153);
  }
}
function shipping() {
  const boat = new Forge('Container carrier');
  boat.loft('carbon', [
    [-9, oct(37, 224, 15)],
    [8, oct(46, 245, 22)],
    [15, oct(46, 245, 22)],
  ]);
  boat.block('jasper', 0, 1, 0, 46, 7, 242, 21, 'metal');
  boat.block('iron', 0, 15, 0, 45, 2.1, 242, 17);
  boat.panel('ivory', 0, 29, -81, 27, 35, 26);
  boat.box('deep', 0, 43, -81, 45, 5.31, 32);
  boat.box('ivory', 0, 47, -81, 48, 3.9, 36);
  boat.cylinder('zinc', 0, 57, -82, 1, 26, 6);
  boat.cylinder('jasper', 0, 33, -102, 5, 44, 6);
  for (let x of [-17, -8.5, 0, 8.5, 17])
    for (let i = 0; i < 10; i++) {
      let h = 7 + random() * 16;
      boat.box(
        choose(['jasper', 'brass', 'red', 'sky', 'slate']),
        x,
        16 + h / 2,
        -52 + i * 16,
        8.03,
        h,
        15.64
      );
    }
  let ship = boat.finish();
  for (let [a, r, h] of [
    [-31, 2126, 0],
    [27, 1928, 14],
    [88, 2199, 0],
    [145, 1950, 15],
    [-79, 2481, 51],
    [-54, 2803, 38],
    [-35, 4826, -38],
    [-49, 6186, 32],
    [-92, 7286, 83],
    [17, 3990, 157],
    [3, 5106, 133],
    [233, 3862, 9],
    [312, 3700, 39],
  ]) {
    orbit(waterfront, ship, 'Carrier', a * D, r, 0, h * D);
  }
}
export function landscape() {
  city();
  harbour();
  shipping();
}
