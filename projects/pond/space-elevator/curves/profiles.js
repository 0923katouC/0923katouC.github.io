import {
  T,
  state,
  screen,
  display,
  preciseClock,
  clamp,
  EJECT,
  phases,
  returnPhases,
} from '../flight.mjs?v=20261229d';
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
  height;
let down = new URLSearchParams(location.hash.slice(1)).get('trip') === 'return';
let events, intervals;
function configure() {
  events = down ? returnPhases : phases;
  intervals = [
    [0, T],
    [0, 600],
    [0, down ? 10 : EJECT],
    [4080, T],
    [0, 120],
    [4150, T],
  ];
  $('trip').value = down ? 'return' : 'up';
  $('depart').textContent = down ? '点推离站' : '千米弹射';
  $('arrive').textContent = down ? '再入 120 秒' : '进站 120 秒';
  $('landing').hidden = !down;
  $('csv').href = (down ? './return.csv' : './flight.csv') + '?v=20261229d';
  $('csv').download = '太空电梯' + (down ? '返航' : '上行') + '记录.csv';
  $('events').innerHTML =
    '<option value="">定位至阶段</option>' +
    events.map(([v, t]) => '<option value="' + v + '">' + t + '</option>').join('');
}
$('trip').onchange = () => {
  down = $('trip').value === 'return';
  configure();
  switchMode(!down && mode === 5 ? 3 : mode);
  history.replaceState(null, '', '#s=' + display(time) + (down ? '&trip=return' : ''));
};
configure();
const colors = ['#123f75', '#69399d', '#a33f2e', '#00705b', '#986409'];
function timeAt(q) {
  const [lo, hi] = intervals[mode];
  return mode === 1 ? screen(600 * q).t : lo + q * (hi - lo);
}
function axis(t) {
  const [lo, hi] = intervals[mode];
  return mode === 1 ? display(t) / 600 : (t - lo) / (hi - lo);
}
function value(x, n = 2) {
  return x.toLocaleString('en-US', { minimumFractionDigits: n, maximumFractionDigits: n });
}
function cursor() {
  const f = state(time, down),
    s = display(time);
  $('physical').textContent = preciseClock(time, true);
  $('film').textContent = preciseClock(s);
  const berth = down ? mode === 2 || mode === 4 : mode === 3;
  const distance = berth ? f.rem : f.h;
  $('distLabel').textContent = berth ? '距方舟泊位' : '距地面站';
  $('dist').textContent = distance < 1000 ? value(distance, 2) + ' m' : value(distance / 1000, 3) + ' km';
  $('speed').textContent = value(f.v, 2) + ' m/s';
  $('acc').textContent = value(f.a, 3) + ' m/s²';
  $('force').textContent = value(f.n, 3) + ' g';
  $('power').textContent = value(100 * f.power, 1) + ' %';
  $('length').textContent = value(f.jetLength, 2) + ' m';
  const u = axis(time);
  $('scrub').value = Math.round(u * 100000);
  $('back').href = $('jump').href = '../#s=' + Math.ceil(s * 1e7) / 1e7 + (down ? '&trip=return' : '');
  $('events').value = events.some(([v]) => Math.abs(v - time) < 1e-8) ? String(time) : '';
  document.querySelectorAll('.cursor').forEach((l) => {
    l.setAttribute('x1', L + u * span);
    l.setAttribute('x2', L + u * span);
  });
}
function draw() {
  const mobile = svg.clientWidth < 690;
  W = Math.max(302, Math.round(svg.clientWidth));
  height = Math.max(mobile ? 600 : 655, Math.min(1050, innerHeight - svg.getBoundingClientRect().top - 54));
  L = mobile ? 73 : 105;
  span = W - L - (mobile ? 22 : 33);
  const font = mobile ? 11 : 14;
  const ground = '距地面站 [km]';
  const profiles = [
    [ground, [0, 10000, 20000, 30000, 40000], (f) => f.h / 1000],
    ['速度 [km/s]', down ? [-15, -10, -5, 0] : [0, 5, 10, 15], (f) => f.v / 1000],
    ['加速度 [m/s²]', down ? [-100, -50, 0, 50, 100] : [-25, 0, 25, 50, 75, 100], (f) => f.a],
    ['过载 [g]', [0, 3, 6, 9, 12], (f) => f.n],
  ];
  let spec = profiles;
  if (!down && mode === 3) {
    spec = [
      ['距泊位 [m]', [0, 200, 400, 600], (f) => f.rem],
      ['速度 [m/s]', [0, 2.5, 5, 7.5, 10], (f) => f.v],
      ['加速度 [m/s²]', [-0.15, -0.1, -0.05, 0], (f) => f.a],
      ['过载 [g]', [0, 0.005, 0.01, 0.015], (f) => f.n],
    ];
  } else if (down && mode === 2) {
    spec = [
      ['距泊位 [m]', [0, 250, 500, 750, 1000, 1250], (f) => f.distance],
      ['速度 [m/s]', [-500, -375, -250, -125, 0], (f) => f.v],
      ['加速度 [m/s²]', [-100, -75, -50, -25, 0], (f) => f.a],
      profiles[3],
    ];
  } else if (!down && mode === 2) {
    spec = [
      ['位移 [m]', [0, 250, 500, 750, 1000], (f) => f.h],
      ['速度 [m/s]', [0, 60, 120, 180, 240], (f) => f.v],
      ['加速度 [m/s²]', [0, 8, 16, 24, 32], (f) => f.a],
      ['过载 [g]', [0, 1, 2, 3, 4], (f) => f.n],
    ];
  } else if (mode === 4) {
    spec = [
      [down ? '距泊位 [km]' : ground, [0, 150, 300, 450, 600], (f) => f.distance / 1000],
      ['速度 [km/s]', down ? [-10, -7.5, -5, -2.5, 0] : [0, 2.5, 5, 7.5, 10], (f) => f.v / 1000],
      ['加速度 [m/s²]', down ? [-100, -75, -50, -25, 0] : [0, 25, 50, 75, 100], (f) => f.a],
      profiles[3],
    ];
  } else if (down && mode === 3) {
    spec = [
      [ground, [0, 30, 60, 90, 120], (f) => f.h / 1000],
      ['速度 [km/s]', [-4, -3, -2, -1, 0], (f) => f.v / 1000],
      ['加速度 [m/s²]', [0, 20, 40, 60, 80], (f) => f.a],
      profiles[3],
    ];
  } else if (down && mode === 5) {
    spec = [
      [ground, [0, 2, 4, 6, 8], (f) => f.h / 1000],
      ['速度 [m/s]', [-500, -375, -250, -125, 0], (f) => f.v],
      ['加速度 [m/s²]', [0, 10, 20, 30], (f) => f.a],
      ['过载 [g]', [0, 1, 2, 3, 4], (f) => f.n],
    ];
  }
  spec.push(['喷流功率 [%]', [0, 25, 50, 75, 100], (f) => f.power * 100]);
  const [loTime, hiTime] = intervals[mode];
  const maximum = mode < 2 ? hiTime / 60 : hiTime - loTime;
  const count = [7, mobile ? 5 : 10, down ? 5 : 4, 6, 6, 5][mode];
  const label =
    mode === 0
      ? '飞行时间 [min]'
      : mode === 1
        ? '放映时间 [min]'
        : loTime
          ? '自本段开始的时间 [s]'
          : '飞行时间 [s]';
  const grid = Array.from({ length: count + 1 }, (_, i) => (i * maximum) / count);
  const times = [];
  const n = Math.max(750, Math.ceil(span * 1.6));
  for (let i = 0; i <= n; i++) times.push(timeAt(i / n));
  for (const [v] of events) if (axis(v) >= 0 && axis(v) <= 1) times.push(v);
  if (mode < 2) {
    for (let j = 0; j <= 480; j++) times.push(j / 4, T - j / 4);
  }
  // Keep short firings visible even at the coarsest time scale.
  if (down && (mode < 2 || mode === 4)) for (let i = 270; i <= 640; i++) times.push(i / 100);
  const data = times.sort((a, b) => a - b).map((t) => state(t, down));
  const boxHeight = (height - 52) / spec.length,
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
  for (let j = 0; j < spec.length; j++) {
    let [name, ticks, get] = spec[j];
    let y0 = 11 + j * boxHeight;
    const inset = j === spec.length - 1 ? 4 : 0;
    let lo = ticks[0] - inset,
      hi = ticks.at(-1) + inset,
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
      if (j === spec.length - 1)
        result +=
          '<text x="' +
          p +
          '" y="' +
          (y0 + hh + font + 7) +
          '" text-anchor="middle">' +
          (mode === 2 && !down && x ? x.toFixed(2) : Math.round(x)) +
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
    if (j === spec.length - 1)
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
  if (axis(time) < 0 || axis(time) > 1) time = timeAt(0.5);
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
  a.download = '太空电梯-' + (down ? '返航-' : '上行-') + modes[mode].textContent + '.svg';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
window.addEventListener('resize', draw);
const range = new URLSearchParams(location.hash.slice(1)).get('range');
const tab = modes.findIndex((b) => !b.hidden && b.id && b.id === range);
switchMode(Math.max(0, tab));
