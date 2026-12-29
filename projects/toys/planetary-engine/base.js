import {
  T,
  PI,
  TAU,
  D,
  S,
  v,
  xz,
  group,
  newMat,
  materials,
  shades,
  random,
  grain,
  map,
  decal,
  Forge,
  oct,
  up,
} from './works.js?v=20261230pe1';
import {
  AXIS,
  sectionNames,
  dimensions,
  ENGINE_X,
  PEAK_X,
  blend,
  interpolate,
} from './scale.mjs?v=20261230pe1';
import { plating } from './surface.js?v=20261230pe1';
import { weatherize } from './weathering.js?v=20261230pe1';
export * from './works.js?v=20261230pe1';
export const drive = group(null, 'PLANETARY_ENGINE');
drive.position.x = ENGINE_X;
export const cradle = group(null, 'EVEREST_DEM');
cradle.position.x = PEAK_X;
export const assembly = group(null, 'ENGINE_AND_EVEREST');
assembly.add(drive, cradle);
const offsets = [0, 180, 1380, 0, 300, 2460, 4480, 6520, 5240];
export const layers = sectionNames.map(([id, label, about], i) => {
  const g = group(drive, 'E' + id);
  g.userData = { id: 'E' + id, label, about, spread: offsets[i] };
  return g;
});
export const radial = [],
  fins = [],
  sliders = [],
  actuators = [],
  cars = [],
  rotors = [],
  lamps = [],
  leaves = [];
export const every = (count, fn, offset = 0) => {
  for (let j = 0; j < count; j++) fn(offset + (TAU * j) / count, j);
};
export const around = (b, n, fn, r = 0, y = 0, a = 0) =>
  every(n, (q, i) => b.local(...xz(q, r, y), q, (g) => fn(g, i, q)), a);
