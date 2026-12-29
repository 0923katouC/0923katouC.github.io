// Use exactly one texture set per visit. The two variants share the same
// projection, elevation samples and vehicle motion.
export let compact, skyFX, urban;
export const terrain = {};
const images = new Map();
const media = new URL('./media/', import.meta.url);

async function request(url) {
  const response = await fetch(url);
  if (!response.ok) throw Error('Resource ' + url.pathname + ' returned ' + response.status);
  return response;
}
async function heights() {
  // Float32 xyz city points, then two 401 × 401 grids in sixteenths of a metre.
  const data = await (await request(new URL('terrain.bin', media))).arrayBuffer();
  const cells = 401 ** 2;
  const end = data.byteLength - cells * 4;
  if (end < 0 || end % 12) throw Error('Invalid terrain grid');
  urban = new Float32Array(data, 0, end / 4);
  for (const [i, name] of ['local', 'elev'].entries()) {
    terrain[name] = Float32Array.from(new Int16Array(data, end + i * cells * 2, cells), (n) => n / 16);
  }
}
async function photo(filename) {
  const img = new Image();
  const folder = compact && filename !== 'coast.jpg' ? 'compact/' : '';
  img.decoding = 'async';
  img.src = new URL(folder + filename, media).href;
  await img.decode();
  images.set(filename.split('.')[0], img);
}
export async function prepare(small, progress) {
  compact = small;
  const jobs = [
    heights(),
    request(new URL('./sky.glsl?v=20261230pe1', import.meta.url)).then(async (res) => {
      skyFX = await res.text();
    }),
    ...[
      'sky.webp',
      'coast.jpg',
      'near.webp',
      'far.webp',
      'near-land.png',
      'far-land.png',
      'day.webp',
      'night.webp',
      'weather.webp',
    ].map(photo),
  ];
  let loaded = 0;
  await Promise.all(
    jobs.map(async (task) => {
      await task;
      progress('载入地形、地球和云层', 0.08 + 0.53 * (++loaded / jobs.length));
    })
  );
}
export function loadTexture(T, key, color = false) {
  const image = images.get(key);
  if (!image) throw Error('Missing texture ' + key);
  const tex = new T.Texture(image);
  tex.name = key;
  tex.colorSpace = color ? T.SRGBColorSpace : T.NoColorSpace;
  tex.anisotropy = compact ? 2 : 4;
  tex.needsUpdate = true;
  images.delete(key);
  return tex;
}
