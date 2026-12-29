const economy = document.getElementById('viewerRoot')?.dataset.render === 'compact';
import { T, D, PI, TAU, cradle, group, Forge, use, halo, v, around } from './base.js?v=20261230pe1';
import { blend, clamp, interpolate, SUMMIT, EARTH_RADIUS } from './scale.mjs?v=20261230pe1';
// The summit cell is surveyed separately. All other cells change by at most
// the half-decimetre quantisation error after the 600 m summit correction.
const N = 768,
  R = EARTH_RADIUS;
const hash = (x, y) => {
  let i = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  i = Math.imul(i ^ (i >>> 13), 1274126177);
  return ((i ^ (i >>> 16)) >>> 0) / 4294967296;
};
function noise(x, y) {
  let i = Math.floor(x),
    j = Math.floor(y),
    a = blend(0, 1, x - i),
    b = blend(0, 1, y - j);
  return interpolate(
    interpolate(hash(i, j), hash(i + 1, j), a),
    interpolate(hash(i, j + 1), hash(i + 1, j + 1), a),
    b
  );
}
function highland() {
  const mat = new T.MeshStandardMaterial({ roughness: 0.88, metalness: 0, vertexColors: true });
  mat.name = 'Khumbu • granite and snow';
  mat.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec3 region;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nregion=position;');
    s.fragmentShader =
      `
 varying vec3 region;
 float grain(vec2 xy){vec3 p=fract(xy.xyx*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
 float delta(vec2 xy){
  vec2 a=floor(xy);vec2 t=fract(xy);t=t*t*(3.-2.*t);
  return mix(mix(grain(a),grain(a+vec2(1.,0.)),t.x),mix(grain(a+vec2(0.,1.)),grain(a+vec2(1.)),t.x),t.y);
 }
 ` +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
  vec2 p=region.xz+region.y*vec2(.57,.3);
  float mottling=.49*delta(p*.038)+.25*delta(p*.11)+.15*delta(p*.22)+.11*delta(p*.51);
  float altitude=region.y;
  float strata=.5+.5*sin(.39*altitude+region.x*.17+region.z*.064+delta(p*.021)*5.);
  diffuseColor.rgb*=1.+(mottling-.5)*.58+(strata-.5)*.14*(1.-smoothstep(25.,74.,length(fwidth(p))));
 `
      );
  };
  return mat;
}
export function mountain(bytes, lite = false) {
  const dem = ArrayBuffer.isView(bytes)
    ? new Uint16Array(bytes.buffer, bytes.byteOffset, bytes.byteLength / 2)
    : new Uint16Array(bytes);
  if (dem.length !== (N + 1) ** 2) throw Error('Height field unavailable');
  const step = economy ? 4 : lite ? 2 : 1,
    n = N / step,
    w = n + 1,
    count = w * w;
  const P = new Float32Array(count * 3),
    C = new Float32Array(count * 3),
    F = new Uint32Array(n * n * 6);
  const ht = (i, j) => dem[i + (N + 1) * j] * 0.1 + 4000;
  let t = 0;
  for (let j = 0; j <= n; j++) {
    const a = (2 * j) / n - 1;
    for (let i = 0; i <= n; i++) {
      const b = (2 * i) / n - 1,
        k = j * w + i,
        ix = i * step,
        iz = j * step;
      const x = R * b * Math.sqrt(1 - a * a * 0.5),
        z = R * a * Math.sqrt(1 - b * b * 0.5);
      const y = ix === N / 2 && iz === N / 2 ? SUMMIT : ht(ix, iz);
      P[k * 3] = x;
      P[k * 3 + 1] = y;
      P[k * 3 + 2] = z;
      if (i < n && j < n) {
        F[t++] = k;
        F[t++] = k + w;
        F[t++] = k + 1;
        F[t++] = k + w;
        F[t++] = k + w + 1;
        F[t++] = k + 1;
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(P, 3));
  g.setIndex(new T.BufferAttribute(F, 1));
  g.computeVertexNormals();
  const norm = g.getAttribute('normal');
  const even = (i, j) => ht(clamp(i, 0, N), clamp(j, 0, N));
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= n; i++) {
      const k = j * w + i,
        x = P[k * 3],
        y = P[k * 3 + 1],
        z = P[k * 3 + 2],
        ix = i * step,
        iz = j * step;
      const ny = norm.getY(k),
        nx = norm.getX(k),
        nz = norm.getZ(k);
      const detail =
        (noise(x * 0.0022, z * 0.0022) - 0.5) * 0.58 +
        (noise(x * 0.012, z * 0.016) - 0.5) * 0.25 +
        (hash(i, j) - 0.5) * 0.17;
      const mean = (d) => (even(ix - d, iz) + even(ix + d, iz) + even(ix, iz - d) + even(ix, iz + d)) * 0.25;
      const slope = y - mean(2),
        ridge = y - mean(13);
      const face = blend(0.575, 0.955, ny + detail * 0.403 - 0.049 * nz);
      const frost = blend(4930, 6830, y + detail * 1484 + (face - 0.54) * 974);
      const glacier = blend(4880, 5700, y) * blend(0.96, 0.997, ny);
      let white = clamp(frost * face * 0.99 + 0.06 * blend(6970, 8130, y) + glacier * 0.39);
      const occ = clamp(0.895 - 0.0045 * Math.max(0, -slope) + 0.00165 * ridge, 0.35, 1.04);
      const tone = clamp(0.126 + detail * 0.113 + slope * 0.0019 + (nx * 0.041 - 0.041 * nz), 0.041, 0.243);
      let stoneR = tone * 0.88,
        stoneG = tone * 0.925,
        stoneB = tone * 0.97;
      if (y > 5570) {
        stoneR *= 0.58;
        stoneG *= 0.73;
        stoneB *= 0.89;
      }
      const ice = clamp(0.647 + detail * 0.306 + ridge * 0.00096, 0.275, 0.93);
      C[k * 3] = interpolate(stoneR, ice * 0.932, white) * occ;
      C[k * 3 + 1] = interpolate(stoneG, ice * 0.992, white) * occ;
      C[k * 3 + 2] = Math.min(1, interpolate(stoneB, ice * 1.065, white) * occ);
    }
  g.setAttribute('color', new T.BufferAttribute(C, 3));
  g.computeBoundingSphere();
  const top = new T.Mesh(g, highland());
  top.receiveShadow = top.castShadow = true;
  top.name = 'Summit | 8848.86 m';
  top.userData = {
    dataset: 'Copernicus DEM GLO-30',
    summit: SUMMIT,
    sampleMetres: 32 * step,
    scale: 1,
    latitude: 27.9891666667,
    longitude: 86.9255555556,
  };
  cradle.add(top);
  // Closed vertical section below the DEM. Do not turn its 4–6 km base elevation into extra mountain relief.
  const edge = [];
  for (let i = 0; i < n; i++) edge.push(i);
  for (let j = 0; j < n; j++) edge.push(n + j * w);
  for (let i = n; i > 0; i--) edge.push(i + n * w);
  for (let j = n; j > 0; j--) edge.push(j * w);
  const bands = lite ? 15 : 35,
    stride = edge.length;
  const ep = [],
    ec = [],
    ef = [];
  for (let j = 0; j <= bands; j++)
    for (let i = 0; i < stride; i++) {
      const k = edge[i],
        x = P[3 * k],
        z = P[3 * k + 2],
        h = P[3 * k + 1],
        a = j / bands;
      const y = 4000 + a * (h - 4000);
      const m = noise(x * 0.00081 + z * 0.00069, y * 0.004);
      let t = (0.52 + 0.48 * a) * (0.65 + 0.45 * m + 0.25 * hash(i, j));
      ep.push(x, y, z);
      ec.push(0.078 * t, 0.087 * t, 0.109 * t);
      if (j === bands) continue;
      const b = i + j * stride,
        c = ((i + 1) % stride) + j * stride;
      ef.push(b, b + stride, c, c, b + stride, c + stride);
    }
  const wall = new T.BufferGeometry();
  wall.setAttribute('position', new T.Float32BufferAttribute(ep, 3));
  wall.setAttribute('color', new T.Float32BufferAttribute(ec, 3));
  wall.setIndex(ef);
  wall.computeVertexNormals();
  let dark = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.08,
    side: T.DoubleSide,
  });
  dark.name = 'Elevation datum | cut face';
  dark.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec3 sect;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nsect=position;');
    s.fragmentShader =
      'varying vec3 sect;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
    float h=sect.y+.118*sect.x+.05*sect.z+79.*sin(.0026*sect.x+.00034*sect.z)+140.*sin(.0007*sect.x+.00044*sect.z+.0005*sect.y)+29.*sin(.004*sect.x+.003*sect.y);
    float vein=.594+.269*sin(h*.014)+.063*cos(h*.1174)+.075*sin(h*.062);
    diffuseColor.rgb*=.59+.68*vein;
    float z=abs(fract(sect.y*.001+.5)-.5);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.143,.182,.213),.53*(1.-smoothstep(.001,.008+fwidth(sect.y)*.00041,z)));
   `
      );
  };
  const geo = new T.Mesh(wall, dark);
  geo.receiveShadow = geo.castShadow = true;
  geo.name = '海拔剖面 · 非自然峭壁';
  cradle.add(geo);
  const b = new Forge('Survey rim');
  b.cylinder('carbon', 0, 2000, 0, R - 156, 4000, 200, R - 156, 'metal');
  b.cylinder('carbon', 0, 35, 0, R + 12, 70, 192, R + 12, 'metal');
  for (let j = 0; j < 4; j++) {
    halo(b, 'graphite', R - 135, 515 + j * 1000, 201, 941, 'metal', 240);
    halo(b, 'slate', R - 107, 991 + j * 1000, 143, 24, 'brushed', 240);
    halo(b, 'mid', R - 126, 22 + j * 1000, 220, 29, 'brushed', 240);
  }
  halo(b, 'silver', R - 40, 3970, 120, 63, 'metal', 200);
  halo(b, 'bronze', R - 39, 4023, 148, 43, 'bronze', 240);
  around(b, 144, (q, i) => {
    const thick = i % 9 === 0;
    q.box(thick ? 'steel' : 'iron', 0, 2052, R - 40, thick ? 132 : 31, 3725, 36);
    if (thick)
      for (let j = 1; j <= 4; j++) {
        q.box('slate', 0, j * 1000, R + 6, 321, 86, 68);
        q.box('warm', 0, j * 1000, R + 51, 224, 33, 33, 0, 0, 0, 'bronze');
      }
  });
  halo(b, 'slate', R - 28, 87, 216, 84, 'metal', 240);
  halo(b, 'warm', R + 62, 151, 32, 20, 'bronze', 240);
  around(b, 144, (q, i) => {
    q.box(i % 9 ? 'mid' : 'silver', 0, 206, R + 19, i % 9 ? 14 : 38, i % 9 ? 66 : 104, 41);
    if (i % 9 === 0) q.box('orange', 0, 314, R + 21, 38, 46, 41, 0, 0, 0, 'neon');
  });
  // The survey plinth is matte. Do not transfer the plant's maintenance
  // panels, illuminated strips or thermal weathering to the height datum.
  use(cradle, b).traverse((o) => {
    if (!o.isMesh) return;
    o.material = o.material.clone();
    o.material.map = o.material.bumpMap = null;
  });
  return top;
}
