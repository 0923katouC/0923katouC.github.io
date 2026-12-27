import * as T from './three.mjs';
import { RoundedBoxGeometry } from './three-addons.min.js';
import { mergeGeometries } from './three-addons.min.js';

export const pi = Math.PI,
  tau = pi * 2,
  v = (x, y, z) => new T.Vector3(x, y, z);
export const mix = (a, b, t) => a + (b - a) * t,
  clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export function ease(a, b, x) {
  let t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}
export const pow = (x, e) => Math.sign(x) * Math.pow(Math.abs(x), e);
export function group(parent, name) {
  let obj = new T.Group();
  obj.name = name;
  parent?.add(obj);
  return obj;
}
export function mesh(parent, geo, mat, name) {
  const obj = new T.Mesh(geo, mat);
  obj.name = name || mat.name;
  obj.castShadow = obj.receiveShadow = true;
  parent?.add(obj);
  return obj;
}
export function material(name, color, metalness = 0, roughness = 0.4, extra = {}) {
  let m = new T.MeshStandardMaterial({ color, metalness, roughness, ...extra });
  m.name = name;
  return m;
}
export function box(parent, mat, pos, size, bevel = 0, rot) {
  let b = mesh(parent, bevel ? new RoundedBoxGeometry(...size, 2, bevel) : new T.BoxGeometry(...size), mat);
  b.position.set(...pos);
  if (rot) b.rotation.set(...rot);
  return b;
}
export function ball(parent, mat, pos, r, seg = 24) {
  let b = mesh(parent, new T.SphereGeometry(1, seg, Math.max(6, seg >> 1)), mat);
  b.position.set(...pos);
  b.scale.set(...(Array.isArray(r) ? r : [r, r, r]));
  return b;
}
export function axle(parent, mat, p, q, r1, r2 = r1, n = 20, open = false) {
  const a = v(...p),
    b = v(...q),
    d = b.clone().sub(a);
  let obj = mesh(parent, new T.CylinderGeometry(r2, r1, d.length(), n, 1, open), mat);
  obj.position.copy(a.lerp(b, 0.5));
  obj.quaternion.setFromUnitVectors(v(0, 1, 0), d.normalize());
  return obj;
}
export function ring(parent, mat, pos, r, tube, axis = 'z', seg = 64, rad = 8) {
  const obj = mesh(parent, new T.TorusGeometry(r, tube, rad, seg), mat);
  obj.position.set(...pos);
  if (axis === 'y') obj.rotation.x = pi / 2;
  if (axis === 'x') obj.rotation.y = pi / 2;
  return obj;
}
export function pipe(parent, mat, pts, r, seg = 0, n = 8, loop = false) {
  let path = new T.CatmullRomCurve3(
    pts.map((p) => v(...p)),
    loop,
    'centripetal'
  );
  return mesh(parent, new T.TubeGeometry(path, seg || Math.max(10, pts.length * 4), r, n, loop), mat);
}
export function plate(parent, mat, points, origin, thick, bevel = 0.0015, plane = 'xy') {
  let s = new T.Shape(points.map((p) => new T.Vector2(...p)));
  let geo = new T.ExtrudeGeometry(s, {
    depth: thick,
    bevelEnabled: !!bevel,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    steps: 1,
  });
  geo.translate(0, 0, -thick / 2);
  if (plane === 'xz') {
    geo.rotateX(pi / 2);
  } else if (plane === 'yz') {
    geo.rotateY(-pi / 2);
  }
  let obj = mesh(parent, geo, mat);
  obj.position.set(...origin);
  return obj;
}
// Surface coordinates follow the body stations. Winding defaults to dv cross du.
export function surface(parent, mat, nu, nv, point, flip = false, wrapV = false, wrapU = false) {
  let pos = new Float32Array((nu + 1) * (nv + 1) * 3),
    uv = new Float32Array((nu + 1) * (nv + 1) * 2),
    ind = [];
  let k = 0;
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++, k++) {
      let u = i / nu,
        w = j / nv,
        p = point(u, w);
      pos[k * 3] = p[0];
      pos[k * 3 + 1] = p[1];
      pos[k * 3 + 2] = p[2];
      uv[k * 2] = p[3] ?? u;
      uv[k * 2 + 1] = p[4] ?? w;
      if (i < nu && j < nv) {
        const a = k,
          b = k + 1,
          c = k + nu + 1,
          d = c + 1;
        if (flip) ind.push(a, b, c, b, d, c);
        else ind.push(a, c, b, b, c, d);
      }
    }
  let g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.BufferAttribute(uv, 2));
  g.setIndex(ind);
  g.computeVertexNormals();
  function smooth(a, b) {
    let n = g.attributes.normal;
    const norm = v().fromBufferAttribute(n, a).add(v().fromBufferAttribute(n, b)).normalize();
    n.setXYZ(a, norm.x, norm.y, norm.z);
    n.setXYZ(b, norm.x, norm.y, norm.z);
  }
  if (wrapV) for (let i = 0; i <= nu; i++) smooth(i, nv * (nu + 1) + i);
  if (wrapU) for (let j = 0; j <= nv; j++) smooth(j * (nu + 1), j * (nu + 1) + nu);
  // A polar row can collapse to a point. Borrow the nearest nonzero surface
  // normal so glTF consumers get unit vectors even at an inlet or nose cap.
  const norm = g.attributes.normal;
  for (let i = 0; i < norm.count; i++) {
    if (norm.getX(i) || norm.getY(i) || norm.getZ(i)) continue;
    for (let d of [nu + 1, -nu - 1, 1, -1]) {
      let j = i + d;
      if (j >= 0 && j < norm.count && (norm.getX(j) || norm.getY(j) || norm.getZ(j))) {
        norm.setXYZ(i, norm.getX(j), norm.getY(j), norm.getZ(j));
        break;
      }
    }
    if (!norm.getX(i) && !norm.getY(i) && !norm.getZ(i)) norm.setXYZ(i, 0, 1, 0);
  }
  return mesh(parent, g, mat);
}
// Monotonic cubic Hermite interpolation keeps small radii and panel gaps intact.
export function stations(rows) {
  const n = rows.length,
    last = n - 1;
  let slopes = rows.map((row, i) =>
    row.map((y, j) => {
      let l = Math.max(0, i - 1),
        h = Math.min(last, i + 1);
      const a = (y - rows[l][j]) / (row[0] - rows[l][0]),
        b = (rows[h][j] - y) / (rows[h][0] - row[0]);
      return !i ? b : i === last ? a : a * b <= 0 ? 0 : (2 * a * b) / (a + b);
    })
  );
  return (x) => {
    x = clamp(x, rows[0][0], rows[last][0]);
    let i = 0;
    while (i < last - 1 && x > rows[i + 1][0]) i++;
    let a = rows[i],
      b = rows[i + 1],
      dx = b[0] - a[0],
      f = (x - a[0]) / dx,
      g = 1 - f;
    return a.map(
      (y, j) =>
        y * g * g * (1 + 2 * f) +
        b[j] * f * f * (3 - 2 * f) +
        dx * f * g * (g * slopes[i][j] - f * slopes[i + 1][j])
    );
  };
}
export function shell(parent, mat, rows, opts = {}) {
  let { steps = 60, sides = 48, angular = [0, tau], deform, uv, flip = false } = opts;
  const sample = stations(rows);
  function point(x, t) {
    let [, top, bot, w, e = 0.68, z = 0] = sample(x);
    let y = (top + bot) * 0.5 + (top - bot) * 0.5 * pow(Math.cos(t), e);
    z += w * pow(Math.sin(t), e);
    let p = deform ? deform(x, y, z, t) : [x, y, z];
    return uv ? [...p, ...uv(...p, t)] : p;
  }
  let o = surface(
    parent,
    mat,
    steps,
    sides,
    (u, w) => point(mix(rows[0][0], rows.at(-1)[0], u), mix(...angular, w)),
    flip,
    angular[1] - angular[0] >= tau - 0.0001
  );
  o.sample = sample;
  o.point = point;
  return o;
}
// Local sections of a flattened suspension rod or a curved aerodynamic support.
export function blade(parent, mat, pts, width, height, ref = [1, 0, 0], sides = 12) {
  const curve = new T.CatmullRomCurve3(
    pts.map((p) => v(...p)),
    false,
    'centripetal'
  );
  return surface(
    parent,
    mat,
    Math.max(4, pts.length * 4),
    sides,
    (u, w) => {
      let p = curve.getPoint(u),
        axis = curve.getTangent(u),
        a = v(...ref),
        b = axis.clone().cross(a).normalize();
      a = b.clone().cross(axis).normalize();
      const W = typeof width === 'function' ? width(u) : width,
        H = typeof height === 'function' ? height(u) : height;
      p.addScaledVector(a, W * Math.cos(tau * w)).addScaledVector(b, H * Math.sin(tau * w));
      return p.toArray();
    },
    false,
    true
  );
}
export function revolved(parent, mat, profile, n = 96, uvScale = 1, flip = false) {
  return surface(
    parent,
    mat,
    n,
    profile.length - 1,
    (u, t) => {
      let [r, z] = profile[Math.round(t * (profile.length - 1))],
        theta = u * tau;
      return [r * Math.cos(theta), r * Math.sin(theta), z, u * uvScale, t];
    },
    flip,
    false,
    true
  );
}
export function batch(root) {
  // Combine only direct static children. The flap pivots and wheels stay independent.
  for (let sub of root.children) if (sub.isGroup) batch(sub);
  const buckets = new Map();
  for (let o of root.children)
    if (o.isMesh) {
      const key = o.material;
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push(o);
    }
  for (let [mat, items] of buckets)
    if (items.length > 1) {
      const gs = items.map((o) => {
        o.updateMatrix();
        let g = o.geometry;
        if (!g.index) {
          const a = g.getAttribute('position').count;
          g.setIndex(Array.from({ length: a }, (_, i) => i));
        }
        g.applyMatrix4(o.matrix);
        return g;
      });
      const g = mergeGeometries(gs, false);
      if (!g) throw new Error('merge ' + mat.name);
      root.remove(...items);
      for (let item of gs) item.dispose();
      const b = mesh(root, g, mat);
      b.castShadow = items.some((i) => i.castShadow);
      b.receiveShadow = items.some((i) => i.receiveShadow);
    }
  return root;
}
export function seeded(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
