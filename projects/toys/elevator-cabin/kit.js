import * as T from '../../games/rooftop-reunion/vendor/three.module.min.js';
import { mergeGeometries } from '../../pond/space-elevator/geometry.js';
export { T };
export const pi = Math.PI,
  rad = pi / 180,
  signs = [-1, 1],
  up = new T.Vector3(0, 1, 0),
  V = (a) => new T.Vector3(...a);
export const mix = (a, b, t) => a + (b - a) * t,
  tween = (f, a = 0, b = 1) => {
    let q = Math.min(1, Math.max(0, (f - a) / (b - a)));
    return q * q * (3 - 2 * q);
  };
export const root = new T.Group();
root.name = 'SEV-03';
export const parts = [],
  moves = {},
  explodeList = [],
  finishes = {};
const mats = {};
// Colours are specified in sRGB. All maps and markings are generated locally.
function material(k, c, m = 0.3, r = 0.48, extra = {}) {
  const mat = new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...extra });
  mat.name = k;
  return (mats[k] = mat);
}
let seed = 5724;
const rand = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
function mapCanvas(w, h, draw, repeat = false) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext('2d');
  draw(c, w, h);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 8;
  if (repeat) tex.wrapS = tex.wrapT = T.RepeatWrapping;
  return tex;
}
function tile(shade) {
  return mapCanvas(
    1024,
    1024,
    (c, W, H) => {
      c.fillStyle = shade ? '#959592' : '#b6b4ad';
      c.fillRect(0, 0, W, H);
      for (let i = 0; i < 8; i++)
        for (let j = 0; j < 8; j++) {
          const x = i * 128,
            y = j * 128,
            n = 220 + ((rand() * 19) | 0);
          c.fillStyle = 'rgb(' + n + ',' + n + ',' + (n - 2) + ')';
          c.fillRect(x + 1, y + 1, 126, 126);
          c.strokeStyle = '#ffffffe0';
          c.lineWidth = 1.6;
          c.strokeRect(x + 2, y + 2, 123, 123);
          c.fillStyle = '#575b5f77';
          for (const a of [10, 118]) for (const b of [10, 118]) c.fillRect(x + a, y + b, 3, 3);
          if (rand() < 0.19) {
            c.font = 'bold 7px Menlo, monospace';
            c.fillText('0' + (i * 8 + j) + '   +', x + 16, y + 22);
            c.strokeStyle = '#21293525';
            c.lineWidth = 2;
            c.strokeRect(x + 14, y + 24, 34, 4);
          }
          if (rand() < 0.23) {
            c.fillStyle = '#69707726';
            c.fillRect(x + 21, y + 60, 17, 3);
            c.fillRect(x + 21, y + 65, 9, 2);
          }
        }
      let img = c.getImageData(0, 0, W, H),
        d = img.data;
      for (let i = 0; i < d.length; i += 4) {
        let v = 15 * (rand() - 0.5);
        d[i] += v;
        d[i + 1] += v;
        d[i + 2] += v;
      }
      c.putImageData(img, 0, 0);
      for (let i = 0; i < 720; i++) {
        c.fillStyle = 'rgba(91,84,72,' + rand() * 0.065 + ')';
        c.fillRect(rand() * W, rand() * H, rand() * 2, rand() * 110);
      }
    },
    true
  );
}
const whiteTile = tile(false),
  blackTile = tile(true);
for (let [k, c, m, r] of [
  ['ivory', 0xe7e7e1, 0.19, 0.46],
  ['pearl', 0xf3f3ec, 0.22, 0.38],
  ['silk', 0xcdd0cf, 0.33, 0.44],
  ['silver', 0xa3aaad, 0.62, 0.34],
  ['edge', 0x737f86, 0.55, 0.43],
  ['iron', 0x515960, 0.62, 0.38],
  ['rim', 0x30373e, 0.56, 0.39],
  ['coal', 0x1f252a, 0.39, 0.5],
  ['rubber', 0x13181d, 0.04, 0.65],
  ['gap', 0x090e13, 0.07, 0.72],
  ['gold', 0xcba061, 0.63, 0.39],
  ['bronze', 0x846339, 0.58, 0.47],
  ['sand', 0xe3bf83, 0.51, 0.39],
  ['rod', 0xb6c1c6, 0.84, 0.22],
  ['red', 0xaf3828, 0.28, 0.46],
  ['hazard', 0xed9e29, 0.32, 0.42],
  ['seat', 0x253036, 0.05, 0.72],
  ['case', 0x9a7960, 0.13, 0.72],
  ['fabric', 0xb7ad92, 0.03, 0.72],
  ['teal', 0x335a62, 0.43, 0.27],
  ['glass', 0x0d2330, 0.56, 0.15],
  ['blue', 0x147eae, 0.23, 0.23],
  ['rock', 0x35383a, 0.28, 0.58],
  ['frost', 0xaeebff, 0.18, 0.28],
])
  material(k, c, m, r);
