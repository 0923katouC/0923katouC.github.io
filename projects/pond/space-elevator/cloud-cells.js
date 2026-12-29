// Tiled cellular distances at three resolutions, generated once per viewer.
// Splattering the few nearest seeds into a periodic volume costs O(N³) and
// keeps the fragment shader from having to search 27 neighbouring cells.
import * as T from './three.mjs';
export function cloudCells() {
  const N = 64,
    L = N * N * N,
    bytes = new Uint8Array(4 * L);
  let seed = 7123;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (const [channel, n] of [5, 11, 23].entries()) {
    const h = N / n,
      field = new Float32Array(L).fill(h * h);
    for (let k = 0; k < n; k++)
      for (let j = 0; j < n; j++)
        for (let i = 0; i < n; i++) {
          const x = (i + rand()) * h,
            y = (j + rand()) * h,
            z = (k + rand()) * h;
          for (let c = Math.ceil(z - h); c <= z + h; c++) {
            const dx = (c - z) ** 2;
            for (let b = Math.ceil(y - h); b <= y + h; b++) {
              const dy = dx + (b - y) ** 2;
              if (dy > h * h) continue;
              const row = ((c & (N - 1)) * N + (b & (N - 1))) * N;
              for (let a = Math.ceil(x - h); a <= x + h; a++) {
                const at = row + (a & (N - 1));
                field[at] = Math.min(field[at], dy + (a - x) ** 2);
              }
            }
          }
        }
    for (let i = 0; i < L; i++) bytes[4 * i + channel] = 255 * (1 - Math.sqrt(field[i]) / h);
  }
  for (let i = 0; i < L; i++) bytes[4 * i + 3] = rand() * 255;
  const tex = new T.Data3DTexture(bytes, N, N, N);
  tex.format = T.RGBAFormat;
  tex.wrapS = tex.wrapT = tex.wrapR = T.RepeatWrapping;
  tex.magFilter = tex.minFilter = T.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}
