// Reconstructed lettering and silhouettes are drawn locally at texture resolution.
import * as T from '../three.mjs';
import { tau, pi, material, surface, clamp, seeded } from '../geometry.js';
import { paints, canvasTexture, crest, shellMark, path, circle, type } from '../livery.js';
const W = '#f7f8fb',
  B = '#0c0f14',
  R = '#e7072b',
  Y = '#ffce09',
  A = '#00c6be';
const heavy = '900 100px "Arial Black",Helvetica,Arial,sans-serif',
  regular = '500 100px Arial,sans-serif',
  bold = '700 100px Arial,sans-serif';
function text(c, txt, color = W, font = heavy, outline = 0, edge = B) {
  type(c, txt, 50, 50, 97, 88, color, font, outline, edge);
}
function star(c, x, y, r, col, outline = false) {
  c.save();
  c.translate(x, y);
  c.scale(r, r);
  if (outline) {
    c.strokeStyle = col;
    c.lineWidth = 0.071;
    c.beginPath();
    c.arc(0, 0, 0.95, 0, tau);
    c.stroke();
  }
  for (let j = 0; j < 3; j++) {
    path(c, 'M0 -1 L.107 .011 L0 .095 L-.107 .011 Z', col);
    c.rotate(tau / 3);
  }
  c.restore();
}
function comb(c) {
  c.save();
  c.translate(50, 50);
  c.scale(21, 25);
  for (let i = 0; i < 3; i++) {
    c.rotate((2 * pi) / 3);
    for (let j = -1; j <= 1; j++) c.fillRect(-0.061 + j * 0.31, -1.24, 0.12, 0.73);
  }
  c.restore();
}
function bull(c, outline = Y, fill = '#f0062d') {
  // Profile of the charging bull. Local x goes from horns to hind hooves.
  c.save();
  c.scale(1 / 3, 1);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  const d =
    'M17 52 Q5 52 1 37 Q12 44 20 38 L34 28 L44 27 L55 16 Q68 11 86 14 Q101 3 126 5 L148 11 Q161 9 178 12 L194 14 Q227 12 244 28 L263 40 Q270 45 283 42 L294 49 L300 58 L293 61 L283 56 L273 56 L260 53 L234 46 L252 64 L274 67 L283 78 L278 83 L266 78 L244 76 L230 70 L207 55 L193 57 Q174 59 151 45 L145 53 L150 66 L161 63 L169 69 L159 76 L139 80 L126 74 L120 62 L117 68 L107 79 L94 83 L84 94 L73 97 L72 87 L86 73 L99 65 L99 54 Q87 60 76 59 L67 55 L53 70 L49 63 L41 73 L32 74 L25 65 L18 66 Q5 65 2 53 L16 58Z';
  path(c, d, fill, outline, 7);
  path(c, 'M13 48 Q22 51 42 44 Q34 55 15 52Z', outline);
  path(c, 'M18 58 L27 55 L23 60Z', outline);
  path(
    c,
    'M73 29 Q86 30 99 43 Q88 28 76 24Z M108 14 Q124 17 126 36 L130 27 Q127 15 108 14Z M197 25 Q194 41 208 48 L199 35Z',
    outline
  );
  path(c, 'M216 19 Q252 13 263 24 Q268 34 279 29 L291 25', null, outline, 3);
  c.restore();
}
function chrome(c) {
  circle(c, 50, 50, 49, '#f6f4ef');
  for (let i = 0; i < 3; i++) {
    c.save();
    c.translate(50, 50);
    c.rotate((i * tau) / 3);
    c.beginPath();
    c.moveTo(-17, 10);
    c.lineTo(-41.57, -24);
    c.arc(0, 0, 48, (7 * pi) / 6, (11 * pi) / 6);
    c.lineTo(0, -15);
    c.closePath();
    c.fillStyle = ['#ee3528', '#f8c10a', '#15a75b'][i];
    c.fill();
    c.restore();
  }
  circle(c, 50, 50, 23, W);
  circle(c, 50, 50, 19, '#167ee5');
}
function checkers(c, col = W) {
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++)
      if (i !== 1 || j !== 1) {
        c.fillStyle = col;
        c.fillRect(1 + i * 10, 5 + j * 30, 10, 30);
      }
  c.fillStyle = col;
  for (const [i, j] of [
    [0, 0],
    [2, 0],
    [0, 1],
    [1, 1],
    [0, 2],
    [2, 2],
    [3, 0],
    [5, 0],
    [4, 1],
    [3, 2],
    [5, 2],
  ])
    c.fillRect(37 + 10.3 * i, 5 + j * 30, 10.3, 30);
}
function badge(c, name, D) {
  c.lineCap = 'round';
  c.lineJoin = 'round';
  if (name[0] === ':') return text(c, name.slice(1), B, bold);
  if (name[0] === '+') return text(c, name.slice(1), W, bold);
  switch (name) {
    case 'ferrari':
      crest(c);
      break;
    case 'shell':
      shellMark(c);
      break;
    case 'star':
      circle(c, 50, 50, 48, '#17202b');
      star(c, 50, 50, 47, W, true);
      break;
    case 'starB':
      star(c, 50, 50, 48, B, true);
      break;
    case 'vodafone':
      circle(c, 50, 50, 48, W);
      path(c, 'M69 13Q42 23 50 37Q82 39 77 63Q70 87 44 82Q19 77 19 51Q22 20 69 13Z', R);
      break;
    case 'fiat':
      text(c, 'FIAT', W, heavy);
      break;
    case 'B':
      path(c, 'M9 89 48 10 81 10 64 24 44 25 34 48H57L48 66H27L16 89Z', R);
      path(
        c,
        'M79 15Q97 21 87 39L75 48Q95 59 78 76Q71 89 55 89H21L30 72H53Q65 72 69 61Q69 55 57 55L63 40Q81 38 79 15Z',
        B
      );
      break;
    case 'renault':
      path(c, 'M50 2L85 50L50 98L15 50Z M50 23L32 50L50 78L68 50Z', '#f4f4ed', '#262c33', 2.5);
      path(c, 'M50 3L50 22L33 50L50 78L50 98L15 50Z', '#abaeaf');
      break;
    case 'twins':
      circle(c, 50, 50, 30, Y);
      c.save();
      c.translate(51, 16);
      c.scale(0.48, 0.73);
      bull(c, D.rb7 ? W : Y);
      c.restore();
      c.save();
      c.translate(49, 16);
      c.scale(-0.48, 0.73);
      bull(c, D.rb7 ? W : Y);
      c.restore();
      break;
    case 'bull':
      bull(c, D.rb7 ? W : Y);
      break;
    case 'rb':
      text(c, 'Red Bull', D.rb7 ? '#f0111b' : '#ee1435', heavy, D.rb7 ? 8 : 0, W);
      break;
    case 'red':
    case 'bullword':
      text(c, name === 'red' ? 'Red' : 'Bull', D.rb7 ? '#f80b23' : '#f0092d', heavy, D.rb7 ? 8 : 0, W);
      break;
    case 'oracle':
      text(c, 'ORACLE', W, regular, 2, W);
      break;
    case 'rauch':
      c.save();
      c.translate(50, 50);
      c.scale(1, 0.96);
      circle(c, 0, 0, 47, R);
      circle(c, 0, 0, 44, Y);
      type(c, 'RAUCH', 3, 0, 71, 44, '#145634', bold);
      c.restore();
      break;
    case 'mobil':
      type(c, 'M', 14, 50, 27, 75);
      type(c, 'o', 36, 61, 19, 53, R);
      type(c, 'bil', 61, 50, 31, 75);
      c.strokeStyle = W;
      c.lineWidth = 2;
      c.strokeRect(80, 8, 18, 84);
      type(c, '1', 89, 48, 13, 63);
      break;
    case 'petro':
      path(
        c,
        'M39 2L84 50Q96 71 75 88Q53 105 25 88Q3 72 18 47L42 21L30 2Z M51 39A25 25 0 1 0 51.1 39',
        '#02c9ca',
        W,
        3
      );
      circle(c, 50, 64, 20, A);
      break;
    case 'amg':
      type(c, '//// AMG', 50, 49, 98, 85, W, 'italic 900 100px Arial');
      break;
    case 'chrome':
      chrome(c);
      break;
    case 'chromeWord':
      type(c, 'Chr', 22.5, 50, 44, 81, W, bold);
      c.save();
      c.translate(44, 31);
      c.scale(0.163, 0.612);
      chrome(c);
      c.restore();
      type(c, 'me', 80, 62, 39, 57, W, bold);
      break;
    case 'okx':
      checkers(c, W);
      break;
    case 'okxB':
      checkers(c, B);
      break;
    case 'mc':
      path(c, 'M5 52 Q53 8 84 16Q106 21 88 55L69 89Q89 34 59 35Q36 35 5 52Z', '#ff7715');
      break;
    case 'master':
      circle(c, 33, 50, 32, '#f01826');
      circle(c, 67, 50, 32, '#f7970e');
      path(c, 'M50 23Q79 50 50 77Q21 50 50 23Z', '#ff5e0c');
      break;
    case 'number':
      if (D.ferrari || D.rb7) {
        circle(c, 50, 50, 48, W);
        circle(c, 50, 50, 46, D.ferrari ? W : '#112052');
      }
      type(
        c,
        String(D.number),
        50,
        50,
        D.ferrari || D.rb7 ? 39 : 94,
        D.ferrari || D.rb7 ? 76 : 90,
        D.w06 || D.rb21 || D.rb7 ? '#ed182d' : D.ferrari || D.mcl ? B : W,
        'italic 900 100px "Arial Black",Arial',
        D.rb7 || D.w06 ? 3 : 0,
        W
      );
      break;
    case 'numSide':
      text(c, String(D.number), D.mcl ? B : W, 'italic 900 100px "Arial Black",Arial');
      break;
    case 'inet':
      text(c, 'INEOS', W, 'bold 100px Georgia');
      break;
    case 'iwc':
      type(c, 'IWC', 50, 32, 62, 49, W, 'bold 100px Georgia');
      type(c, 'S C H A F F H A U S E N', 50, 78, 95, 18, W, '100px Georgia');
      break;
    case 'blackberry':
      for (let i = 0; i < 7; i++) {
        c.fillStyle = B;
        c.fillRect(1 + (i % 3) * 5, 4 + Math.floor(i / 3) * 32, 3.9, 21);
      }
      type(c, 'BlackBerry', 59, 48, 81, 83, B, 'italic bold 100px Arial');
      break;
    case 'total':
      text(c, 'TOTAL', W, heavy);
      break;
    case 'dell':
      type(c, 'DELL', 50, 32, 68, 57, B, heavy);
      type(c, 'Technologies', 50, 77, 96, 27, B, regular);
      break;
    case 'workday':
      type(c, 'workday', 50, 62, 89, 66, B, regular);
      path(c, 'M25 27Q47 -13 75 27', null, '#458bdd', 3);
      break;
    case 'redStripe':
      c.fillStyle = W;
      c.fillRect(0, 0, 100, 100);
      c.fillStyle = D.paint;
      for (let i = 0; i < 20; i++) c.fillRect(1 + i * 5, 0, 3.5, 100);
      break;
    case 'meta':
      comb(c);
      break;
    default:
      text(c, name, W, bold);
  }
}
function decals(D) {
  const common = ['number', 'numSide', '+P ZERO', '+Pirelli', '+Sabelt', '+E', '+PIRELLI'];
  const list = common.concat(
    D.ferrari
      ? [
          'ferrari',
          'shell',
          'vodafone',
          '+vodafone',
          'B',
          'fiat',
          '+AMD',
          '+Shell',
          ':vodafone',
          '+Bridgestone',
          'redStripe',
          ':Bridgestone',
          '+OLYMPUS',
          '+Tic Tac',
          '+M A H L E',
          '+FILA',
        ]
      : D.redbull
        ? [
            'renault',
            'twins',
            'bull',
            'rb',
            'red',
            'bullword',
            'rauch',
            'total',
            '+CASIO',
            '+PEPE JEANS',
            '+SINGHA',
            '+RENAULT',
            'oracle',
            'mobil',
            '+HONDA',
            '+ROKT',
            '+HRC',
            '+AT&T',
            '+CARLYLE',
            '+1Password',
            '+SIEMENS',
            '+VISA',
            '+GATE',
            '+Hard Rock',
            '+BYBIT',
            '+citrix',
            '+inter.mx',
            '+TAG HEUER',
            '+P Zero',
          ]
        : D.mercedes
          ? [
              'star',
              'starB',
              '+PETRONAS',
              ':PETRONAS',
              'petro',
              'inet',
              'amg',
              '+EPSON',
              ':EPSON',
              '+CROWDSTRIKE',
              '+AMD',
              '+BOSE',
              '+TeamViewer',
              '+-T-',
              'iwc',
              'blackberry',
              '+BOSS',
              '+SYNTIUM',
              ':SYNTIUM',
              ':PIRELLI',
              '+TIBCO',
              '+UBS',
              '+TOMMY HILFIGER',
              '+PRIMAX',
              '+EQ POWER+',
              '+F1 W11',
              '+MERCEDES-BENZ',
            ]
          : [
              'chrome',
              'chromeWord',
              'okx',
              'okxB',
              'mc',
              'master',
              'dell',
              'workday',
              ':VELO',
              '+VELO',
              '+DP WORLD',
              ':RICHARD MILLE',
              '+ARROW',
              ':ARROW',
              '+cisco',
              '+allwyn',
              ':allwyn',
              ':webex',
              ':Hilton',
              ':DP WORLD',
              '+Jack Daniel’s',
              ':DEWALT',
              '+alpinestars',
              ':FxPro',
              '+Dropbox',
              ':Dropbox Team',
              '+Google',
              '+darktrace',
            ]
  );
  const entries = new Map(),
    N = 2048,
    rows = Math.ceil(list.length / 4),
    H = Math.floor(N / rows);
  const map = canvasTexture(N, N, (c) => {
    list.forEach((key, i) => {
      const x = (i % 4) * 512 + 5,
        y = Math.floor(i / 4) * H + 6,
        w = 502,
        h = H - 12;
      c.save();
      c.translate(x, y);
      c.scale(w / 100, h / 100);
      badge(c, key, D);
      c.restore();
      entries.set(key, [x / N, 1 - (y + h) / N, w / N, h / N]);
    });
  });
  map.name = D.name + ' • printed artwork';
  const m = material('Livery | screen print', 0xffffff, 0.06, 0.397, {
    map,
    alphaTest: 0.37,
    side: T.DoubleSide,
    alphaToCoverage: true,
    polygonOffset: true,
    polygonOffsetFactor: -1.1,
    polygonOffsetUnits: -2,
  });
  return (parent, key, fn, n = 16, j = 8) => {
    const uv = entries.get(key);
    if (!uv) throw Error('Missing paint ' + key);
    const obj = surface(
      parent,
      m,
      n,
      j,
      (u, v) => [...fn(u, v).slice(0, 3), uv[0] + u * uv[2], uv[1] + v * uv[3]],
      true
    );
    obj.castShadow = false;
    return obj;
  };
}
function colourWash(c, x, y, w, h, colors) {
  c.save();
  c.translate(x, y);
  c.scale(w, h);
  const g = c.createRadialGradient(0, 0, 0.04, 0, 0, 1);
  colors.forEach((k, i) => g.addColorStop(i / (colors.length - 1), k));
  c.fillStyle = g;
  c.fillRect(-1, -1, 2, 2);
  c.restore();
}
function lateral(c, D, part) {
  const { paint, trim } = D;
  // Coordinates in millimetres, y positive upwards. The same mask is mirrored on both flanks.
  c.fillStyle = paint;
  c.fillRect(-1500, 0, 6100, 1250);
  const cow = part === 'engine',
    pod = part === 'pod',
    hull = part === 'tub';
  if (D.ferrari) {
    if (cow) {
      path(c, 'M1470 688L1660 826L1850 776L2040 752L2260 549L2240 403L1653 446L1503 521Z', W);
      path(c, 'M1470 687L1689 795L1996 714L2200 493L1854 569L1659 521Z', paint);
      c.fillStyle = W;
      for (let n = 0; n < 17; n++) c.fillRect(1620 + n * 19, 513, 10, 171);
    }
    if (hull) {
      path(c, 'M-1100 203L-240 269L430 101L770 93L800 0L-1130 0Z', '#1a1b1e');
    }
  }
  if (D.rb7) {
    if (hull) {
      for (let [j, col] of ['#90abcd', '#2f69b3', '#e52d2e'].entries()) {
        const y = 363 + 62 * j;
        path(
          c,
          'M-710 490 Q-373 ' +
            (y + 87) +
            ' 1132 ' +
            y +
            ' L1140 ' +
            (y + 38) +
            ' Q-327 ' +
            (y + 110) +
            ' -710 503Z',
          col
        );
      }
      path(
        c,
        'M-975 0V790H-531L-597 573Q-550 534 -559 493Q-571 466 -497 410L-479 382L-591 304L-617 0Z',
        trim
      );
    } else if (cow) path(c, 'M1300 1200H2030Q1942 858 2100 765L1870 638L1532 676Z', trim);
    else {
      path(c, 'M824 532Q1650 775 2530 414L2440 650L843 754Z', '#1e4791');
      path(c, 'M870 351Q1802 562 2642 185L2077 94H900Z', '#112974');
    }
  }
  if (D.w06) {
    const gradient = c.createLinearGradient(50, 88, 50, 950);
    for (let [t, col] of [
      [0, '#363d43'],
      [0.16, '#969da3'],
      [0.33, '#e8eaeb'],
      [0.53, '#b8c1c7'],
      [0.64, '#9fa6aa'],
      [0.82, '#e4e7ea'],
      [1, '#b3b8bb'],
    ])
      gradient.addColorStop(t, col);
    c.fillStyle = gradient;
    c.fillRect(-1500, 0, 6100, 1250);
    if (cow) {
      path(c, 'M1440 585Q1973 649 2251 956Q2311 743 2955 583L3214 526L1551 435Z', '#1d252b');
      path(c, 'M1499 569Q2160 538 2739 753L2995 628Q2098 623 1499 564Z', '#10151c');
    }
    if (pod) {
      colourWash(c, 1572, 396, 929, 173, ['#03d9d1', '#00bcc1', '#04566288', '#0e192500']);
      path(c, 'M986 531Q1262 263 2399 395Q1940 151 1510 232Q1190 280 986 531Z', '#0484927c');
      path(c, 'M1025 443Q1235 580 2087 396Q1560 594 1042 546Z', '#05ffff65');
    }
    if (hull) {
      path(c, 'M-945 159Q-409 615 511 665L510 704H-935Z', '#4b575b');
      path(c, 'M-921 225Q-274 489 812 664L851 944H-1020Z', '#6c787e22');
    }
  }
  if (D.w11) {
    if (!hull) {
      colourWash(c, 2370, 623, 1088, 571, ['#525760', '#282e37', '#111319']);
      const rng = seeded(2020);
      for (let i = 0; i < 22; i++)
        for (let j = 0; j < 43; j++) {
          let x = 1315 + 53 * j + 26 * (i % 2),
            y = 202 + i * 44;
          const f = clamp((x - 1362) / 616) * clamp((3650 - x) / 550) * clamp((y - 215) / 267);
          c.globalAlpha = f * (0.72 + 0.24 * rng());
          star(c, x, y, -22, i === 10 && j === 28 ? '#ff1018' : '#e2e5eb');
        }
      c.globalAlpha = 1;
    }
    if (cow) {
      path(c, 'M1580 1155H2562L2474 952L2350 882L2281 862L1640 853Z', '#9d0a3c');
      path(c, 'M1591 864Q2050 822 2385 884L2455 961L2411 882Q1913 785 1591 864Z', '#f63b68');
    }
    if (pod || hull)
      path(
        c,
        'M-835 195 Q-396 529 185 585 Q639 634 1075 446Q1664 154 2664 351Q1727 115 1055 409 Q629 586 189 555Q-409 508 -835 195Z',
        trim
      );
  }
  if (D.rb21) {
    if (hull) {
      path(c, 'M-1500 0V1000H-531L-674 483L-642 383L-599 106Z', trim);
      path(c, 'M-384 423L969 531L603 470L-534 401Z', '#f41734');
      path(c, 'M-215 468L703 575L21 473Z', '#8c1a38');
    }
    if (pod) path(c, 'M895 634 Q1316 600 2165 515L2107 507L871 608Z', '#ec1537');
    if (cow) path(c, 'M1631 1200 H2184 L2083 867 L2171 788 Q1834 741 1644 695Z', trim);
  }
  if (D.mcl) {
    if (hull) {
      path(c, 'M-1093 119Q-598 315 -445 401L-416 414L-338 436L689 504L1008 609L1063 973L-1150 897Z', trim);
      path(c, 'M-211 304L322 453L994 592L933 368L517 311Z', '#173574');
    }
    if (!hull) {
      path(c, 'M1882 4 Q2121 149 2370 319L2594 493L2756 652L3004 864L3603 747V0Z', trim);
      path(c, 'M2080 86Q2896 479 3209 511L3665 443V61Z', '#fc570f');
      if (pod) path(c, 'M855 653L1562 581L1430 347L937 414Z', trim);
      if (cow) path(c, 'M1507 1207H2242L2050 895L1600 897Z', trim);
    }
  }
}
function nosePaint(c, D) {
  c.fillStyle = D.paint;
  c.fillRect(-1500, -450, 4400, 900);
  if (D.rb7) {
    c.fillStyle = D.trim;
    c.fillRect(-1140, -480, 599, 960);
    for (const [z, col] of [
      [0, '#fff'],
      [-29, '#e71632'],
      [29, '#e71632'],
      [17, '#9bbedf'],
      [-17, '#9bbedf'],
    ]) {
      c.fillStyle = col;
      c.fillRect(-533, z - 2.7, 1451, 5.4);
    }
  }
  if (D.rb21) {
    c.fillStyle = D.trim;
    c.fillRect(-1500, -400, 866, 800);
    for (let s of [-1, 1]) {
      c.save();
      c.scale(1, s);
      path(c, 'M-509 119 L320 125 L414 166 L-451 143Z', '#ff1734');
      c.restore();
    }
  }
  if (D.mcl) {
    c.fillStyle = D.trim;
    c.fillRect(-952, -444, 1860, 888);
    path(c, 'M-1130 0L-1086 107L-1017 32L-1017 -32L-1086 -107Z', '#222327');
  }
  if (D.w06 || D.w11) {
    c.fillStyle = D.w06 ? '#808c93' : '#23252d';
    c.fillRect(-1090, -480, 2504, 960);
    for (let s of [-1, 1]) {
      c.save();
      c.scale(1, s);
      path(c, 'M-855 67Q-235 105 59 121L614 148L957 193L1034 229Q-257 101 -855 70Z', D.trim);
      c.restore();
    }
    if (D.w11)
      for (let [i, col] of [W, '#4576b3', '#ca1438'].entries()) {
        c.fillStyle = col;
        c.fillRect(-561 + 14 * i, -89, 15, 178);
      }
  }
  if (D.ferrari) {
    for (let i = 0; i < 11; i++) {
      c.fillStyle = W;
      c.fillRect(-50 + i * 53, -155, 26, 310);
    }
    c.fillStyle = W;
    c.fillRect(536, -187, 33, 374);
  }
}
export function colours(D) {
  const m = paints(false);
  m.mark = decals(D);
  function enamel(name, color, map = null) {
    let o = new T.MeshPhysicalMaterial({
      color,
      map,
      side: T.DoubleSide,
      metalness: D.w06 ? 0.51 : D.redbull ? 0.13 : 0.21,
      roughness: D.rb21 ? 0.411 : D.mcl ? 0.35 : D.w11 ? 0.31 : D.rb7 ? 0.291 : 0.265,
      clearcoat: D.rb21 ? 0.115 : D.mcl ? 0.392 : D.w11 ? 0.35 : D.rb7 ? 0.525 : 0.725,
      clearcoatRoughness: 0.188,
    });
    if (D.w11 || D.rb7 || D.rb21 || D.mcl) o.specularIntensity = 0.67;
    o.name = D.name + ' | ' + name;
    return o;
  }
  m.base = enamel('base', D.paint);
  m.accent = enamel('accent', D.trim);
  m.turq = enamel('teal', '#00cbc5');
  m.silver = enamel('silver', '#bac1c4');
  m.wine = enamel('cabernet', '#950b37');
  m.rim = material('Wheel alloy', D.rim, 0.77, 0.283, { side: T.DoubleSide });
  m.disc = material('Brake rotor', 0x585966, 0.71, 0.515, { side: T.DoubleSide });
  m.floor = new T.MeshPhysicalMaterial({
    color: 0x93959c,
    metalness: 0.08,
    ior: 1.12,
    specularIntensity: 0.18,
    roughness: 0.64,
    map: m.carbon.map,
    side: T.DoubleSide,
  });
  m.floor.name = 'Floor | carbon mat';
  m.rubber = material('Tyre | bead', 0x16171a, 0.015, 0.84, { side: T.DoubleSide });
  m.yellow = material('T camera | yellow', D.mcl ? 0xe5ff04 : 0xf7d112, 0.15, 0.32);
  const tex = (part, x0, x1) => {
    let map = canvasTexture(2048, 1024, (c, w, h) => {
      c.setTransform(w / (x1 - x0), 0, 0, -h / 1160, (-w * x0) / (x1 - x0), h);
      lateral(c, D, part);
    });
    map.name = D.name + ' ' + part;
    const mat = enamel(part, W, map);
    mat.userData = { x0, x1 };
    return mat;
  };
  m.tub = tex('tub', -1300, 2200);
  m.pod = tex('pod', 560, 3930);
  m.engine = tex('engine', 1220, 3910);
  const paint = canvasTexture(2048, 512, (c, w, h) => {
    c.setTransform(w / 3030, 0, 0, h / 780, (w * 1230) / 3030, h / 2);
    nosePaint(c, D);
  });
  m.nose = enamel('upper nose', W, paint);
  return m;
}
export function flank(m, p) {
  return [...p, (p[0] * 1000 - m.userData.x0) / (m.userData.x1 - m.userData.x0), p[1] / 1.16];
}