material('tiles', 0xf6f8fa, 0.24, 0.56, { map: whiteTile });
material('armor', 0x323539, 0.33, 0.73, { map: blackTile });
material('cold', 0xc9ecff, 0.2, 0.22, { emissive: 0x78cfff, emissiveIntensity: 1.2 });
material('lamp', 0xfff7e5, 0.12, 0.18, { emissive: 0xffefcd, emissiveIntensity: 1.45 });
material('led', 0xfb4520, 0.18, 0.32, { emissive: 0xeb341b, emissiveIntensity: 1.2 });
material('amber', 0xfda528, 0.16, 0.3, { emissive: 0xff7519, emissiveIntensity: 1.1 });
material('plasma', 0xffebc1, 0.16, 0.32, { emissive: 0xffb147, emissiveIntensity: 2.5 });
material('hot', 0x89c7ff, 0.08, 0.22, { emissive: 0x379bff, emissiveIntensity: 2.4 });
export { mats };
export function mark(key, w, h, draw, metal = 0.19, trans = false) {
  let map = mapCanvas(w, h, draw);
  return material(key, 0xffffff, metal, 0.46, { map, alphaTest: trans ? 0.43 : 0 });
}
export function textMark(key, lines, ink = '#22272c', bg = null) {
  return mark(
    key,
    768,
    288,
    (c, w, h) => {
      if (bg) {
        c.fillStyle = bg;
        c.fillRect(0, 0, w, h);
      }
      c.fillStyle = ink;
      c.textAlign = 'center';
      for (let [str, y, size, scale = 0.92] of lines) {
        c.font = '900 ' + size + 'px Helvetica Neue, Arial, sans-serif';
        c.save();
        c.translate(w / 2, y);
        c.scale((w * scale) / c.measureText(str).width, 1);
        c.fillText(str, 0, 0);
        c.restore();
      }
    },
    0.1,
    !bg
  );
}
export function group(p, name, x = 0, y = 0, z = 0, ry = 0) {
  const o = new T.Group();
  o.name = name;
  o.position.set(x, y, z);
  o.rotation.y = ry;
  p.add(o);
  return o;
}
// A part is a separately selectable rigid body. Helpers within the body are baked into local coordinates.
export function part(p, name, module, x = 0, y = 0, z = 0, ry = 0, offset = null) {
  const o = group(p, name, x, y, z, ry);
  o.userData.module = module || p.userData.module;
  o.userData.id = parts.length + 1;
  parts.push(o);
  if (offset) {
    o.userData.separation = offset;
    explodeList.push([o, o.position.clone(), V(offset)]);
  }
  return o;
}
export function explode(v) {
  for (const [o, a, b] of explodeList) o.position.copy(a).addScaledVector(b, v);
}
export function move(k, objs, fn) {
  (moves[k] ??= []).push([objs, fn]);
  fn(0);
}
export function set(k, v) {
  for (let [, fn] of moves[k] || []) fn(v);
}
export function sampleClips() {
  let clips = [];
  for (const k of Object.keys(moves)) {
    const targets = Array.from(new Set(moves[k].flatMap((e) => e[0])));
    const tracks = [],
      times = [],
      samples = targets.map(() => [[], [], []]),
      n = k === 'ice' ? 90 : 60;
    for (let i = 0; i <= n; i++) {
      set(k, i / n);
      times.push((i / n) * (k === 'ice' ? 3 : 2));
      targets.forEach((o, j) => {
        for (let h = 0; h < 3; h++) samples[j][h].push(...[o.position, o.quaternion, o.scale][h].toArray());
      });
    }
    set(k, 0);
    targets.forEach((o, j) => {
      for (let h = 0; h < 3; h++) {
        const data = samples[j][h],
          stride = h === 1 ? 4 : 3;
        if (data.some((v, i) => Math.abs(v - data[i % stride]) > 1e-6)) {
          const typ = h === 1 ? T.QuaternionKeyframeTrack : T.VectorKeyframeTrack;
          tracks.push(new typ(o.uuid + '.' + ['position', 'quaternion', 'scale'][h], times, data).optimize());
        }
      }
    });
    clips.push(new T.AnimationClip(k, -1, tracks));
  }
  return clips;
}
const memo = new Map(),
  reuse = (k, fn) => {
    if (!memo.has(k)) memo.set(k, fn());
    return memo.get(k);
  };