export const mixColor = (a, b, t) => new T.Color(a).lerp(new T.Color(b), t).getHex();
export const code = (i) => ('0' + (i + 1)).slice(-2);
export function use(unit, b, shadow = true) {
  const g = b.finish(shadow);
  unit.add(g);
  return g;
}
export function repeatRadial(parent, proto, name, r = 0, h = 0, n = AXIS, phase = 0, explode = 0) {
  const list = [];
  every(
    n,
    (angle, i) => {
      const a = proto.clone(),
        p = xz(angle, r, h);
      a.name = name + '_' + code(i);
      a.position.set(...p);
      a.rotation.y = angle;
      parent.add(a);
      if (explode) radial.push({ a, base: v(...p), off: v(...xz(angle, explode)) });
      list.push(a);
    },
    phase
  );
  return list;
}
export const viewColor = 0x111e2a;
// Cold rolled plate, graphite refractory linings, worn galvanised steel.
// Colour is reserved for navigation lights, handling marks and the plasma.
Object.assign(shades, {
  snow: 0xc7ccce,
  white: 0xa2a8a9,
  ivory: 0x969b9b,
  shell: 0x92999b,
  silver: 0x858e93,
  limestone: 0x82878a,
  zinc: 0x747d82,
  smoke: 0x656e73,
  slate: 0x616a70,
  mid: 0x586168,
  blue: 0x414b53,
  sky: 0x74838c,
  bronze: 0x656058,
  copper: 0x72685b,
  warm: 0x887a61,
  honey: 0x978264,
  umber: 0x534a43,
  oxide: 0x644e45,
  brick: 0x664a41,
  brass: 0x807362,
  paint: 0x91805d,
  orange: 0x8e6a47,
  red: 0x823e30,
  jasper: 0x693d34,
  navy: 0x30373c,
  rubber: 0x1e2122,
  ice: 0x87a4b4,
  graphite: 0x363d42,
  soot: 0x252b2e,
  steel: 0x4d575c,
  iron: 0x393f43,
  sand: 0x7c776e,
  carbon: 0x292e31,
  deep: 0x191f23,
  black: 0x101517,
  mark: 0xbabcb7,
});
const rolled = plating(T, map);
Object.assign(materials.metal, { ...rolled, tile: 360, metalness: 0.38, roughness: 0.61, bumpScale: 0.7 });
materials.plate.tile = 305;
materials.floor.tile = 460;
materials.plate.roughness = 0.73;
materials.beacon.emissive.set(0xff4722);
materials.beacon.emissiveIntensity = 1.1;
materials.glow.emissive.set(0xffc083);
materials.glow.emissiveIntensity = 0.64;
materials.cold.emissive.set(0xc7daeb);
materials.cold.emissiveIntensity = 0.65;
newMat('brushed', { metalness: 0.64, roughness: 0.45 });
newMat('enamel', { metalness: 0.23, roughness: 0.62 });
newMat('basalt', { metalness: 0.04, roughness: 0.92 });
newMat('bronze', { metalness: 0.59, roughness: 0.53 });
newMat('black', { metalness: 0.24, roughness: 0.83 });
newMat('alloy', { metalness: 0.42, roughness: 0.58 });
newMat('neon', { emissive: 0xff9e49, emissiveIntensity: 0.9 });
newMat('blueLamp', { emissive: 0x86c0e4, emissiveIntensity: 0.46 });
newMat('arc', { emissive: 0x57c1ff, emissiveIntensity: 0.6, roughness: 0.32 });
newMat('dock', { emissive: 0xffad52, emissiveIntensity: 0.61 });
newMat('armour', { ...rolled, metalness: 0.27, roughness: 0.7 }, 655);
weatherize(T, materials);
const city = map(1024, 512, (c, w, h) => {
  c.fillStyle = '#283847';
  c.fillRect(0, 0, w, h);
  for (let row = 0; row < 16; row++)
    for (let i = 0; i < 40; i++) {
      let x = i * 25.6,
        y = row * 32;
      c.fillStyle = ['#151e2a', '#19232a', '#1d2938', '#29343e'][Math.floor(random() * 4)];
      c.fillRect(x + 1, y + 1, 24, 29);
      if (random() < 0.24) {
        c.fillStyle = random() > 0.33 ? '#f5bb82' : '#a4e1f5';
        c.fillRect(x + 4, y + 7, 13 + random() * 6, 6 + random() * 7);
      }
      c.fillStyle = '#0f1826';
      c.fillRect(x, y + 25, 25, 3);
    }
});
newMat(
  'windows',
  {
    map: city,
    emissiveMap: city,
    emissive: 0xffdbb6,
    emissiveIntensity: 1.05,
    roughness: 0.4,
    metalness: 0.18,
  },
  430
);
newMat(
  'vents',
  {
    map: map(512, 512, (c, w, h) => {
      c.fillStyle = '#16222b';
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 25; i++) {
        c.fillStyle = '#49545e';
        c.fillRect(0, i * 20.48, 512, 10);
        c.fillStyle = '#839098';
        c.fillRect(0, i * 20.48, 512, 2.45);
      }
      for (let j = 0; j < 5; j++) {
        c.fillStyle = '#161f2b';
        c.fillRect(j * 128, 0, 5, 512);
      }
    }),
  },
  280
);
decal(
  'mark_drive',
  [
    ['UEG', 0.39, 0.64, 0.85, '#202d3c'],
    ['PLANETARY ENGINE', 0.845, 0.141, 0.844, '#202d3c'],
  ],
  1024,
  420,
  '#868d8e'
);
decal(
  'yard',
  [
    ['MINERAL FEED', 0.402, 0.55, 0.87, '#211e1b'],
    ['INDUSTRIAL  /  TRANSFER', 0.821, 0.168, 0.82, '#211e1b'],
  ],
  1024,
  245,
  '#a68d65'
);
export function halo(b, k, r, y, d, h, m = 'metal', n = 112) {
  b.ring(k, 0, y, 0, r - d * 0.5, r + d * 0.5, h, n, 0, TAU, m);
}
export function bars(b, k, A, B, w, n = 4, m = 'metal') {
  const a = v(...A),
    c = v(...B),
    dir = c.clone().sub(a);
  b.pipe(k, A, B, w, 10, m);
  for (let j = 0; j <= n; j++) {
    let t = (0.18 + j) / (n + 0.36);
    const h = Math.min(0.08, (w * 0.84) / dir.length());
    b.pipe(
      'silver',
      a
        .clone()
        .lerp(c, t - h)
        .toArray(),
      a
        .clone()
        .lerp(c, t + h)
        .toArray(),
      w * 1.27,
      10,
      'brushed'
    );
  }
}
// A faceted tapered annulus or radial sector. Each profile point is [radius, height].
export function lathe(b, k, profile, n = 128, finish = 'plate', ang = 0, span = TAU) {
  const reflect = profile.concat([profile[0]]);
  const geom = new T.LatheGeometry(
    reflect.map(([r, y]) => new T.Vector2(r, y)),
    n,
    ang,
    span
  );
  const pos = geom.attributes.position,
    idx = geom.index.array;
  // Use individual faces for crisp stepped shoulders.
  const g = geom.toNonIndexed();
  g.computeVertexNormals();
  b.mesh(g, k, finish);
  geom.dispose();
  g.dispose();
}
export function outline(width, depth, cut = 4, z = 0, x = 0) {
  return oct(width, depth, cut).map(([u, t]) => [x + u, z + t]);
}
const ramParts = new Map();
export function hydraulic(parent, base, hinge, tip, tag) {
  const g = group(parent, 'Ram_' + tag),
    p = group(parent, 'Piston_' + tag),
    a = v(...base),
    end = v(...tip);
  const len = a.distanceTo(end.clone().add(hinge.position)),
    span = len * 0.58;
  if (!ramParts.has(len)) {
    const b = new Forge('Sleeve');
    b.cylinder('steel', 0, span / 2, 0, 35, span, 12);
    for (let t of [0.04, 0.15, 0.85, 0.93, 0.99]) b.cylinder('silver', 0, t * span, 0, 41, 11, 12);
    b.cylinder('warm', 0, 0.92 * span, 0, 42, 9, 12);
    const q = new Forge('Polished rod');
    q.cylinder('silver', 0, -0.305 * len, 0, 19, 0.61 * len, 12, 19, 'brushed');
    q.cylinder('iron', 0, 0, 0, 31, 76, 12, 31, 'metal', 0, PI / 2);
    ramParts.set(len, [b.finish(), q.finish()]);
  }
  const [sleeve, rod] = ramParts.get(len);
  g.add(sleeve.clone());
  p.add(rod.clone());
  g.position.copy(a);
  actuators.push({ g, p, a, hinge, end, span, len });
}
export function pose(q) {
  const open = q.flaps,
    throttle = q.power,
    dep = q.split,
    t = q.motion;
  for (const l of layers) l.position.y = l.userData.spread * dep;
  for (const { a, base, off } of radial) a.position.copy(base).addScaledVector(off, dep);
  for (const o of fins) o.rotation.x = open * 0.61;
  for (const o of sliders) o.position.y = 9585 - 278 * open;
  for (const o of leaves) o.rotation.x = 0.086 + open * 0.778;
  for (const { g, p, a, hinge, end } of actuators) {
    hinge.updateMatrix();
    const pos = end.clone().applyMatrix4(hinge.matrix);
    p.position.copy(pos);
    g.quaternion.setFromUnitVectors(up, pos.sub(a).normalize());
    p.quaternion.copy(g.quaternion);
  }
  for (const [i, o] of rotors.entries()) o.rotation.y = (i ? -0.8 : 1) * q.spin;
  for (const { o, x, z, sign, phase } of cars) {
    const u = (phase + (t * sign) / 92) % 1;
    const dist = 3150 + (u < 0 ? u + 1 : u) * 10410;
    o.position.set(x, 1040 + dist * 0.039, dist);
    o.rotation.set(-Math.atan(0.039), sign > 0 ? 0 : PI, 0, 'XYZ');
  }
  for (const { o, k } of lamps) o.visible = throttle > k;
  materials.arc.emissiveIntensity = 0.045 + throttle * 4.65;
  materials.blueLamp.emissiveIntensity = 0.13 + throttle * 1.48;
  materials.neon.emissiveIntensity = 0.53 + throttle * 0.61;
  const d = dimensions(q.type);
  drive.scale.set(d.x, d.y, d.x);
}
