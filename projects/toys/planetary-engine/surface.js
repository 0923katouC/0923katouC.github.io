// Panel joints and drains are drawn in metres by the cylindrical/planar
// projections in Forge. Keep the height field independent of paint and dirt.
export function plating(T, map, seed = 79) {
  const size = 1024;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const height = document.createElement('canvas');
  height.width = height.height = size;
  const h = height.getContext('2d');
  const gray = (v) => 'rgb(' + v + ',' + v + ',' + v + ')';
  const albedo = map(size, size, (c, w, H) => {
    h.fillStyle = '#161616';
    h.fillRect(0, 0, w, H);
    c.fillStyle = '#42464a';
    c.fillRect(0, 0, w, H);
    // Each course has its own seam spacing. Chamfered rebate, recessed
    // fasteners, ventilation slots and drainage stains share the same edges.
    function panel(x, y, a, b) {
      const val = Math.floor(189 + 60 * random());
      h.fillStyle = gray(156 + Math.floor(random() * 35));
      h.fillRect(x + 1, y + 1, a - 2, b - 2);
      c.fillStyle = gray(val);
      c.fillRect(x + 1, y + 1, a - 2, b - 2);
      c.fillStyle = '#ffffff77';
      c.fillRect(x + 2, y + 2, a - 4, 1.4);
      c.fillRect(x + 2, y + 2, 1, b - 4);
      const g = c.createLinearGradient(0, y, 0, y + b);
      g.addColorStop(0, '#10161bc0');
      g.addColorStop(0.07, '#1518192a');
      g.addColorStop(0.23, '#17191900');
      g.addColorStop(0.86, '#17191900');
      g.addColorStop(1, '#181b1a39');
      c.fillStyle = g;
      c.fillRect(x + 1, y + 1, a - 2, b - 2);
      c.fillStyle = '#252e34ad';
      for (let s of [x + 5, x + a - 7])
        for (let j = 6; j < b - 4; j += 21) {
          c.fillRect(s, y + j, 2, 2);
          c.fillStyle = '#1b201f20';
          c.fillRect(s, y + j, 1.5, random() * 12);
          c.fillStyle = '#252e34ad';
        }
      if (a > 75 && b > 58) {
        if (random() < 0.31) {
          const X = x + a - 48,
            Y = y + 12;
          h.fillStyle = '#646464';
          h.fillRect(X, Y, 36, 27);
          c.fillStyle = '#5a5f61';
          c.fillRect(X, Y, 36, 27);
          for (let j = 0; j < 6; j++) {
            c.fillStyle = '#212629';
            c.fillRect(X + 2, Y + 3 + j * 4, 32, 2);
            c.fillStyle = '#e7e6dd';
            c.fillRect(X + 2, Y + 4 + j * 4, 32, 1);
          }
        } else if (random() < 0.47) {
          c.strokeStyle = '#161e24a8';
          c.lineWidth = 1.5;
          c.strokeRect(x + 14, y + 11, 28, 38);
          c.fillStyle = '#484c50aa';
          c.fillRect(x + 17, y + 16, 20, 4);
          h.fillStyle = '#bdbdbd';
          h.fillRect(x + 15, y + 12, 25, 35);
        }
        if (random() < 0.36) {
          c.fillStyle = '#e3e0d9';
          c.fillRect(x + 14, y + b - 14, a * 0.28, 3);
          c.fillStyle = '#32333380';
          c.fillRect(x + 14, y + b - 10, a * 0.15, 2);
        }
      }
      for (let k = 0; k < a / 7; k++) {
        c.fillStyle = 'rgba(47,42,32,' + (0.02 + random() * 0.13) + ')';
        c.fillRect(x + random() * a, y + 1, 0.5 + random() * 4, b * random() * 0.86);
      }
    }
    for (let y = 0; y < H;) {
      const b = Math.min(H - y, (random() < 0.42 ? 2 : 3) * 32);
      for (let x = 0; x < w;) {
        const a = Math.min(w - x, (2 + Math.floor(random() * 5)) * 32);
        panel(x, y, a, b);
        x += a;
      }
      y += b;
    }
    // Soft, irregular milling and rain marks. The texture is generated once.
    for (const [n, alpha] of [
      [9, 0.2],
      [37, 0.16],
      [154, 0.13],
      [size, 0.11],
    ]) {
      const field = document.createElement('canvas');
      field.width = field.height = n;
      const cc = field.getContext('2d'),
        pixels = cc.createImageData(n, n);
      for (let i = 0; i < pixels.data.length; i += 4) {
        const k = Math.floor(random() * 255);
        pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = k;
        pixels.data[i + 3] = 255;
      }
      cc.putImageData(pixels, 0, 0);
      c.globalAlpha = alpha;
      c.globalCompositeOperation = 'overlay';
      c.drawImage(field, 0, 0, size, size);
    }
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
  });
  const relief = new T.CanvasTexture(height);
  relief.wrapS = relief.wrapT = T.RepeatWrapping;
  relief.anisotropy = 2;
  albedo.anisotropy = 2;
  return { map: albedo, bumpMap: relief, bumpScale: 1.85 };
}
