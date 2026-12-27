import { T, D, TAU, S, v, xz, mix, random, map, group, datum, bayR, sector } from './works.js';

export function atmosphere(scene, manifest) {
  const plumes = group(scene, 'Vent stacks');
  plumes.userData.noAO = true;
  const wisps = map(
    192,
    192,
    (c, w, h) => {
      let a = c.createImageData(w, h);
      const fields = [];
      for (let m of [4, 11, 26, 66, 150])
        fields.push([m, Float32Array.from({ length: m * m }, () => random() - 0.5)]);
      for (let j = 0; j < h; j++)
        for (let i = 0; i < w; i++) {
          const u = i / w,
            v = j / h;
          let f = 0.53,
            amp = 0.91;
          for (let [m, r] of fields) {
            let x = u * (m - 1),
              y = v * (m - 1),
              b = Math.floor(x) + Math.floor(y) * m;
            f += amp * mix(mix(r[b], r[b + 1], x % 1), mix(r[b + m], r[b + m + 1], x % 1), y % 1);
            amp *= 0.657;
          }
          let k = (i + w * j) * 4;
          a.data[k] = a.data[k + 1] = a.data[k + 2] = 239 + f * 15;
          a.data[k + 3] =
            Math.max(0, 1 - 4 * ((u - 0.5) ** 2 + (v - 0.5) ** 2)) ** 1.67 * Math.max(0, f) * 255;
        }
      c.putImageData(a, 0, 0);
    },
    false
  );
  function cloud(g, x, y, z, w, h, opacity, tint = 0xffffff) {
    let s = new T.Sprite(
      new T.SpriteMaterial({
        map: wisps,
        transparent: true,
        opacity,
        depthWrite: false,
        color: tint,
        fog: true,
      })
    );
    s.position.set(x, y, z);
    s.scale.set(w, h, 1);
    g.add(s);
  }
  for (let item of manifest) {
    let q = group(plumes, 'Relief ' + item.id, ...xz(item.a, bayR, datum), item.a);
    for (let i of [-1, 1]) {
      if (i === 1 && Number(item.id) % 2 === 0) continue;
      for (let j = 0; j < 9; j++) {
        let t = j / 8,
          size = 8 + 53 * t;
        cloud(q, i * 64 + t * t * 28, 8 + 54 * t, 111 + t * 23, size, 1.37 * size, 0.33 * (1 - t) ** 0.7);
      }
    }
  }
  for (let s = 0; s < 3; s++)
    for (let i of [0, 1]) {
      let a = sector(s) + (i ? 1 : -1) * 34 * D;
      let q = group(plumes, 'Vapour', ...xz(a, 1104, datum), a);
      for (let j = 0; j < 12; j++)
        cloud(q, -59 + j * 6, 19 + j * 12, 46 - j * 6, 45 + j * 12, 63 + j * 15, 0.27 * (1 - j / 12));
    }
  const mist = group(scene, 'Engine mist');
  mist.userData.noAO = true;
  for (let i = 0; i < 114; i++) {
    let a = (TAU * i) / 114;
    cloud(
      mist,
      17650 + Math.sin(a) * 8762,
      634 + random() * 670,
      -8960 + 9492 * Math.cos(a),
      2867 + random() * 4678,
      702 + 1247 * random(),
      0.11 + random() * 0.27,
      0xcad4d6
    );
  }
  for (let i = 0; i < 48; i++) {
    let a = (TAU * i) / 48;
    cloud(
      mist,
      17650 + Math.sin(a) * 5151,
      3478 + random() * 760,
      -8960 + 5118 * Math.cos(a),
      1476 + random() * 2634,
      442 + 808 * random(),
      0.16 + random() * 0.29,
      0xfafafa
    );
  }
  // Thin centre lines preserve cable continuity once a whole bundle projects to less than a pixel.
  const p = [];
  for (let g of manifest)
    for (let x of S)
      for (let z of S) {
        let xx = x * 15.94 * Math.cos(g.a) + (bayR + 11.58 * z) * Math.sin(g.a),
          zz = -x * 15.94 * Math.sin(g.a) + (bayR + 11.58 * z) * Math.cos(g.a);
        p.push(xx, datum, zz, xx, datum + 11485, zz);
      }
  let lines = new T.BufferGeometry();
  lines.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  const axis = new T.LineSegments(
    lines,
    new T.LineBasicMaterial({ color: 0x212735, transparent: true, opacity: 0.39, depthWrite: false })
  );
  axis.userData.noAO = true;
  scene.add(axis);
  return { plumes, mist, axis };
}
