import * as T from './three.mjs';
import { tau, pi, v, seeded, mix, material, surface } from './geometry.js';

export function canvasTexture(w, h, paint, srgb = true, wrap = false) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const c = cv.getContext('2d');
  paint(c, w, h);
  const t = new T.CanvasTexture(cv);
  t.anisotropy = 8;
  if (srgb) t.colorSpace = T.SRGBColorSpace;
  if (wrap) t.wrapS = t.wrapT = T.RepeatWrapping;
  return t;
}
const light = '#fffdf6',
  dark = '#0a0b0e',
  gold = '#ffcb17',
  racing = '#d70024';
function path(c, d, fill, stroke, w = 1) {
  const p = new Path2D(d);
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = w;
    c.stroke(p);
  }
  if (fill) {
    c.fillStyle = fill;
    c.fill(p);
  }
}
function circle(c, x, y, r, color) {
  c.beginPath();
  c.arc(x, y, r, 0, tau);
  c.fillStyle = color;
  c.fill();
}
function type(
  c,
  s,
  x,
  y,
  w,
  h,
  color = light,
  font = '900 100px "Arial Black",Arial,sans-serif',
  outline = 0,
  edge = dark
) {
  c.save();
  c.font = font;
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  const m = c.measureText(s),
    a = m.actualBoundingBoxAscent || 71,
    b = m.actualBoundingBoxDescent || 1;
  c.translate(x, y);
  c.scale(w / m.width, h / (a + b));
  if (outline) {
    c.lineWidth = outline;
    c.strokeStyle = edge;
    c.lineJoin = 'round';
    c.strokeText(s, 0, (a - b) / 2);
  }
  c.fillStyle = color;
  c.fillText(s, 0, (a - b) / 2);
  c.restore();
}
function shellMark(c) {
  const p = 'M12 72L2 57C-1 25 20 3 50 3C80 3 101 25 98 57L88 72L80 75L80 91L57 91Q50 97 43 91L20 91L20 75Z';
  path(c, p, racing, light, 5);
  path(c, 'M18 65L10 54Q11 12 50 11Q89 12 90 54L82 65L73 69L73 83L27 83L27 69Z', gold);
  for (let i = -3; i <= 3; i++) {
    const angle = i * 0.344;
    let x = 50 + 47 * Math.sin(angle),
      y = 60 - 50 * Math.cos(angle);
    path(c, 'M' + (50 + i * 4) + ' 70L' + (x - 1.65) + ' ' + y + 'L' + (x + 1.65) + ' ' + y + 'Z', racing);
  }
}
function crest(c) {
  path(c, 'M9 5 Q50 -1 91 5L87 58 Q84 80 50 98 Q16 80 13 58Z', gold, '#181516', 3);
  for (let [y, col] of [
    [6, '#00883d'],
    [10, 'white'],
    [14, '#c90220'],
  ]) {
    c.fillStyle = col;
    c.fillRect(12, y, 76, 4);
  }
  c.save();
  c.translate(1, 3);
  path(
    c,
    'M43 25L38 20L37 26L27 32L24 38L29 39L35 36L36 40L44 39L39 45L31 41L19 51L21 56L25 51L32 48L41 54L46 58L41 62L29 62L27 67L43 65L54 60L60 68L51 77L44 77L42 82L54 81L67 69L65 61Q77 60 74 47L68 38L75 32L67 33L65 39L71 51Q72 57 64 57L55 49Q60 38 48 30L58 32L48 25L49 22Z',
    dark
  );
  type(c, 'S', 33, 75, 9, 11, dark);
  type(c, 'F', 68, 75, 9, 11, dark);
  c.restore();
}
function hp(c) {
  circle(c, 50, 50, 49, '#1460c0');
  c.save();
  c.beginPath();
  c.arc(50, 50, 49, 0, tau);
  c.clip();
  c.transform(1, 0, -0.38, 1, 19, 0);
  path(
    c,
    'M16 -2H27V31H37Q46 31 46 39V72H35V41H27V72H16ZM53 31H76Q85 31 85 40V63Q85 72 76 72H64V101H53ZM64 41V63H74V41Z',
    light
  );
  c.restore();
}
function word(c, txt, color = light, font, outline = 0) {
  type(c, txt, 50, 50, 98, 88, color, font, outline);
}
function pirelli(c) {
  path(c, 'M2 11H90C103 11 103 35 90 35H14V90H2ZM14 20V27H82V20Z', light);
  type(c, 'I R E L L I', 56, 67, 77, 46, light);
}
function uni(c) {
  circle(c, 12, 50, 10.5, light);
  circle(c, 12, 50, 9.5, '#d4142a');
  path(c, 'M4 57L14 45L11 44L21 43L6 58Z', light);
  type(c, 'UniCredit', 60, 50, 77, 18, dark, '700 100px Arial', 13, light);
}
function ibm(c, col = light) {
  type(c, 'IBM', 50, 50, 98, 82, col, 'bold 100px Georgia,serif', 2, col);
  c.save();
  c.globalCompositeOperation = 'destination-out';
  c.fillStyle = 'black';
  for (let i = 0; i < 7; i++) c.fillRect(0, 15 + i * 10.75, 100, 4.7);
  c.restore();
}
function sixteen(c) {
  c.transform(1, 0, -0.24, 1, 12, 0);
  path(
    c,
    'M1 27L23 8H35V75H44V90H5V75H17V33L1 45ZM90 8H63Q40 10 40 44V65Q40 91 66 91Q91 91 92 63Q92 39 74 39Q62 39 56 44Q57 23 70 23H90ZM67 52Q76 52 76 64Q76 77 66 77Q56 77 56 65Q56 52 67 52Z',
    light
  );
}
function vpower(c) {
  c.save();
  c.translate(0, 39);
  c.scale(0.21, 0.22);
  shellMark(c);
  c.restore();
  type(c, 'V-Power', 61, 50, 76, 15, light, '900 100px "Arial Black",sans-serif');
}
function art(c, key) {
  c.lineJoin = 'round';
  c.lineCap = 'round';
  switch (key) {
    case 'shell':
      shellMark(c);
      break;
    case 'crest':
      crest(c);
      break;
    case 'hp':
      hp(c);
      break;
    case 'pirelli':
      pirelli(c);
      break;
    case '16':
      sixteen(c);
      break;
    case 'uni':
      uni(c);
      break;
    case 'uni2':
      circle(c, 50, 23, 20, light);
      circle(c, 50, 23, 18.3, racing);
      path(c, 'M32 38L53 13L47 12L69 10L34 38Z', light);
      type(c, 'UniCredit', 50, 68, 95, 38, dark, 'bold 100px Arial', 12, light);
      break;
    case 'ibm':
      ibm(c);
      break;
    case 'ibmB':
      ibm(c, dark);
      break;
    case 'vpower':
      vpower(c);
      break;
    case 'ceva':
      type(c, 'CEVA', 50, 37, 99, 54, light, '500 100px "Arial Black", Arial');
      type(c, 'L O G I S T I C S', 75, 80, 47, 16, light);
      break;
    case 'peroni':
    case 'peroniB': {
      const col = key === 'peroni' ? light : dark;
      type(c, 'PERONI', 50, 24, 98, 38, col, 'bold 100px Georgia,serif');
      type(c, 'N A S T R O A Z Z U R R O', 50, 54, 88, 14, col);
      type(c, '0.0%', 50, 79, 39, 26, col);
      break;
    }
    case 'ray':
      type(c, 'Ray-Ban', 50, 49, 93, 77, light, 'italic 100px "Brush Script MT",cursive', 1.7, light);
      break;
    case 'puma':
      path(
        c,
        'M2 1Q18 54 43 48L73 36L79 24L91 22L98 32L91 44L81 38L79 54L69 46L42 63L25 90L15 93L24 79L31 54Q5 42 2 1Z',
        light
      );
      break;
    case 'dxc':
      word(c, 'D X C', light, '500 100px Arial');
      break;
    case 'bing':
      word(c, 'BingX', light, 'bold 100px Arial');
      break;
    case 'genesys':
      word(c, 'GENESYS', light, '500 100px Arial');
      break;
    case 'whoop':
      word(c, 'W H O O P', light, '500 100px Arial');
      break;
    case 'zcg':
      word(c, 'ZCG', dark, '500 100px Arial');
      break;
    case 'sabelt':
      c.fillStyle = gold;
      c.fillRect(0, 0, 100, 100);
      type(c, 'Sabelt', 50, 50, 92, 65, dark, 'italic bold 100px Arial');
      break;
    case 'zynB':
      word(c, 'ZYN', dark);
      break;
    case 'ambipar':
      word(c, 'ambipar®', light, '700 100px Arial');
      break;
    case 'ambB':
      word(c, 'ambipar®', dark, '700 100px Arial');
      break;
    case 'ib':
      word(c, 'Bitdefender', light, '600 100px Arial');
      break;
    case 'richard':
      word(c, 'R I C H A R D   M I L L E', light, 'bold 100px Arial');
      break;
    case 'emergency':
      circle(c, 50, 50, 48, racing);
      circle(c, 50, 50, 42, light);
      type(c, 'E', 50, 50, 44, 60, racing, '100px Arial');
      break;
    case 'gen':
      word(c, 'Vantage', light, '500 100px Arial');
      break;
    case 'silver':
      circle(c, 20, 50, 18, light);
      circle(c, 20, 50, 12, dark);
      path(c, 'M11 57L20 38L29 57Z', light);
      type(c, 'IIR', 69, 50, 57, 66, light, '700 100px Arial');
      break;
    default:
      word(c, key);
  }
}
// Packed transparent livery sheet. Entries use different native aspect ratios.
function atlas() {
  const entries = {},
    list = [
      ['hp', 1],
      ['shell', 1],
      ['crest', 0.85],
      ['16', 1.32],
      ['vpower', 1, 0.354, 0.646],
      ['uni', 1, 0.365, 0.635],
      ['uni2', 1.7],
      ['peroni', 2.36],
      ['peroniB', 2.36],
      ['ibm', 2.53],
      ['ibmB', 2.53],
      ['ceva', 3.3],
      ['pirelli', 4],
      ['ZYN', 2.8],
      ['zynB', 2.8],
      ['ray', 2.6],
      ['puma', 1.8],
      ['richard', 10],
      ['dxc', 4.5],
      ['bing', 4.7],
      ['genesys', 6.2],
      ['whoop', 6.6],
      ['zcg', 2.3],
      ['sabelt', 3.7],
      ['ambipar', 4],
      ['ib', 6.4],
      ['emergency', 1],
      ['gen', 4],
      ['silver', 2.2],
      ['ambB', 4],
    ];
  const W = 2048,
    H = 2048;
  const map = canvasTexture(W, H, (c) => {
    list.forEach(([key, asp, a = 0, b = 1], i) => {
      const col = i % 5,
        row = Math.floor(i / 5),
        sz = 382;
      let w = Math.min(sz, 308 * asp),
        h = w / asp,
        x = col * 408 + 14,
        y = row * 338 + (338 - h * (b - a)) / 2 - h * a;
      c.save();
      c.translate(x, y);
      c.scale(w / 100, h / 100);
      art(c, key);
      c.restore();
      entries[key] = [(x - 2) / W, 1 - (y + h * b + 2) / H, (w + 4) / W, (h * (b - a) + 4) / H];
    });
  });
  map.name = 'SF-26 • painted markings';
  const mat = material('Livery | screen print', 0xffffff, 0.05, 0.39, {
    map,
    alphaTest: 0.33,
    side: T.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1.1,
    polygonOffsetUnits: -1.5,
    alphaToCoverage: true,
  });
  return function mark(parent, key, fn, nu = 12, nv = 6) {
    const [x, y, w, h] = entries[key];
    let obj = surface(parent, mat, nu, nv, (u, q) => [...fn(u, q), x + w * u, y + h * q], true);
    obj.castShadow = false;
    return obj;
  };
}
function sidewallTexture() {
  return canvasTexture(2048, 2048, (c, N) => {
    const random = seeded(162);
    c.translate(N / 2, N / 2);
    c.scale(N / 2, N / 2);
    const gr = c.createRadialGradient(0, 0, 0.66, 0, 0, 1);
    for (let [r, k] of [
      [0, '#101114'],
      [0.12, '#1a1b1e'],
      [0.3, '#202124'],
      [0.76, '#222326'],
      [0.9, '#1c1e21'],
      [1, '#19191c'],
    ])
      gr.addColorStop(r, k);
    c.fillStyle = gr;
    c.fillRect(-1, -1, 2, 2);
    for (let [r, w, col] of [
      [0.714, 0.009, '#36373a'],
      [0.736, 0.002, '#555459'],
      [0.78, 0.004, '#2d3034'],
      [0.893, 0.002, '#3b3d41'],
      [0.924, 0.003, '#17191d'],
      [0.931, 0.003, '#292b2e'],
    ]) {
      c.beginPath();
      c.arc(0, 0, r, 0, tau);
      c.strokeStyle = col;
      c.lineWidth = w;
      c.stroke();
    }
    for (let i = 0; i < 2000; i++) {
      c.save();
      c.rotate(random() * tau);
      c.fillStyle = 'rgba(135,139,148,.10)';
      c.fillRect(0, 0.73 + 0.2 * random(), 0.002, 0.002 + 0.02 * random());
      c.restore();
    }
    for (let j = 0; j < 2; j++) {
      c.save();
      c.rotate(j * pi - 0.25);
      const s = 'P ZERO';
      for (let i = 0; i < s.length; i++) {
        c.save();
        c.rotate((i - 2.5) * 0.157);
        c.translate(0, -0.853);
        c.transform(1, 0, -0.27, 1, 0, 0);
        c.scale(0.0012, 0.00113);
        if (s[i] !== ' ') type(c, s[i], 0, 0, 101, 91, '#dfddd3', '900 100px "Arial Black",Arial');
        c.restore();
      }
      c.rotate(pi / 2);
      c.save();
      c.translate(0, -0.864);
      c.scale(0.00565, 0.00118);
      c.translate(-50, -50);
      pirelli(c);
      c.restore();
      for (let t of [-1, 1]) {
        c.save();
        c.rotate(t * 0.346);
        for (let k = 0; k < 10; k++) {
          c.rotate(t * 0.041);
          c.fillStyle = '#d8d7d1';
          c.fillRect(0, -0.91 + (k % 2) * 0.045, 0.043, 0.042);
        }
        c.restore();
      }
      c.save();
      c.rotate(0.97);
      type(c, 'P ZERO  •  R18', 0, -0.793, 0.25, 0.024, '#6c6e73', '500 100px Arial');
      c.restore();
      c.save();
      c.rotate(-0.59);
      c.beginPath();
      c.arc(0, -0.862, 0.027, 0, tau);
      c.lineWidth = 0.003;
      c.strokeStyle = '#b0afa9';
      c.stroke();
      c.restore();
      c.restore();
    }
  });
}
export function paints(standard = true) {
  const mark = standard ? atlas() : null;
  const coat = (color, name) => {
    let m = new T.MeshPhysicalMaterial({
      color,
      metalness: 0.23,
      roughness: 0.247,
      clearcoat: 0.78,
      clearcoatRoughness: 0.154,
      side: T.DoubleSide,
    });
    m.name = name;
    return m;
  };
  let red = coat(0xd80021, 'Rosso | gloss'),
    white = coat(0xf4f3ed, 'Bianco | gloss');
  const weave = canvasTexture(
    512,
    512,
    (c, w) => {
      for (let j = 0; j < 64; j++)
        for (let i = 0; i < 64; i++) {
          let X = i * 8,
            Y = j * 8,
            r = (i + j) % 4 < 2;
          const g = c.createLinearGradient(X, Y, X + (r ? 8 : 0), Y + (r ? 0 : 8));
          g.addColorStop(0, r ? '#121319' : '#191b21');
          g.addColorStop(0.5, r ? '#23252b' : '#30323a');
          g.addColorStop(1, '#15171c');
          c.fillStyle = g;
          c.fillRect(X, Y, 8, 8);
        }
    },
    true,
    true
  );
  weave.repeat.set(6, 4);
  const carbon = material('Twill | carbon laminate', 0xffffff, 0.56, 0.438, {
    map: weave,
    side: T.DoubleSide,
  });
  carbon.envMapIntensity = 0.48;
  const satin = material('Carbon | satin', 0x191b21, 0.45, 0.33, { side: T.DoubleSide });
  const black = material('Interior | black', 0x090a0f, 0.11, 0.68, { side: T.DoubleSide });
  const metal = material('Alloy | polished', 0x9fa2aa, 0.88, 0.22, { side: T.DoubleSide });
  const gun = material('Graphite | anodised', 0x383944, 0.81, 0.25, { side: T.DoubleSide });
  const goldM = material('Brass | fitting', 0xf3ae34, 0.73, 0.24);
  const blue = coat(0x0841a9, 'Blue | rear wing');
  const rubberMap = canvasTexture(
    1024,
    256,
    (c, w, h) => {
      let rand = seeded(1748),
        a = c.createImageData(w, h),
        d = a.data;
      for (let j = 0; j < h; j++) {
        let line = rand() * 3;
        for (let i = 0; i < w; i++) {
          let k = 4 * (j * w + i),
            m = 21 + line + rand() * 9 + (rand() < 0.002 ? -8 : 0);
          d[k] = m;
          d[k + 1] = m + 0.3;
          d[k + 2] = m + 2;
          d[k + 3] = 255;
        }
      }
      c.putImageData(a, 0, 0);
    },
    true,
    true
  );
  const tyre = material('Slick | tread', 0xffffff, 0.02, 0.66, {
    map: rubberMap,
    bumpMap: rubberMap,
    bumpScale: 0.0017,
    side: T.DoubleSide,
  });
  const wall = standard && material('Slick | white print', 0xffffff, 0.02, 0.65, {
    map: sidewallTexture(),
    side: T.DoubleSide,
  });
  const led = material('Rear safety LED', 0xff270b, 0.18, 0.24, {
    emissive: 0xff1600,
    emissiveIntensity: 3.9,
  });
  const belt = material('Belts | textile', 0x343740, 0, 0.8, { side: T.DoubleSide });
  return { red, white, carbon, satin, black, metal, gun, gold: goldM, blue, tyre, wall, led, mark, belt };
}

export { path, circle, type, shellMark, crest };
