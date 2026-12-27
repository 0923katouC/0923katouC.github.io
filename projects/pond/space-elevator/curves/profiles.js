import { T, state, screen, display, clock, clamp } from '../flight.mjs';
const $ = (k) => document.getElementById(k),
  svg = $('svg'),
  modes = Array.from(document.querySelectorAll('#modes button'));
const initial = new URLSearchParams(location.hash.slice(1)).get('s');
let mode = 0,
  time = initial !== null && Number.isFinite(+initial) ? screen(+initial).t : 1500,
  locked = true,
  L,
  W,
  span,
  yTop,
  Y,
  height;
const events = [
  [0, '发射'],
  [2, '过载峰值'],
  [4, '涡扇爬升'],
  [64, '火箭推进'],
  [180, '缆索牵引'],
  [1500, '匀速巡航'],
  [2700, '反向制动'],
  [3390, '最大减速度'],
  [4080, '进站接驳'],
  [4167, '磁吸梁下放'],
  [4192, '锁靴合拢'],
  [4200, '接驳完成'],
];
$('events').innerHTML =
  '<option value="">定位至阶段</option>' +
  events.map(([v, t]) => '<option value="' + v + '">' + t + '</option>').join('');
const colors = ['#123f75', '#69399d', '#a33f2e', '#00705b'];
function timeAt(q) {
  return [T * q, screen(q * 600).t, 4 * q, 4080 + 120 * q][mode];
}
function axis(t) {
  return [t / T, display(t) / 600, t / 4, (t - 4080) / 120][mode];
}
function value(x, n = 2) {
  return x.toLocaleString('en-US', { minimumFractionDigits: n, maximumFractionDigits: n });
}
function cursor() {
  const f = state(time),
    s = display(time);
  $('physical').textContent = clock(time, true) + '.' + String(Math.floor((time % 1) * 100)).padStart(2, '0');
  $('film').textContent = clock(s) + '.' + String(Math.floor((s % 1) * 100)).padStart(2, '0');
  $('dist').textContent = f.h < 1000 ? value(f.h, 2) + ' m' : value(f.h / 1000, 3) + ' km';
  $('speed').textContent = value(f.v, 2) + ' m/s';
  $('acc').textContent = value(f.a, 3) + ' m/s²';
  $('force').textContent = value(f.n, 3) + ' g';
  const u = axis(time);
  $('scrub').value = Math.round(u * 100000);
  $('jump').href = '../#s=' + s.toFixed(7);
  $('events').value = events.some(([v]) => Math.abs(v - time) < 1e-8) ? String(time) : '';
  document.querySelectorAll('.cursor').forEach((l) => {
    l.setAttribute('x1', L + u * span);
    l.setAttribute('x2', L + u * span);
  });
}
function draw() {
  const mobile = svg.clientWidth < 690;
  W = Math.max(302, Math.round(svg.clientWidth));
  height = Math.max(568, Math.min(925, innerHeight - (mobile ? 268 : 221)));
  L = mobile ? 73 : 105;
  span = W - L - (mobile ? 22 : 33);
  const font = mobile ? 11 : 14,
    ends = mode === 3,
    starts = mode === 2,
    short = starts || ends;
  const spec = [
    [
      ends ? '距泊位 [m]' : starts ? '距起点 [m]' : '距起点 [km]',
      ends ? [0, 200, 400, 600] : starts ? [0, 100, 200, 300, 400] : [0, 10000, 20000, 30000, 40000],
      (f) => (ends ? f.rem : starts ? f.h : f.h / 1000),
    ],
    [
      '速度 ' + (short ? '[m/s]' : '[km/s]'),
      ends ? [0, 2.5, 5, 7.5, 10] : starts ? [0, 50, 100, 150, 200] : [0, 5, 10, 15],
      (f) => (short ? f.v : f.v / 1000),
    ],
    [
      '加速度 [m/s²]',
      ends ? [-0.15, -0.1, -0.05, 0] : starts ? [0, 25, 50, 75, 100] : [-20, 0, 20, 40, 60, 80, 100],
      (f) => f.a,
    ],
    ['过载 [g]', ends ? [0, 0.005, 0.01, 0.015] : [0, 2, 4, 6, 8, 10], (f) => f.n],
  ];
  const maximum = [70, 10, 4, 120][mode],
    count = [7, mobile ? 5 : 10, 4, 6][mode],
    label = ['飞行时间 [min]', '放映时间 [min]', '飞行时间 [s]', '自进站开始的时间 [s]'][mode];
  const grid = Array.from({ length: count + 1 }, (_, i) => (i * maximum) / count);
  const times = [];
  const n = Math.max(750, Math.ceil(span * 1.6));
  for (let i = 0; i <= n; i++) times.push(timeAt(i / n));
  if (mode !== 3) for (let i = 0; i <= 400; i++) times.push(i * 0.01);
  if (mode < 2) {
    for (let i = 4; i < 260; i += 0.25) times.push(i);
    for (let [v] of events) times.push(v);
  }
  const data = times.sort((a, b) => a - b).map(state);
  const boxHeight = (height - 52) / 4,
    hh = boxHeight - (mobile ? 21 : 26);
  let result =
    '<rect width="100%" height="100%" fill="white"/><g font-family="Arial, PingFang SC, Microsoft YaHei, sans-serif" font-weight="400" font-size="' +
    font +
    '" fill="black">';
  const line = (x, y, X, Y, c, w = 0.65, cl = '') =>
    '<line class="' +
    cl +
    '" x1="' +
    x +
    '" x2="' +
    X +
    '" y1="' +
    y +
    '" y2="' +
    Y +
    '" stroke="' +
    c +
    '" stroke-width="' +
    w +
    '"/>';
  for (let j = 0; j < 4; j++) {
    let [name, ticks, get] = spec[j];
    let y0 = 11 + j * boxHeight;
    let lo = ticks[0],
      hi = ticks.at(-1),
      y = (v) => y0 + hh * (1 - (v - lo) / (hi - lo));
    result +=
      '<text transform="translate(' +
      (mobile ? 12 : 20) +
      ',' +
      (y0 + hh / 2) +
      ') rotate(-90)" text-anchor="middle">' +
      name +
      '</text>';
    for (let x of grid) {
      const p = L + (x / maximum) * span;
      result += line(p, y0, p, y0 + hh, '#d7dbe0') + line(p, y0 + hh, p, y0 + hh - 4, '#000', 0.86);
      if (j === 3)
        result +=
          '<text x="' +
          p +
          '" y="' +
          (y0 + hh + font + 7) +
          '" text-anchor="middle">' +
          Math.round(x) +
          '</text>';
    }
    for (let ytick of ticks) {
      const p = y(ytick);
      result += line(L, p, L + span, p, '#d7dbe0') + line(L, p, L + 4, p, '#000', 0.86);
      result +=
        '<text x="' +
        (L - 8) +
        '" y="' +
        (p + font * 0.33) +
        '" text-anchor="end">' +
        String(ytick).replace('-', '−') +
        '</text>';
    }
    const curve = data
      .map((f, k) => (k ? 'L' : 'M') + (L + span * axis(f.t)).toFixed(3) + ' ' + y(get(f)).toFixed(3))
      .join('');
    result +=
      '<path d="' +
      curve +
      '" fill="none" stroke="' +
      colors[j] +
      '" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"/>';
    result +=
      '<rect x="' +
      L +
      '" y="' +
      y0 +
      '" width="' +
      span +
      '" height="' +
      hh +
      '" stroke="black" stroke-width=".93" fill="none"/>';
    result += line(L, y0, L, y0 + hh, '#161616', 0.91, 'cursor');
    if (j === 3)
      result +=
        '<text x="' +
        (L + span / 2) +
        '" y="' +
        (y0 + hh + font * 2 + 21) +
        '" text-anchor="middle">' +
        label +
        '</text>';
  }
  svg.setAttribute('viewBox', '0 0 ' + W + ' ' + height);
  svg.innerHTML = result + '</g>';
  cursor();
}
function switchMode(k) {
  mode = k;
  modes.forEach((b, i) => {
    b.classList.toggle('on', k === i);
    b.setAttribute('aria-pressed', String(k === i));
  });
  if (mode === 2 && time > 4) time = 2;
  if (mode === 3 && time < 4080) time = 4140;
  draw();
}
modes.forEach((b, i) => (b.onclick = () => switchMode(i)));
function pick(e) {
  const box = svg.getBoundingClientRect();
  time = timeAt(clamp((e.clientX - box.left - L) / span));
  cursor();
}
svg.onpointerdown = (e) => {
  locked = false;
  svg.setPointerCapture(e.pointerId);
  pick(e);
};
svg.onpointermove = (e) => {
  if (!locked) pick(e);
};
svg.onpointerup = () => {
  locked = true;
};
svg.onpointercancel = () => {
  locked = true;
};
$('scrub').oninput = (e) => {
  time = timeAt(Number(e.target.value) / 100000);
  cursor();
};
$('events').onchange = (e) => {
  if (e.target.value === '') return;
  time = +e.target.value;
  if (axis(time) > 1 || axis(time) < 0) switchMode(0);
  else cursor();
};
$('save').onclick = () => {
  const c = svg.cloneNode(true);
  c.querySelectorAll('.cursor').forEach((e) => e.remove());
  c.setAttribute('width', W);
  c.setAttribute('height', height);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(
    new Blob([new XMLSerializer().serializeToString(c)], { type: 'image/svg+xml;charset=utf-8' })
  );
  a.download = '太空电梯-' + modes[mode].textContent + '.svg';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
window.addEventListener('resize', draw);
switchMode(0);
