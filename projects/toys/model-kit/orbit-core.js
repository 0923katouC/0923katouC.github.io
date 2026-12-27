import {
  T,
  PI,
  D,
  TAU,
  S,
  v,
  xz,
  up,
  random,
  shades,
  map,
  grain,
  newMat,
  decal,
  group,
  Forge,
} from './orbit-works.js';
export * from './orbit-works.js';
Object.assign(shades, {
  white: 0xf0eee2,
  blanc: 0xe3e2d8,
  pewter: 0x818d98,
  titanium: 0x9da8b0,
  platinum: 0xcdcfd1,
  anodized: 0x64717d,
  graphite: 0x20252e,
  cobalt: 0x254062,
  honey: 0xd59f4f,
  foil: 0xbc8047,
  russet: 0x9c3b25,
  warning: 0xee753c,
  umber: 0x604639,
  copper: 0xa96343,
  tan: 0xbcb2a1,
  soot: 0x3a3637,
  indigo: 0x1e3344,
});
newMat('mirror', { metalness: 0.8, roughness: 0.27 });
newMat('ceramic', { metalness: 0.12, roughness: 0.61 });
newMat('rubber', { metalness: 0.06, roughness: 0.84 });
newMat('steelBlue', { metalness: 0.62, roughness: 0.35 });
newMat('porthole', { emissive: 0xf4c891, emissiveIntensity: 1.34 });
newMat('cyan', { emissive: 0x39caff, emissiveIntensity: 1.86 });
const pv = map(1024, 1024, (c, w, h) => {
  c.fillStyle = '#111921';
  c.fillRect(0, 0, w, h);
  for (let j = 0; j < 20; j++)
    for (let i = 0; i < 8; i++) {
      let x = i * 128,
        y = j * 51.2;
      c.fillStyle = 'hsl(' + (212 + random() * 18) + ' 35% ' + (18 + random() * 9) + '%)';
      c.fillRect(x + 1.1, y + 1, 126, 49);
      c.fillStyle = '#80abd158';
      for (let k = 0; k < 21; k++) c.fillRect(x + 2 + k * 6, y + 2, 0.88, 47);
      c.fillStyle = '#a0b5c196';
      c.fillRect(x + 1, y + 49, 126, 1.22);
      c.fillRect(x + 64, y + 2, 1, 46);
    }
  grain(c, w, h, 8);
});
newMat('solar', { map: pv, metalness: 0.53, roughness: 0.31, side: T.DoubleSide });
newMat(
  'thermal',
  {
    map: map(512, 512, (c, w, h) => {
      c.fillStyle = '#8f6845';
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 9; i++)
        for (let j = 0; j < 12; j++) {
          let x = i * 57,
            y = j * 42.7,
            n = Math.floor(44 + random() * 21);
          c.fillStyle = 'hsl(31 48% ' + n + '%)';
          c.fillRect(x + 1, y + 1, 55, 40);
          for (let k = 0; k < 9; k++) {
            c.lineWidth = 0.42;
            c.strokeStyle = random() > 0.5 ? '#fff5c880' : '#33281770';
            c.beginPath();
            c.moveTo(x + random() * 53, y + 3);
            c.lineTo(x + random() * 55, y + 39);
            c.stroke();
          }
        }
      grain(c, w, h, 32);
    }),
    metalness: 0.69,
    roughness: 0.48,
  },
  14
);
newMat('vents', {
  map: map(512, 512, (c, w, h) => {
    c.fillStyle = '#171d22';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 27; i++) {
      c.fillStyle = '#545963';
      c.fillRect(3, i * 19, 505, 7);
      c.fillStyle = '#aeb9c1';
      c.fillRect(3, i * 19, 505, 2);
    }
    for (let i = 0; i <= 4; i++) {
      c.fillStyle = '#232830';
      c.fillRect(i * 128 - 3, 0, 7, h);
    }
  }),
  metalness: 0.42,
  roughness: 0.45,
});
decal(
  'iss',
  [
    ['UEG', 0.4, 0.91, 0.9],
    ['INTERNATIONAL   SPACE   STATION', 0.895, 0.141],
  ],
  512,
  304
);
decal(
  'navName',
  [
    ['NAVIGATOR', 0.31, 0.65],
    ['领 航 员 国 际 空 间 站', 0.819, 0.264],
  ],
  1024,
  256
);
decal(
  'cwName',
  [
    ['COUNTERWEIGHT', 0.31, 0.55],
    ['顶 端 配 重 站    /    9 0 0 0 0', 0.8, 0.276],
  ],
  1024,
  256
);
decal(
  'deck17',
  [
    ['DECK  17', 0.33, 0.676],
    ['UEG-PSS  LAUNCH', 0.813, 0.236],
  ],
  512,
  218
);
decal('warn', [['C A U T I O N', 0.52, 0.81, 0.93, '#b2371a']], 512, 86, '#d7d5c8');
decal(
  'stencil',
  [
    ['III I II  III I IIIII  II I II', 0.364, 0.463],
    ['UEG  •  PRESSURE     00841', 0.807, 0.158],
  ],
  256,
  96
);
decal(
  'u-dark',
  [
    ['UEG', 0.4, 0.935, 0.96, '#18232b'],
    ['S P A C E    D I V I S I O N', 0.885, 0.162, 0.93, '#273641'],
  ],
  512,
  322
);
decal(
  'cw-dark',
  [
    ['CW-01', 0.388, 0.754, 0.891, '#26313a'],
    ['S E    /    T E R M I N A L', 0.856, 0.211, 0.823, '#26313a'],
  ],
  512,
  245
);
decal('dock', [['01', 0.5, 1.12]], 256, 262);
export const asset = new T.Group(),
  units = [],
  motions = {},
  offsets = [],
  pivots = [],
  refs = [],
  steps = [];
