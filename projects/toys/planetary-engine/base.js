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
} from './works.js';
import { AXIS, sectionNames, dimensions, ENGINE_X, PEAK_X, blend, interpolate } from './scale.mjs';
export * from './works.js';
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
Object.assign(shades, {
  snow: 0xdfebf2,
  white: 0xe5eaee,
  silver: 0x9da9b2,
  limestone: 0xabb2b6,
  zinc: 0x94a3ab,
  smoke: 0x677682,
  slate: 0x657886,
  blue: 0x304e67,
  bronze: 0xa06834,
  copper: 0xc88542,
  warm: 0xe8a046,
  honey: 0xffb546,
  umber: 0x633729,
  oxide: 0x8e4334,
  brick: 0xb34327,
  navy: 0x0e1c28,
  rubber: 0x111820,
  ice: 0xc2e3ff,
  graphite: 0x2a3340,
  soot: 0x1b2229,
  steel: 0x435666,
  iron: 0x283644,
  sand: 0xab937c,
});
materials.plate.tile = 425;
materials.floor.tile = 530;
materials.plate.roughness = 0.56;
newMat('brushed', { metalness: 0.75, roughness: 0.32 });
newMat('enamel', { metalness: 0.23, roughness: 0.49 });
newMat('basalt', { metalness: 0.04, roughness: 0.92 });
newMat('bronze', { metalness: 0.64, roughness: 0.39 });
newMat('black', { metalness: 0.32, roughness: 0.8 });
newMat('alloy', { metalness: 0.42, roughness: 0.47 });
newMat('neon', { emissive: 0xff8722, emissiveIntensity: 2.15 });
newMat('blueLamp', { emissive: 0x5dd7ff, emissiveIntensity: 1.45 });
newMat('arc', { emissive: 0x16b5ff, emissiveIntensity: 1.35, roughness: 0.26 });
newMat('dock', { emissive: 0xffad52, emissiveIntensity: 0.75 });
newMat(
  'armour',
  {
    metalness: 0.32,
    roughness: 0.54,
    map: map(1024, 1024, (c, w, h) => {
      c.fillStyle = '#dadee4';
      c.fillRect(0, 0, w, h);
      for (let j = 0; j < 8; j++)
        for (let i = 0; i < 10; i++) {
          const x = 102.4 * i,
            y = 128 * j;
          let f = Math.floor(181 + random() * 63);
          c.fillStyle = 'rgb(' + f + ',' + (f + 1) + ',' + (f + 4) + ')';
          c.fillRect(x + 1, y + 1, 100, 126);
          c.strokeStyle = '#171f2874';
          c.lineWidth = 1.7;
          c.strokeRect(x + 1, y + 1, 100, 126);
          c.fillStyle = '#434b55a5';
          for (const t of [4, 95]) for (let k = 0; k < 5; k++) c.fillRect(x + t, y + 5 + k * 28, 2.2, 2.1);
          if (random() > 0.46) {
            c.fillStyle = '#525b6277';
            for (let k = 0; k < 9; k++) c.fillRect(x + 12 + k * 3, y + 98, 1.72, 16);
          }
          if (random() > 0.48) {
            c.fillStyle = '#717a8275';
            c.fillRect(x + 61, y + 14, 25, 37);
            c.fillStyle = '#343e4675';
            c.fillRect(x + 65, y + 19, 18, 6);
          }
        }
      for (let j = 0; j < 980; j++) {
        c.fillStyle = '#4b3a2522';
        c.fillRect(random() * w, random() * h, random() * 6, random() * 160);
      }
      grain(c, w, h, 19);
    }),
  },
  780
);
const city = map(1024, 512, (c, w, h) => {
  c.fillStyle = '#283847';
  c.fillRect(0, 0, w, h);
  for (let row = 0; row < 16; row++)
    for (let i = 0; i < 40; i++) {
      let x = i * 25.6,
        y = row * 32;
      c.fillStyle = ['#151e2a', '#19232a', '#1d2938', '#29343e'][Math.floor(random() * 4)];
      c.fillRect(x + 1, y + 1, 24, 29);
      if (random() < 0.53) {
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
    emissive: 0xffdbb2,
    emissiveIntensity: 1.6,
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
  '#c9d3d6'
);
decal(
  'yard',
  [
    ['MINERAL FEED', 0.402, 0.55, 0.87, '#211e1b'],
    ['INDUSTRIAL  /  TRANSFER', 0.821, 0.168, 0.82, '#211e1b'],
  ],
  1024,
  245,
  '#e8ac59'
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
export function hydraulic(parent, base, hinge, tip, tag) {
  const g = group(parent, 'Ram_' + tag),
    p = group(parent, 'Piston_' + tag),
    a = v(...base),
    end = v(...tip);
  const len = a.distanceTo(end.clone().add(hinge.position)),
    span = len * 0.58;
  const b = new Forge('Sleeve');
  b.cylinder('steel', 0, span / 2, 0, 35, span, 12);
  for (let t of [0.04, 0.15, 0.85, 0.93, 0.99]) b.cylinder('silver', 0, t * span, 0, 41, 11, 12);
  b.cylinder('warm', 0, 0.92 * span, 0, 42, 9, 12);
  g.add(b.finish());
  const q = new Forge('Polished rod');
  q.cylinder('silver', 0, -0.305 * len, 0, 19, 0.61 * len, 12, 19, 'brushed');
  q.cylinder('iron', 0, 0, 0, 31, 76, 12, 31, 'metal', 0, PI / 2);
  p.add(q.finish());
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
  materials.arc.emissiveIntensity = 0.24 + throttle * 6.7;
  materials.blueLamp.emissiveIntensity = 0.877 + throttle * 2.9;
  materials.neon.emissiveIntensity = 1.61 + throttle * 1.39;
  const d = dimensions(q.type);
  drive.scale.set(d.x, d.y, d.x);
}
