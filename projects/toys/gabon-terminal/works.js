import * as T from '../../games/rooftop-reunion/vendor/three.module.min.js';
export { T };
export const PI = Math.PI,
  D = PI / 180,
  TAU = PI * 2,
  S = [-1, 1],
  up = new T.Vector3(0, 1, 0),
  v = (...p) => new T.Vector3(...p),
  xz = (a, r, y = 0) => [Math.sin(a) * r, y, Math.cos(a) * r],
  mix = (a, b, f) => a + (b - a) * f;
let seed = 19774;
export const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
export const choose = (a) => a[Math.floor(random() * a.length)];
export const shades = {
  snow: 0xf0efe5,
  ivory: 0xe0e1db,
  shell: 0xc4c9c8,
  slate: 0x9299a0,
  zinc: 0x798389,
  mid: 0x59646b,
  steel: 0x485159,
  iron: 0x333b42,
  carbon: 0x222b32,
  deep: 0x131b23,
  black: 0x070e14,
  ocean: 0x1c495b,
  brass: 0xcd9145,
  paint: 0xf6b34b,
  orange: 0xf17929,
  red: 0xd4432e,
  jasper: 0xa94732,
  sky: 0x658399,
  mark: 0xebe5d1,
  green: 0x46857a,
};
export const materials = {};
export function map(w, h, draw, repeat = true) {
  const a = document.createElement('canvas');
  a.width = w;
  a.height = h;
  draw(a.getContext('2d'), w, h);
  const tx = new T.CanvasTexture(a);
  tx.colorSpace = T.SRGBColorSpace;
  tx.anisotropy = 8;
  if (repeat) tx.wrapS = tx.wrapT = T.RepeatWrapping;
  return tx;
}
export function newMat(name, args = {}, unit) {
  let m = new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.32, roughness: 0.69, ...args });
  m.name = name;
  m.tile = unit;
  materials[name] = m;
  return m;
}
export function grain(c, w, h, n) {
  let d = c.getImageData(0, 0, w, h),
    a = d.data;
  for (let i = 0; i < a.length; i += 4) {
    let f = (random() - 0.5) * n;
    a[i] += f;
    a[i + 1] += f;
    a[i + 2] += f;
  }
  c.putImageData(d, 0, 0);
}
function metalTile(rough = false) {
  return map(1024, 1024, (c, w, h) => {
    c.fillStyle = rough ? '#93938f' : '#919399';
    c.fillRect(0, 0, w, h);
    for (let j = 0; j < 8; j++)
      for (let i = 0; i < 8; i++) {
        const x = 128 * i,
          y = 128 * j,
          f = Math.floor((rough ? 195 : 223) + random() * (rough ? 34 : 23));
        c.fillStyle = 'rgb(' + f + ',' + f + ',' + (f - 1) + ')';
        c.fillRect(x + 1, y + 1, 126, 126);
        c.fillStyle = '#ffffff91';
        c.fillRect(x + 2, y + 2, 124, 1);
        c.fillStyle = '#52536079';
        for (let a of [7, 121]) for (let b of [7, 121]) c.fillRect(x + a, y + b, 2, 2);
        if (!rough && random() < 0.19) {
          c.strokeStyle = '#30344348';
          c.strokeRect(x + 17, y + 24, 18, 35);
          c.strokeRect(x + 17, y + 41, 18, 2);
        }
        if (random() < 0.36) {
          c.fillStyle = '#3a393328';
          c.fillRect(x + 22, y + 97, 32, 4);
          c.fillRect(x + 22, y + 104, 18, 2);
        }
      }
    for (let j = 0; j < 2600; j++) {
      c.fillStyle = 'rgba(93,74,68,' + random() * 0.11 + ')';
      c.fillRect(random() * w, random() * h, random() * 5, random() * 140);
    }
    grain(c, w, h, rough ? 35 : 18);
  });
}
newMat('metal', { metalness: 0.48, roughness: 0.54 });
newMat('plate', { map: metalTile(), metalness: 0.34, roughness: 0.55 }, 62);
newMat('floor', { map: metalTile(true), metalness: 0.13, roughness: 0.91 }, 38);
newMat('glass', { metalness: 0.53, roughness: 0.19 });
newMat('beacon', { emissive: 0xff411d, emissiveIntensity: 2 });
newMat('glow', { emissive: 0xffe6ac, emissiveIntensity: 1.9 });
newMat('cold', { emissive: 0x9be6ff, emissiveIntensity: 1.2 });
newMat('line', { metalness: 0.08, roughness: 0.73, side: T.DoubleSide });
newMat('city', { metalness: 0.05, roughness: 0.91 });
export function decal(id, lines, w = 1024, h = 256, back = null) {
  if (materials[id]) return id;
  const tex = map(
    w,
    h,
    (c, w, h) => {
      if (back) {
        c.fillStyle = back;
        c.fillRect(0, 0, w, h);
      }
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      for (let [str, y, sz, width = 0.92, ink = 'white'] of lines) {
        c.save();
        c.font = '900 ' + Math.floor(sz * h) + 'px Helvetica Neue,Arial,"PingFang SC",sans-serif';
        c.fillStyle = ink;
        c.translate(w / 2, y * h);
        c.scale((width * w) / c.measureText(str).width, 1);
        c.fillText(str, 0, 0);
        c.restore();
      }
    },
    false
  );
  newMat(id, { map: tex, alphaTest: back ? 0 : 0.39, metalness: 0.06, roughness: 0.71, side: T.DoubleSide });
  return id;
}
decal(
  'ueg',
  [
    ['UEG', 0.34, 0.72, 0.87],
    ['GABON   •   01', 0.821, 0.234, 0.86],
  ],
  512,
  310
);
decal(
  'se-1',
  [
    ['SPACE   ELEVATOR', 0.29, 0.63],
    ['G A B O N    /    L A U N C H    C O M P L E X', 0.804, 0.194],
  ],
  1024,
  239
);
decal('cargo', [['C A R G O    T E R M I N A L', 0.55, 0.61]], 1024, 118);
decal('danger', [['KEEP    CLEAR', 0.52, 0.714, 0.89, '#31302b']], 512, 94, '#f6b552');
newMat('stripes', {
  map: map(512, 128, (c, w, h) => {
    c.fillStyle = '#faba53';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#262e33';
    for (let i = -1; i < 9; i++) {
      c.beginPath();
      c.moveTo(i * 64, 128);
      c.lineTo(i * 64 + 31, 128);
      c.lineTo(i * 64 + 93, 0);
      c.lineTo(i * 64 + 62, 0);
      c.fill();
    }
  }),
});
export function group(p, name, x = 0, y = 0, z = 0, a = 0) {
  let g = new T.Group();
  g.name = name;
  g.position.set(x, y, z);
  g.rotation.y = a;
  if (p) p.add(g);
  return g;
}
export function place(p, proto, name, x = 0, y = 0, z = 0, a = 0) {
  let g = proto.clone();
  g.name = name;
  g.position.set(x, y, z);
  g.rotation.y = a;
  p.add(g);
  return g;
}
export function orbit(p, proto, name, a, r, y = 0, spin = 0) {
  return place(p, proto, name, ...xz(a, r, y), a + spin);
}
const cube = new T.BoxGeometry(),
  plane = new T.PlaneGeometry(),
  sphere = new T.SphereGeometry(1, 16, 10),
  pool = new Map(),
  colCache = new Map();