const zAxis = new T.Vector3(0, 0, 1);
function prim(p, k, g, x, y, z, rx = 0, ry = 0, rz = 0) {
  let o = new T.Mesh(g, mats[k] || k);
  o.position.set(x, y, z);
  if (rx || ry || rz) o.rotation.set(rx, ry, rz, 'YXZ');
  p.add(o);
  return o;
}
export function box(p, k, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
  let m = prim(
    p,
    k,
    reuse('cube', () => new T.BoxGeometry()),
    x,
    y,
    z,
    rx,
    ry,
    rz
  );
  m.scale.set(w, h, d);
  return m;
}
export function face(p, k, x, y, z, w, h, ry = 0, rx = 0, rz = 0) {
  let m = prim(
    p,
    k,
    reuse('plane', () => new T.PlaneGeometry()),
    x,
    y,
    z,
    rx,
    ry,
    rz
  );
  m.scale.set(w, h, 1);
  return m;
}
export function cyl(p, k, x, y, z, r, h, n = 24, rt = r, rx = 0, ry = 0, rz = 0, open = false) {
  const ratio = rt / r;
  return prim(
    p,
    k,
    reuse('cy' + [n, ratio, open], () => new T.CylinderGeometry(ratio, 1, 1, n, 1, open)),
    x,
    y,
    z,
    rx,
    ry,
    rz
  ).scale.set(r, h, r);
}
export function disk(p, k, x, y, z, r, d, n = 20) {
  cyl(p, k, x, y, z, r, d, n, r, pi / 2);
}
export function torus(p, k, x, y, z, r, t, n = 32, rx = pi / 2, ry = 0) {
  return prim(
    p,
    k,
    reuse('tor' + [r, t, n], () => new T.TorusGeometry(r, t, 6, n)),
    x,
    y,
    z,
    rx,
    ry
  );
}
export function beam(p, k, a, b, w, d = w) {
  let A = V(a),
    B = V(b),
    mid = A.clone().lerp(B, 0.5);
  const m = box(p, k, ...mid.toArray(), w, A.distanceTo(B), d);
  m.quaternion.setFromUnitVectors(up, B.sub(A).normalize());
  return m;
}
export function pipe(p, k, a, b, r, n = 10) {
  let A = V(a),
    B = V(b),
    mid = A.clone().lerp(B, 0.5);
  const o = prim(
    p,
    k,
    reuse('bar' + n, () => new T.CylinderGeometry(1, 1, 1, n)),
    ...mid.toArray()
  );
  o.scale.set(r, A.distanceTo(B), r);
  o.quaternion.setFromUnitVectors(up, B.sub(A).normalize());
  return o;
}
export function line(p, k, points, r, n = 8) {
  for (let i = 1; i < points.length; i++) pipe(p, k, points[i - 1], points[i], r, n);
}
export function hose(p, k, points, r, n = 8) {
  const pts = points.map(V),
    g = new T.TubeGeometry(new T.CatmullRomCurve3(pts), Math.max(10, pts.length * 3), r, n, false);
  prim(p, k, g, 0, 0, 0);
}
// Polygon in X,Z, positive winding as viewed on a drawing. Each ring is [height, vertices].
export function loft(p, k, rings, bottom = true, top = true) {
  const xyz = [],
    uv = [],
    idx = [];
  let N = rings[0][1].length;
  function quad(a, b, c, d) {
    const t = xyz.length / 3;
    xyz.push(...a, ...b, ...c, ...d);
    idx.push(t, t + 1, t + 2, t, t + 2, t + 3);
    let u = V(a).distanceTo(V(b)),
      v = V(b).distanceTo(V(c));
    uv.push(0, 0, u, 0, u, v, 0, v);
  }
  for (let j = 1; j < rings.length; j++) {
    let [y1, P] = rings[j - 1],
      [y2, Q] = rings[j];
    for (let i = 0; i < N; i++) {
      const l = (i + 1) % N;
      quad([P[i][0], y1, P[i][1]], [Q[i][0], y2, Q[i][1]], [Q[l][0], y2, Q[l][1]], [P[l][0], y1, P[l][1]]);
    }
  }
  function cap([y, P], t) {
    let v = xyz.length / 3;
    for (const [x, z] of P) {
      xyz.push(x, y, z);
      uv.push(x, z);
    }
    let triangles = T.ShapeUtils.triangulateShape(
      P.map(([a, b]) => new T.Vector2(a, b)),
      []
    );
    for (const [a, b, c] of triangles) idx.push(v + a, v + (t ? c : b), v + (t ? b : c));
  }
  if (bottom) cap(rings[0], false);
  if (top) cap(rings.at(-1), true);
  const g = new T.BufferGeometry();
  g.setIndex(idx);
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return prim(p, k, g, 0, 0, 0);
}
export function oct(w, d, c = 0.1) {
  let x = w / 2,
    z = d / 2,
    s = Math.min(c, x * 0.95, z * 0.95);
  return [
    [-x + s, -z],
    [x - s, -z],
    [x, -z + s],
    [x, z - s],
    [x - s, z],
    [-x + s, z],
    [-x, z - s],
    [-x, -z + s],
  ];
}
export function extrude(p, k, P, y, d) {
  return loft(p, k, [
    [y - d / 2, P],
    [y + d / 2, P],
  ]);
}
export function deck(p, k, x, y, z, w, h, d, c = 0.1, b = 0) {
  let P = oct(w, d, c),
    a = h / 2;
  const r = b > 0 ? Math.min(a * 0.86, b, c * 0.8) : 0;
  const Q = r ? oct(w - 2 * r, d - 2 * r, Math.max(0.005, c - r * 0.56)) : null;
  const m = loft(
    p,
    k,
    r
      ? [
          [-a, Q],
          [-a + r, P],
          [a - r, P],
          [a, Q],
        ]
      : [
          [-a, P],
          [a, P],
        ]
  );
  m.position.set(x, y, z);
  return m;
}
export function panel(p, k, x, y, z, w, h, d, c = 0.1, b = 0) {
  const o = deck(p, k, x, y, z, w, d, h, c, b);
  o.rotation.x = pi / 2;
  return o;
}
export function rounded(p, k, x, y, z, w, h, d, r = 0.2, b = 0.04) {
  const ring = (l) => {
    let pts = [];
    for (let i = 0; i < 4; i++)
      for (let j = 0; j <= 4; j++) {
        let a = (i * pi) / 2 + (j * pi) / 8;
        pts.push([
          (i === 0 || i === 3 ? 1 : -1) * (w / 2 - r) + (r - l) * Math.cos(a),
          (i < 2 ? 1 : -1) * (d / 2 - r) + (r - l) * Math.sin(a),
        ]);
      }
    return pts;
  };
  let R = ring(0),
    S = ring(b);
  const m = loft(p, k, [
    [-h / 2, S],
    [-h / 2 + b, R],
    [h / 2 - b, R],
    [h / 2, S],
  ]);
  m.position.set(x, y, z);
  return m;
}
export function ring(p, k, x, y, z, r, R, h, n = 36, a = 0, span = 2 * pi) {
  let P = [];
  for (let j = 0; j <= n; j++) P.push([R * Math.cos(a + (span * j) / n), R * Math.sin(a + (span * j) / n)]);
  for (let j = n; j >= 0; j--) P.push([r * Math.cos(a + (span * j) / n), r * Math.sin(a + (span * j) / n)]);
  const m = extrude(p, k, P, 0, h);
  m.position.set(x, y, z);
  return m;
}
export function bolt(p, x, y, z, r = 0.045, k = 'iron', axis = 'z') {
  if (axis === 'z') disk(p, k, x, y, z, r, r * 0.46, 6);
  else cyl(p, k, x, y, z, r, r * 0.48, 6);
}
export function vent(p, x, y, z, w, h, n = 7, vertical = false) {
  panel(p, 'rim', x, y, z, w, h, 0.05, 0.05);
  panel(p, 'gap', x, y, z + 0.024, w - 0.08, h - 0.08, 0.02, 0.03);
  for (let i = 0; i < n; i++) {
    let t = (i + 0.5) / n - 0.5;
    box(
      p,
      'edge',
      x + (vertical ? t * (w - 0.1) : 0),
      y + (vertical ? 0 : t * (h - 0.1)),
      z + 0.052,
      vertical ? 0.027 : w - 0.09,
      vertical ? h - 0.09 : 0.026,
      0.05
    );
  }
}
// Both ends of every cylinder follow their local attachment points, without scaling the barrels.
export function actuator(p, k, label, A, target, localB, size, bodyLength, rodLength = null, mat = 'iron') {
  const a = V(A),
    b = V(localB),
    axis = new T.Vector3(),
    quat = new T.Quaternion();
  const barrel = part(p, label + '_B', p.userData.module, ...A),
    rod = part(p, label + '_R', p.userData.module);
  const L = bodyLength,
    S = rodLength ?? 0.94 * L;
  cyl(barrel, mat, 0, L * 0.51, 0, size, L, 12);
  for (let u of [0.1, 0.18, 0.9, 1])
    cyl(barrel, u === 1 ? 'edge' : 'rim', 0, u * L, 0, size * 1.14, size * 0.52, 12);
  cyl(rod, 'rod', 0, -S * 0.5, 0, size * 0.61, S, 12);
  // The ramps and the spoilers have a stroke larger than a single rod can cover.
  // Their second rigid sleeve bisects the gap, keeping equal overlap at both ends.
  const sleeve = ['cargo', 'brake'].includes(k) ? part(p, label + '_S', p.userData.module) : null;
  if (sleeve) {
    cyl(sleeve, 'silver', 0, 0, 0, size * 0.819, L, 14);
    cyl(sleeve, 'rim', 0, L * 0.476, 0, size * 0.933, size * 0.31, 14);
  }
  barrel.userData.length = L;
  rod.userData.length = S;
  for (let o of [barrel, rod]) {
    cyl(o, 'gold', 0, 0, 0, size * 1.38, size * 2.4, 12, size * 1.38, pi / 2);
    disk(o, 'iron', 0, 0, size * 1.3, size * 0.73, size * 0.31, 10);
  }
  const local = new T.Matrix4();
  function sync() {
    let ptr = target;
    local.identity();
    while (ptr !== p) {
      if (!ptr) throw Error('Link outside assembly');
      ptr.updateMatrix();
      local.premultiply(ptr.matrix);
      ptr = ptr.parent;
    }
    rod.position.copy(b).applyMatrix4(local);
    axis.subVectors(rod.position, a);
    let l = axis.length();
    quat.setFromUnitVectors(up, axis.normalize());
    barrel.quaternion.copy(quat);
    rod.quaternion.copy(quat);
    if (sleeve) {
      sleeve.position.copy(a).addScaledVector(axis, (l + L - S) / 2);
      sleeve.quaternion.copy(quat);
    }
  }
  move(k, sleeve ? [barrel, rod, sleeve] : [barrel, rod], sync);
}
// Merge fixed detail only inside a single mechanical part. Keep all pivots intact.
export function bake() {
  let n = 0;
  for (let parent of parts.slice().reverse()) {
    const batches = new Map(),
      retain = [];
    function walk(obj, M) {
      if (obj.userData.id) {
        retain.push(obj);
        return;
      }
      obj.updateMatrix();
      const mt = M.clone().multiply(obj.matrix);
      if (obj.isMesh) {
        n++;
        let g = obj.geometry.clone().applyMatrix4(mt);
        if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i));
        if (mt.determinant() < 0) {
          let a = g.index.array;
          for (let i = 0; i < a.length; i += 3) {
            let t = a[i];
            a[i] = a[i + 1];
            a[i + 1] = t;
          }
        }
        if (['armor', 'tiles'].includes(obj.material.name)) {
          const { position: q, normal, uv } = g.attributes;
          for (let i = 0; i < q.count; i++) {
            let x = q.getX(i),
              y = q.getY(i),
              z = q.getZ(i),
              a = Math.abs(normal.getX(i)),
              b = Math.abs(normal.getY(i)),
              c = Math.abs(normal.getZ(i));
            uv.setXY(i, (a > c && a > b ? z : x) / 3.65, (b > a && b > c ? z : y) / 3.65);
          }
        }
        if (!batches.has(obj.material)) batches.set(obj.material, []);
        batches.get(obj.material).push(g);
      } else for (let obj2 of obj.children) walk(obj2, mt);
    }
    for (let child of parent.children) walk(child, new T.Matrix4());
    parent.clear();
    if (retain.length) parent.add(...retain);
    for (const [mat, geos] of batches) {
      let g = mergeGeometries(geos);
      g.computeBoundingBox();
      g.computeBoundingSphere();
      const o = new T.Mesh(g, mat);
      o.name = 'M' + parent.userData.id + '_' + mat.name;
      o.castShadow = o.receiveShadow = true;
      parent.add(o);
    }
  }
  root.userData.primitives = n;
}