export const smooth = (q, start = 0, end = 1) => {
  const x = T.MathUtils.clamp((q - start) / (end - start), 0, 1);
  return x * x * (3 - 2 * x);
};
export const serial = (n) => String(n).padStart(2, '0');
export function unit(parent, id, title, info, offset = [0, 0, 0]) {
  const g = group(parent, id);
  g.userData = { code: id, label: title, notes: info, offset };
  units.push(g);
  if (offset.some((q) => q)) offsets.push([g, v(...offset)]);
  return g;
}
export function use(p, block) {
  const o = block.finish();
  p.add(o);
  return o;
}
export function rig(key, nodes, fn) {
  (motions[key] ??= []).push({ nodes, fn });
  fn(0);
  for (let o of nodes) {
    o.userData.drive = key;
    if (!pivots.includes(o)) pivots.push(o);
  }
}
export function pose(key, t) {
  for (let m of motions[key] || []) m.fn(t);
}
const spread = [];
export function collectOffsets() {
  asset.traverse((o) => {
    if (o.userData.separation) spread.push([o, o.position.clone(), v(...o.userData.separation)]);
  });
}
export function explode(f) {
  for (let [o, delta] of offsets) o.position.copy(delta).multiplyScalar(f);
  for (let [o, p, d] of spread) o.position.copy(p).addScaledVector(d, f);
}
export function animations() {
  const clips = [];
  for (let k of Object.keys(motions)) {
    const nodes = Array.from(new Set(motions[k].flatMap((q) => q.nodes))),
      n = k === 'spin' ? 180 : 90;
    const ts = [],
      samples = nodes.map(() => [[], [], []]);
    for (let i = 0; i <= n; i++) {
      pose(k, i / n);
      ts.push(((k === 'spin' ? 36 : k === 'dock' ? 6 : 5) * i) / n);
      nodes.forEach((o, j) =>
        [o.position, o.quaternion, o.scale].forEach((a, b) => samples[j][b].push(...a.toArray()))
      );
    }
    let tracks = [];
    nodes.forEach((o, j) =>
      samples[j].forEach((a, b) => {
        let stride = b === 1 ? 4 : 3;
        if (!a.some((v, i) => Math.abs(v - a[i % stride]) > 1e-7)) return;
        const Type = b === 1 ? T.QuaternionKeyframeTrack : T.VectorKeyframeTrack;
        tracks.push(new Type(o.uuid + '.' + ['position', 'quaternion', 'scale'][b], ts, a).optimize());
      })
    );
    clips.push(new T.AnimationClip(k, -1, tracks));
    pose(k, 0);
  }
  return clips;
}
export function polar(b, a, fn, r = 0, y = 0) {
  b.local(...xz(a, r, y), a, fn);
}
export function repeat(n, fn, phase = 0) {
  for (let j = 0; j < n; j++) fn(phase + (TAU * j) / n, j);
}
export function hoop(b, k, r, y, w, h, n = 128, m = 'metal') {
  b.ring(k, 0, y, 0, r - w / 2, r + w / 2, h, n, 0, TAU, m);
}
export function arc(b, k, r, y, w, h, angle, span, steps = 9, m = 'metal') {
  b.ring(k, 0, y, 0, r - w / 2, r + w / 2, h, steps, PI / 2 - angle - span / 2, span, m);
}
export function boltRing(b, r, y, n, w, k = 'zinc', h = 0.4) {
  repeat(n, (a) => b.cylinder(k, ...xz(a, r, y), w, h, 6));
}
export function pipeArc(b, k, r, y, rt, angle, span, n = 16) {
  const p = [];
  for (let i = 0; i <= n; i++) p.push(xz(angle + (i / n - 0.5) * span, r, y));
  b.track(k, p, rt, 8);
}
export function along(b, k, p, q, d, n = 6) {
  b.pipe(k, p, q, d / 2, n);
}
export function rib(b, k, p, q, t, w) {
  const a = v(...p),
    u = v(...q).sub(a),
    n = u.length();
  b.pipe(
    k,
    a
      .clone()
      .addScaledVector(u, t - (w / n) * 0.31)
      .toArray(),
    a
      .clone()
      .addScaledVector(u, t + (w / n) * 0.31)
      .toArray(),
    w,
    8
  );
}
export function vessel(b, x, y, z, r, h, paint = 'ivory', n = 16, level = 1) {
  let u = h - 1.58 * r;
  b.cylinder(paint, x, y, z, r, u, n, r, 'plate');
  for (let s of S) {
    b.cylinder('iron', x, y + s * u * 0.487, z, r * 1.03, r * 0.15, n);
    b.cylinder('shell', x, y + s * u * 0.424, z, r * 1.028, r * 0.1, n);
    b.cylinder(
      paint,
      x,
      y + s * (u * 0.5 + 0.216 * r),
      z,
      s > 0 ? r : r * 0.812,
      r * 0.434,
      n,
      s > 0 ? r * 0.812 : r
    );
    b.cylinder(
      paint,
      x,
      y + s * (u * 0.5 + 0.545 * r),
      z,
      s > 0 ? r * 0.818 : r * 0.43,
      r * 0.239,
      n,
      s > 0 ? r * 0.43 : r * 0.818
    );
    b.cylinder('iron', x, y + s * (u * 0.5 + 0.715 * r), z, r * 0.327, r * 0.174, n);
    if (level > 1) b.cylinder('brass', x, y + s * u * 0.368, z, r * 1.031, r * 0.049, n);
  }
  if (level > 1)
    for (let i of [-1, 0, 1]) b.cylinder('slate', x, y + i * u * 0.205, z, r * 1.008, r * 0.039, n);
}
export function boxPanel(b, x, y, z, w, h, s = 1, finish = 'shell') {
  b.block('deep', x, y, z, w, 1.2 * s, h, Math.min(w, h) * 0.11, 'metal');
  b.block(finish, x, y + 0.66 * s, z, w * 0.921, 0.33 * s, h * 0.931, Math.min(w, h) * 0.081);
  for (let f of S)
    for (let j of S)
      b.cylinder('iron', x + f * w * 0.391, y + 0.91 * s, z + j * h * 0.361, 0.223 * s, 0.248 * s, 6);
  b.box('mid', x, y + 0.908 * s, z + h * 0.224, w * 0.49, 0.208 * s, 0.419 * s);
}
export function beamGrid(b, A, B, w, h, count, bar, paint = 'zinc') {
  // Longitudinal members in a frame normal to the line of thrust.
  let a = v(...A),
    d = v(...B).sub(a),
    ex = v(1, 0, 0);
  if (Math.abs(d.clone().normalize().dot(ex)) > 0.96) ex.set(0, 0, 1);
  let z = d.clone().normalize(),
    ey = z.clone().cross(ex).normalize();
  ex = ey.clone().cross(z);
  const p = (t, i, j) =>
    a
      .clone()
      .addScaledVector(d, t)
      .addScaledVector(ex, i * w * 0.5)
      .addScaledVector(ey, j * h * 0.5)
      .toArray();
  for (let i of S) for (let j of S) b.beam(paint, p(0, i, j), p(1, i, j), bar);
  for (let i = 0; i < count; i++) {
    const t = i / count,
      f = (i + 1) / count,
      l = i % 2 ? 1 : -1;
    for (let s of S) {
      b.beam('mid', p(t, s, l), p(f, s, -l), bar * 0.61);
      b.beam('mid', p(t, l, s), p(f, -l, s), bar * 0.64);
      b.beam('steel', p(t, s, 1), p(t, s, -1), bar * 0.87);
      b.beam('steel', p(t, 1, s), p(t, -1, s), bar * 0.87);
    }
  }
}
export function serialPanel(b, id, x, y, z, w, a = 0) {
  const k = 'Stencil ' + id;
  decal(k, [[id, 0.476, 0.98, 0.91]], 256, 128);
  b.face(k, x, y, z, w, w * 0.482, a);
}
export function slideJoint(p, key, id, A, target, B, r, h, l) {
  const u = group(p, id + '_Case', ...A),
    w = group(p, id + '_Rod');
  const base = new Forge(id + '_Bore'),
    rod = new Forge(id + '_Stem');
  base.cylinder('iron', 0, h / 2, 0, r, h, 16);
  base.cylinder('shell', 0, h * 0.477, 0, r * 1.022, h * 0.701, 16);
  for (let t of [0.077, 0.228, 0.81, 0.93, 1])
    base.cylinder(t === 0.81 ? 'brass' : 'zinc', 0, h * t, 0, r * 1.144, r * 0.465, 16);
  rod.cylinder('platinum', 0, -l * 0.5, 0, r * 0.672, l, 16, r * 0.672, 'mirror');
  for (const b of [base, rod]) {
    b.cylinder('titanium', 0, 0, 0, r * 1.54, 2.9 * r, 16, r * 1.54, 'metal', 0, PI / 2);
    for (let s of S)
      b.cylinder('iron', s * r * 1.558, 0, 0, r * 0.881, r * 0.31, 12, r * 0.881, 'metal', 0, PI / 2);
  }
  use(u, base);
  use(w, rod);
  let xf = new T.Matrix4(),
    angle = new T.Vector3();
  function solve() {
    let cur = target;
    xf.identity();
    while (cur !== p) {
      cur.updateMatrix();
      xf.premultiply(cur.matrix);
      cur = cur.parent;
    }
    w.position.copy(v(...B)).applyMatrix4(xf);
    angle.subVectors(w.position, u.position);
    u.quaternion.setFromUnitVectors(up, angle.normalize());
    w.quaternion.copy(u.quaternion);
  }
  rig(key, [u, w], solve);
  refs.push({ id, u, w, h, l, A, B, target, parent: p });
}