const axis = new T.Vector3(),
  pt = new T.Vector3(),
  norm = new T.Vector3(),
  rot = new T.Quaternion(),
  mat = new T.Matrix4(),
  base = new T.Matrix4(),
  nmat = new T.Matrix3(),
  scl = new T.Vector3(),
  eul = new T.Euler();
function color(k) {
  if (k.isColor) return k;
  if (!colCache.has(k)) colCache.set(k, new T.Color(shades[k] ?? k));
  return colCache.get(k);
}
export function oct(w, d, c = 0.1) {
  let a = w / 2,
    b = d / 2,
    t = Math.min(c, 0.95 * a, 0.95 * b);
  return [
    [-a + t, -b],
    [a - t, -b],
    [a, -b + t],
    [a, b - t],
    [a - t, b],
    [-a + t, b],
    [-a, b - t],
    [-a, -b + t],
  ];
}
const tmp = new T.Vector3(),
  nt = new T.Vector3(),
  id = new T.Matrix4();
export class Forge {
  constructor(name) {
    this.g = group(null, name);
    this.batches = new Map();
    this.matrix = new T.Matrix4();
    this.count = 0;
  }
  local(x, y, z, ry, fn, rx = 0, rz = 0) {
    const m = this.matrix;
    this.matrix = m
      .clone()
      .multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z));
    fn(this);
    this.matrix = m;
  }
  batch(mat) {
    let m = typeof mat === 'string' ? materials[mat] : mat;
    if (!m) throw Error('Unknown finish ' + mat);
    if (!this.batches.has(m)) this.batches.set(m, { p: [], n: [], c: [], u: [], f: [] });
    return [this.batches.get(m), m];
  }
  draw(shape, k, x, y, z, w, h, d, ry, rx, rz, finish, quaternion) {
    if (quaternion) rot.copy(quaternion);
    else rot.setFromEuler(eul.set(rx, ry, rz, 'YXZ'));
    mat.multiplyMatrices(this.matrix, base.compose(pt.set(x, y, z), rot, scl.set(w, h, d)));
    return this.mesh(shape, k, finish, mat);
  }
  mesh(shape, k, finish, M = id, uvScale = 1) {
    const [a, m] = this.batch(finish),
      c = color(k);
    nmat.getNormalMatrix(M);
    const { position: P, normal: N, uv: U } = shape.attributes,
      I = shape.index?.array,
      first = a.p.length / 3;
    for (let j = 0; j < P.count; j++) {
      pt.fromBufferAttribute(P, j).applyMatrix4(M);
      norm.fromBufferAttribute(N, j).applyNormalMatrix(nmat);
      a.p.push(pt.x, pt.y, pt.z);
      a.n.push(norm.x, norm.y, norm.z);
      const b = 0.89 + norm.y * 0.076 + Math.abs(norm.x) * 0.06;
      a.c.push(c.r * b, c.g * b, c.b * b);
      if (m.map) {
        if (m.tile) {
          const A = Math.abs(norm.x),
            B = Math.abs(norm.y),
            C = Math.abs(norm.z);
          a.u.push(
            ((A > B && A > C ? pt.z : pt.x) / m.tile) * uvScale,
            ((B > A && B > C ? pt.z : pt.y) / m.tile) * uvScale
          );
        } else a.u.push(U.getX(j), U.getY(j));
      }
    }
    if (I) for (let i = 0; i < I.length; i++) a.f.push(first + I[i]);
    else for (let i = 0; i < P.count; i++) a.f.push(first + i);
    this.count++;
  }
  box(k, x, y, z, w, h, d, ry = 0, rx = 0, rz = 0, m = 'metal') {
    this.draw(cube, k, x, y, z, w, h, d, ry, rx, rz, m);
  }
  panel(k, x, y, z, w, h, d, ry = 0, rx = 0, rz = 0) {
    this.box(k, x, y, z, w, h, d, ry, rx, rz, 'plate');
  }
  face(m, x, y, z, w, h, ry = 0, rx = 0, rz = 0, k = 0xffffff) {
    this.draw(plane, k, x, y, z, w, h, 1, ry, rx, rz, m);
  }
  paint(m, x, y, z, w, d, ry = 0, k = 0xffffff) {
    this.face(m, x, y, z, w, d, ry, -PI / 2, 0, k);
  }
  cylinder(k, x, y, z, r, h, n = 16, rt = r, finish = 'metal', rx = 0, rz = 0) {
    const key = 'c' + [n, rt / r];
    if (!pool.has(key)) pool.set(key, new T.CylinderGeometry(rt / r, 1, 1, n));
    this.draw(pool.get(key), k, x, y, z, r, h, r, 0, rx, rz, finish);
  }
  ball(k, x, y, z, r, m = 'metal') {
    this.draw(sphere, k, x, y, z, r, r, r, 0, 0, 0, m);
  }
  beam(k, A, B, w, d = w, m = 'metal', n = 0) {
    const a = v(...A),
      b = v(...B),
      len = a.distanceTo(b);
    if (len < 1e-5) return;
    const shape = n > 0 ? 'rod' + n : null;
    if (n > 0 && !pool.has(shape)) pool.set(shape, new T.CylinderGeometry(0.5, 0.5, 1, n));
    const q = new T.Quaternion().setFromUnitVectors(up, axis.subVectors(b, a).normalize());
    a.lerp(b, 0.5);
    this.draw(n ? pool.get(shape) : cube, k, a.x, a.y, a.z, w, len, d, 0, 0, 0, m, q);
  }
  pipe(k, a, b, r, n = 8, m = 'metal') {
    this.beam(k, a, b, r * 2, r * 2, m, n);
  }
  track(k, points, r, n = 6) {
    for (let i = 1; i < points.length; i++) this.pipe(k, points[i - 1], points[i], r, n);
  }
  // Extrusions around an arbitrary set of closed plan contours, bottom first.
  loft(k, rings, finish = 'plate', cap = true) {
    const [a, m] = this.batch(finish),
      col = color(k),
      M = this.matrix;
    const n = rings[0][1].length;
    const tri = (a1, b1, c1, d1) => {
      let index = a.p.length / 3;
      const na = tmp.subVectors(b1, a1).cross(nt.subVectors(c1, a1)).normalize();
      let s = 0.86 + 0.095 * na.y + 0.035 * na.x;
      for (let p of d1 ? [a1, b1, c1, d1] : [a1, b1, c1]) {
        a.p.push(p.x, p.y, p.z);
        a.n.push(na.x, na.y, na.z);
        a.c.push(s * col.r, s * col.g, s * col.b);
        if (m.map) {
          const y = Math.abs(na.y) > 0.67;
          let u = y ? p.x : Math.abs(na.x) > 0.7 ? p.z : p.x;
          a.u.push(u / (m.tile || 50), (y ? p.z : p.y) / (m.tile || 50));
        }
      }
      a.f.push(index, index + 1, index + 2);
      if (d1) a.f.push(index, index + 2, index + 3);
    };
    const Q = rings.map(([h, P]) => P.map(([x, z]) => v(x, h, z).applyMatrix4(M)));
    for (let j = 1; j < Q.length; j++)
      for (let i = 0; i < n; i++) {
        const l = (i + 1) % n;
        tri(Q[j - 1][i], Q[j][i], Q[j][l], Q[j - 1][l]);
      }
    if (cap)
      for (let j of [0, Q.length - 1]) {
        const A = Q[j];
        for (let [x, y, z] of T.ShapeUtils.triangulateShape(
          rings[j][1].map((p) => new T.Vector2(...p)),
          []
        ))
          tri(A[x], A[j ? z : y], A[j ? y : z]);
      }
    this.count++;
  }
  block(k, x, y, z, w, h, d, c = 1, m = 'plate') {
    let P = oct(w, d, c).map(([a, b]) => [a + x, b + z]);
    this.loft(
      k,
      [
        [y - h / 2, P],
        [y + h / 2, P],
      ],
      m
    );
  }
  ring(k, x, y, z, r, R, h, n = 96, start = 0, span = TAU, m = 'metal') {
    // Polygon in local XZ with independent seam to keep full rings closed.
    const P = [];
    for (let i = 0; i <= n; i++) {
      let a = start + (i * span) / n;
      P.push([x + Math.cos(a) * R, z + Math.sin(a) * R]);
    }
    for (let i = n; i >= 0; i--) {
      let a = start + (i * span) / n;
      P.push([x + Math.cos(a) * r, z + Math.sin(a) * r]);
    }
    this.loft(
      k,
      [
        [y - h / 2, P],
        [y + h / 2, P],
      ],
      m
    );
  }
  finish(shadows = true) {
    for (let [m, a] of this.batches) {
      let geo = new T.BufferGeometry();
      for (let [key, list] of [
        ['position', a.p],
        ['normal', a.n],
        ['color', a.c],
        ['uv', a.u],
      ]) {
        if (!list.length) continue;
        geo.setAttribute(key, new T.Float32BufferAttribute(list, key === 'uv' ? 2 : 3));
      }
      geo.setIndex(a.f);
      geo.computeBoundingSphere();
      let mesh = new T.Mesh(geo, m);
      mesh.name = this.g.name + '_' + m.name;
      mesh.receiveShadow = true;
      mesh.castShadow = shadows && !['line', 'glow', 'beacon'].includes(m.name) && m.alphaTest === 0;
      this.g.add(mesh);
    }
    this.g.userData.pieces = this.count;
    this.batches.clear();
    return this.g;
  }
}
export const datum = 151,
  mainR = 622,
  bayR = 488,
  front = -61 * D,
  sector = (s) => front + (s * 2 * PI) / 3;
