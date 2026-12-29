import { T, PI, v, xz, mix, random, map, coast, geo } from './works.js';
import { terrain, loadTexture } from '../resources.js?v=20261230pe1';
export { urban } from '../resources.js?v=20261230pe1';
export let sky, sea, low, high, maskNear, maskFar;
export const ground = async () => {
  [sky, sea, low, high, maskNear, maskFar] = [
    loadTexture(T, 'sky', true),
    loadTexture(T, 'coast'),
    loadTexture(T, 'far', true),
    loadTexture(T, 'near', true),
    loadTexture(T, 'near-land'),
    loadTexture(T, 'far-land'),
  ];
  const { elev, local } = terrain;
  for (let i = 0; i <= 400; i++)
    for (let j = 0; j <= 400; j++) {
      let f = Math.min(i, j, 400 - i, 400 - j);
      if (f >= 9) continue;
      let u = 175 + i / 8,
        w = 175 + j / 8,
        idx = Math.floor(u) + 401 * Math.floor(w),
        a = u % 1,
        b = w % 1;
      let height = mix(mix(elev[idx], elev[idx + 1], a), mix(elev[idx + 401], elev[idx + 402], a), b);
      let k = i + j * 401;
      local[k] = mix(height, local[k], f / 9);
    }
  for (let [key, size, H, tx] of [
    ['Estuary', 40960, local, high],
    ['Ogooue', 327680, elev, low],
  ]) {
    const g = new T.PlaneGeometry(size, size, 400, 400).rotateX(-PI / 2),
      p = g.attributes.position,
      f = [];
    for (let i = 0; i < H.length; i++) p.setY(i, H[i] - (p.getX(i) ** 2 + p.getZ(i) ** 2) / (2 * 6378137));
    for (let j = 0; j < 400; j++)
      for (let i = 0; i < 400; i++) {
        if (size > 50000 && i >= 175 && i < 225 && j >= 175 && j < 225) continue;
        let n = j * 401 + i;
        if (H[n] < -1 && H[n + 1] < -1 && H[n + 401] < -1 && H[n + 402] < -1) continue;
        f.push(n, n + 401, n + 1, n + 1, n + 401, n + 402);
      }
    g.setIndex(f);
    g.computeVertexNormals();
    let m = new T.MeshStandardMaterial({ map: tx, roughness: 1, metalness: 0, color: 0xdfe3e3 });
    m.name = key + ' Land Cover';
    m.customProgramCacheKey = () => key;
    m.onBeforeCompile = (shader) => {
      shader.uniforms.maskCoast = { value: size < 50000 ? maskNear : maskFar };
      shader.fragmentShader =
        'uniform sampler2D maskCoast;\n' +
        shader.fragmentShader.replace(
          '#include <map_fragment>',
          '#include <map_fragment>\nif(texture2D(maskCoast,vMapUv).r<.5) discard;'
        );
    };
    let terr = new T.Mesh(g, m);
    terr.name = key;
    terr.receiveShadow = true;
    geo.add(terr);
  }
  geo.userData = {
    attribution:
      '© ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium. CC BY 4.0. Terrain Tiles by Mapzen and contributors.',
    longitude: 9.405,
    latitude: 0.394,
    extent: 327680,
  };
};
