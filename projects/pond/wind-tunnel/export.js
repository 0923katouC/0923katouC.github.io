import * as T from './three.mjs';
import { GLTFExporter } from './three-addons.min.js';
import { canvasTexture } from './livery.js';

// Use a glTF core normal texture in place of the browser's height-map shader.
function tyreNormals(texture) {
  const { width: w, height: h } = texture.image;
  return canvasTexture(
    w,
    h,
    (c) => {
      const input = texture.image.getContext('2d').getImageData(0, 0, w, h).data;
      const result = c.createImageData(w, h),
        out = result.data;
      const height = (x, y) => input[4 * (((y + h) % h) * w + ((x + w) % w))] / 255;
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          let dx = (height(x - 1, y) - height(x + 1, y)) * 0.42;
          let dy = (height(x, y + 1) - height(x, y - 1)) * 0.47;
          let a = 127.5 / Math.sqrt(dx * dx + dy * dy + 1),
            i = (y * w + x) * 4;
          out[i] = 127.5 + a * dx;
          out[i + 1] = 127.5 + a * dy;
          out[i + 2] = 127.5 + a;
          out[i + 3] = 255;
        }
      c.putImageData(result, 0, 0);
    },
    false,
    true
  );
}
export async function exportCar(sf) {
  const copy = sf.car.clone(true);
  // Export the launch reference pose even if the live flaps are moving.
  for (let p of sf.pivots) copy.getObjectByName(p.g.name).rotation.z = 0;
  const tyre = sf.materials.tyre.clone();
  tyre.normalMap = tyreNormals(tyre.map);
  tyre.bumpMap = null;
  tyre.bumpScale = 1;
  const temporary = [];
  copy.traverse((o) => {
    if (!o.isMesh) return;
    if (o.material === sf.materials.tyre) {
      o.material = tyre;
      o.geometry = o.geometry.clone();
      temporary.push(o.geometry);
      o.geometry.computeTangents();
    } else if (!o.material.map) {
      o.geometry = o.geometry.clone();
      temporary.push(o.geometry);
      o.geometry.deleteAttribute('uv');
    }
  });
  copy.userData = {
    model: 'SF-26 · 16',
    version: 'Launch livery study',
    units: 'metre',
    reference:
      'https://www.formula1.com/en/latest/article/gallery-check-out-every-angle-of-ferraris-2026-f1-car.7HdOPtJJwN5VHJ8XAWVtuS',
    note: 'Independent visual reconstruction from public images. Approximate dimensions.',
  };
  try {
    const glb = await new GLTFExporter().parseAsync(copy, { binary: true, maxTextureSize: 2048 });
    const url = URL.createObjectURL(new Blob([glb], { type: 'model/gltf-binary' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'SF-26.glb';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } finally {
    for (let g of temporary) g.dispose();
    tyre.normalMap.dispose();
    tyre.dispose();
  }
}