export const assets = group(null, 'GABON_SELC');
export const pier = group(assets, '01 Platform'),
  towers = group(assets, '02 Main Towers'),
  launch = group(assets, '03 Launch Towers'),
  rigs = group(assets, '04 Launch Cradles'),
  cabs = group(assets, '05 Shuttles'),
  ropes = group(assets, '06 Cable Bundles'),
  operations = group(assets, '07 Logistics'),
  waterfront = group(assets, '08 Marine Works'),
  coast = group(assets, '09 Coastal City'),
  engine = group(assets, '10 Engine Landmark'),
  geo = group(assets, '11 Terrain');
export function truss(b, A, B, w, depth, steps, k = 'steel') {
  let P = v(...A),
    Q = v(...B),
    axis = Q.clone().sub(P).normalize(),
    right = axis.clone().cross(up);
  if (right.lengthSq() < 0.001) right.set(1, 0, 0);
  right.normalize();
  let normal = axis.clone().cross(right).normalize();
  let arr = (t, x, y) =>
    P.clone()
      .lerp(Q, t)
      .addScaledVector(right, (x * w) / 2)
      .addScaledVector(normal, (y * w) / 2)
      .toArray();
  for (let x of S) for (let y of S) b.beam(k, arr(0, x, y), arr(1, x, y), depth);
  for (let i = 0; i < steps; i++) {
    let t = i / steps,
      u = (i + 1) / steps,
      a = i % 2 ? 1 : -1;
    for (let s of S) {
      b.beam(k, arr(t, a, s), arr(u, -a, s), depth * 0.6);
      b.beam(k, arr(t, s, a), arr(u, s, -a), depth * 0.6);
    }
  }
}
