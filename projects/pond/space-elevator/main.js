import { compact } from './resources.js?v=20261230pe1';
import * as THREE from './three.mjs';
import { assembly } from './stage.js?v=20261230pe1';
import {
  state,
  drives,
  clamp,
  phases,
  returnPhases,
  screen,
  display,
  clock,
  preciseClock,
  phaseDetail,
  grav,
  G,
  D,
  CW,
  MAX_THRUST,
  RETURN_FULL,
  BOOST_END,
  RETURN_CUTOFF,
  H0,
  T,
  SHOW,
} from './flight.mjs?v=20261229d';
import { initialOrbit, track, views } from './camera.js?v=20261230pe1';
import { power as planetPower } from './earth/origin.mjs?v=20261230pe1';
import { engineSound } from './audio.mjs?v=20261229d';
const $ = (s) => document.getElementById(s),
  all = (s) => Array.from(document.querySelectorAll(s));
const el = (id, str) => {
  const n = $(id);
  if (n.textContent !== str) n.textContent = str;
};
const icon = (id) => '<svg class="i"><use href="#i-' + id + '"/></svg>';
const use = (key, id) =>
  $(key)
    .querySelector('use')
    .setAttribute('href', '#i-' + id);

const fresh = () => new Promise((r) => requestAnimationFrame(r));
export async function boot(loading, onFailure) {
  await fresh();
  await fresh();
  const a = await assembly($('viewport'), loading);
  const host = $('viewport');
  a.renderer.domElement.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    toggle(false);
    onFailure('图形设备已暂停。重新加载场景，或先看一分钟速览。');
  });

  const canvas = a.renderer.domElement,
    sound = engineSound();
  const slider = $('progress'),
    markers = $('marks'),
    hud = $('interface'),
    help = $('help');
  const get = (k, alt = 0) => Number(new URLSearchParams(location.hash.slice(1)).get(k)) || alt;
  const startView = new URLSearchParams(location.hash.slice(1)).get('view');
  let returning = new URLSearchParams(location.hash.slice(1)).get('trip') === 'return';
  let film = true,
    s = clamp(get('s'), 0, SHOW),
    t = screen(s).t,
    rate = 1,
    view = views.some((v) => v[0] === startView) ? startView : 'film',
    user = initialOrbit();
  let play = false,
    last = 0,
    refresh = true,
    menu = '',
    duration = SHOW,
    raf = 0;
  let hidden = false,
    idleTimer = 0,
    noticeTimer = 0,
    uiTimer = 0,
    needsResume = false;
  let previousPhase = -1;

  let cuts, names;
  function route(down) {
    returning = down;
    const list = down ? returnPhases : phases;
    cuts = list.map((item) => item[0]);
    names = list.map((item) => item[1]);
    setToggle('outbound', !down);
    setToggle('inbound', down);
    el('from', down ? '方舟' : '加蓬');
    el('to', down ? '加蓬' : '方舟');
    $('restart').title = down ? '返回空间站 R' : '返回始发站 R';
    $('flightData').href = './curves/' + (down ? 'return' : 'flight') + '.csv?v=20261229d';
    const label = down ? '返航' : '上行';
    $('flightData').download = '太空电梯' + label + '记录.csv';
    el('flightData', '下载' + label + '记录');
    host.dataset.trip = down ? 'return' : 'up';
    previousPhase = -1;
  }
  function selectTrip(down) {
    if (returning === down) return;
    route(down);
    reset();
    bar();
    history.replaceState(null, '', down ? '#trip=return&s=0' : '#s=0');
  }
  const speeds = [0, 1, 2, 4, 8, 16, 32, 64];
  const marks = () => cuts.map((t) => (film ? display(t) : t));
  const getRate = () => (film ? screen(s).rate : rate);
  const position = () => (film ? s : t);
  const setToggle = (id, b) => {
    $(id).classList.toggle('on', b);
    $(id).setAttribute('aria-pressed', b ? 'true' : 'false');
  };
  const units = (id, value, unit) => {
    let n = $(id);
    if (n.dataset.last === value + '|' + unit) return;
    n.innerHTML = value + ' <em>' + unit + '</em>';
    n.dataset.last = value + '|' + unit;
  };
  function num(x, d = 1) {
    return x.toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d });
  }
  function rateText(v) {
    return (Math.round(v * 10) / 10).toFixed(v % 1 === 0 ? 0 : 1) + '×';
  }
  const notice = (text) => {
    el('notice', text);
    $('notice').hidden = false;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => ($('notice').hidden = true), 1700);
  };
  function activity() {
    clearTimeout(idleTimer);
    clearTimeout(uiTimer);
    document.body.classList.remove('idle', 'vanish');
    if (hidden) {
      $('show').style.opacity = '.75';
      uiTimer = setTimeout(() => {
        $('show').style.opacity = 0;
        document.body.classList.add('vanish');
      }, 1900);
    } else if (play && view !== 'line' && !menu) {
      idleTimer = setTimeout(() => {
        if (play && !menu && !hidden && !help.open) document.body.classList.add('idle');
      }, 4700);
    }
  }
  function closeMenu() {
    if (menu) {
      $(menu).hidden = true;
      document.querySelector('[data-menu="' + menu + '"]').setAttribute('aria-expanded', 'false');
    }
    menu = '';
    activity();
  }
  function toggleMenu(k) {
    if (menu === k) {
      closeMenu();
      return;
    }
    closeMenu();
    menu = k;
    $(k).hidden = false;
    document.querySelector('[data-menu="' + k + '"]').setAttribute('aria-expanded', 'true');
    activity();
    highlights();
    $(k).querySelector('.active')?.scrollIntoView({ block: 'nearest' });
  }
  function showHide(h = !hidden) {
    closeMenu();
    hidden = h;
    hud.hidden = h;
    $('show').hidden = !h;
    $('pins').hidden = h || view !== 'line';
    activity();
    document.body.classList.toggle('immersive', h);
    if (h) notice('按 H 或轻点画面恢复界面');
    else $('notice').hidden = true;
  }
  function highlights() {
    for (const n of all('#views button')) n.classList.toggle('active', n.dataset.id === view);
    for (let [i, n] of all('#rates button').entries())
      n.classList.toggle('active', film ? i === 0 : speeds[i] === rate);
    for (let [i, n] of all('#steps button').entries())
      n.classList.toggle('active', t >= cuts[i] && (i === cuts.length - 1 || t < cuts[i + 1]));
  }
  function initMenus() {
    $('views').innerHTML =
      '<div class="legend">观察机位</div>' +
      views
        .map(([id, name, desc, shortcut]) => {
          return (
            '<button data-id="' +
            id +
            '" class="' +
            (id === 'pad' ? 'split' : '') +
            '"><b>' +
            shortcut +
            '</b>' +
            name +
            '<small>' +
            desc +
            '</small></button>'
          );
        })
        .join('');
    $('rates').innerHTML =
      '<div class="legend">播放倍速</div>' +
      speeds
        .map(
          (k) =>
            '<button data-rate="' +
            k +
            '">' +
            (k ? k + '×' : '自动加速') +
            '<span>' +
            (k === 0 ? '10 分钟' : k === 1 ? '原速' : clock(T / k)) +
            '</span>' +
            icon('tick') +
            '</button>'
        )
        .join('');
    all('#views button').forEach((b) => (b.onclick = () => selectView(b.dataset.id)));
    all('#rates button').forEach((b) => (b.onclick = () => mode(+b.dataset.rate)));
    all('[data-menu]').forEach((b) => (b.onclick = () => toggleMenu(b.dataset.menu)));
  }
  function bar() {
    duration = film ? SHOW : T;
    slider.max = duration;
    el('limit', clock(duration));
    setToggle('cine', film);
    setToggle('real', !film);
    const m = marks();
    markers.replaceChildren(
      ...m
        .filter((q) => q > 6 && duration - q > 10)
        .map((q) => {
          const mark = document.createElement('i');
          mark.style.left = (q / duration) * 100 + '%';
          return mark;
        })
    );
    $('steps').innerHTML =
      '<div class="legend">按' +
      (film ? '放映时间' : '飞行时间') +
      '跳转</div>' +
      cuts
        .map(
          (q, i) =>
            '<button data-seek="' +
            q +
            '"><b>' +
            String(i + 1).padStart(2, '0') +
            '</b>' +
            names[i] +
            '<small>' +
            (Number.isInteger(m[i]) ? clock(m[i]) : preciseClock(m[i])) +
            '</small></button>'
        )
        .join('');
    all('#steps button').forEach(
      (b) =>
        (b.onclick = () => {
          seekTo(+b.dataset.seek);
          history.replaceState(
            null,
            '',
            '#s=' +
              Math.ceil(s * 1e7) / 1e7 +
              (returning ? '&trip=return' : '') +
              (view === 'film' ? '' : '&view=' + view)
          );
          closeMenu();
        })
    );
    highlights();
  }
  function playButton() {
    use('play', play ? 'pause' : t >= T ? 'restart' : 'play');
    $('play').querySelector('span').textContent = play
      ? '暂停'
      : t >= T
        ? '重播'
        : t <= 0
          ? returning
            ? '离站'
            : '发射'
          : '继续';
    $('play').setAttribute('aria-label', $('play').textContent);
    $('play').title = $('play').textContent + '  空格';
  }
  function selectView(k, freeze = false) {
    if (!views.some((x) => x[0] === k)) return;
    $('notice').hidden = true;
    view = k;
    document.body.classList.toggle('diagram', k === 'line');
    user = initialOrbit();
    if (freeze) {
      user.freeze = track(s, returning);
      user.freezeTime = s;
    }
    const q = views.find((x) => x[0] === view);
    el('viewName', q[1]);
    $('follow').hidden = k === 'film';
    $('pins').hidden = hidden || k !== 'line';
    closeMenu();
    dirty();
    activity();
    highlights();
  }
  function mode(k) {
    film = k === 0;
    rate = k || 1;
    s = display(t);
    last = performance.now();
    bar();
    closeMenu();
    dirty();
  }
  function seekTo(time) {
    t = clamp(time, 0, T);
    s = display(t);
    if (t >= T) play = false;
    last = performance.now();
    playButton();
    dirty();
    activity();
    highlights();
  }
  function seek(q) {
    q = clamp(q, 0, duration);
    seekTo(film ? screen(q).t : q);
  }
  function toggle(on = !play) {
    if (on && t >= T) {
      t = 0;
      s = 0;
    }
    if (menu) closeMenu();
    play = on;
    last = performance.now();
    dirty();
    playButton();
    sound.update(t, play, returning);
    activity();
  }
  function reset() {
    play = false;
    seekTo(0);
    selectView('film');
    sound.update(0, false, returning);
  }
  function toggleSound() {
    try {
      sound.enable(!sound.active);
      sound.update(t, play, returning);
      const on = sound.active;
      use('sound', on ? 'sound' : 'mute');
      setToggle('sound', on);
      $('sound').title = (on ? '关闭' : '开启') + '环境声 M';
      $('sound').setAttribute('aria-label', $('sound').title);
      notice(on ? '舱内环境声已开启' : '已静音');
    } catch (e) {
      notice('当前浏览器无法启动声音');
    }
  }
  function pressureText(q) {
    if (q < 1) return '动压 <1 Pa';
    return '动压 ' + (q < 1000 ? Math.round(q) + ' Pa' : (q / 1000).toFixed(1) + ' kPa');
  }
  function readouts(f, z) {
    const standby = f.t <= 0 && !play,
      n = f.phase;
    el('phaseNo', String(f.k + 1).padStart(2, '0'));
    el('phase', standby ? (returning ? '准备返航' : '准备发射') : n[1]);
    el('phaseEN', standby ? 'STANDBY' : n[3]);
    el('detail', standby ? (returning ? '方舟 · 02 号泊位' : '加蓬 · 02 号发射位') : phaseDetail(f));
    let cue = '';
    if (!standby && f.mach !== null && f.mach > 0.2) cue = 'M ' + f.mach.toFixed(2);
    if (!standby && f.power > 0.0001) {
      const percent = Math.round(100 * f.power);
      cue += (cue ? ' · ' : '') + '喷流 ' + (percent === 0 ? '<1' : percent) + '%';
    }
    if (
      !standby &&
      f.t >= (returning ? RETURN_FULL : MAX_THRUST) &&
      f.t < (returning ? RETURN_CUTOFF : BOOST_END)
    ) {
      cue += (cue ? ' · ' : '') + '10 g';
    } else if (f.down && z.spray > 0.001) {
      cue += (cue ? ' · ' : '') + pressureText(z.pressure);
    }
    if (view === 'planet' || view === 'nozzle') cue = 'PE–01 · 功率 ' + Math.round(100 * planetPower) + '%';
    el('liveCue', cue);
    const speed = rateText(getRate());
    el('rateLabel', (film ? '自动 ' : '') + speed);
    el('compactRate', speed);
    const end = f.left <= (returning ? D / 2 : 10000),
      dist = end ? f.left : f.distance;
    el('met1', end ? (returning ? '距地面站' : '距泊位') : returning ? '距方舟' : '距起点');
    if (dist < 1 && end) units('position', num(dist * 100, 1), 'cm');
    else if (dist < 1000 || (end && dist < 10000)) units('position', num(dist, dist < 10 ? 2 : 1), 'm');
    else units('position', num(dist * 0.001, dist < 100000 ? 2 : 1), 'km');
    if (Math.abs(f.v) >= 1000) units('speed', num(f.v / 1000, 3), 'km/s');
    else units('speed', num(f.v, Math.abs(f.v) < 10 ? 2 : 1), 'm/s');
    const load = standby ? Math.abs(grav(f.h)) / G : f.n;
    units('accel', num(standby ? 0 : f.a / G, 2), 'g');
    units('force', num(load, load < 0.1 ? 3 : 2), 'g');
    $('force').parentElement.classList.toggle('alert', load > 4);
    el('physical', clock(f.t, true));
    el('elapsed', clock(position()));
    slider.value = position();
    $('scrub').style.setProperty('--percent', (100 * position()) / duration + '%');
    slider.setAttribute('aria-valuetext', clock(position()) + '，' + n[1]);
    if (f.k !== previousPhase || menu === 'steps') {
      highlights();
      previousPhase = f.k;
    }
  }
  function setupPins() {
    const pins = [
      ['pad', '始发站', '加蓬'],
      ['ark', '方舟', '35,786 km'],
      ['cw', '配重站', '90,000 km'],
      ['film', 'SEV-02', ''],
    ];
    $('pins').innerHTML = pins
      .map(
        ([id, name, km], i) =>
          '<button data-view="' +
          id +
          '" class="' +
          (i === 3 ? 'hot' : '') +
          '">' +
          name +
          '<strong>' +
          km +
          '</strong></button>'
      )
      .join('');
    all('#pins button').forEach((b) => (b.onclick = () => selectView(b.dataset.view)));
  }
  const pinPoint = new THREE.Vector3();
  function updatePins(f, q) {
    const heights = [H0, D + H0, CW, f.alt];
    const { clientWidth: innerWidth, clientHeight: innerHeight } = host;
    all('#pins button').forEach((b, i) => {
      const pt = pinPoint.set(0, heights[i] - q.anchor, 0).project(a.camera);
      const x = innerWidth * (0.5 + pt.x * 0.5),
        y = innerHeight * (0.5 - pt.y * 0.5);
      b.style.top = y + 'px';
      b.style.left = x + (i === 3 ? -42 : 42) + 'px';
      if (i === 3) b.querySelector('strong').textContent = num(f.h / 1000, 0) + ' km';
      b.hidden = pt.z < -1 || pt.z > 1 || x < 0 || x > innerWidth || y < 0 || y > innerHeight;
    });
  }
  function draw(frameSeconds) {
    const r = a.frame(t, view, user, null, returning, frameSeconds);
    const range = returning && t <= 10 ? 'depart' : t <= 120 ? 'detail' : t >= 4080 ? 'arrive' : '';
    const curveLink =
      './curves/#s=' +
      Math.ceil(s * 1e7) / 1e7 +
      (returning ? '&trip=return' : '') +
      (range ? '&range=' + range : '');
    $('openCurves').href = curveLink;
    $('openCurvesHelp').href = curveLink;
    if (view === 'line') updatePins(r.f, r.q);
    readouts(r.f, r.z);
    sound.update(t, play, returning);
  }
  function tick() {
    raf = 0;
    if (document.hidden) return;
    const now = performance.now();
    const dt = play ? Math.max(0, (now - last) / 1000) : 0;
    if (play) {
      if (film) {
        s = clamp(s + dt, 0, SHOW);
        t = screen(s).t;
      } else {
        t = clamp(t + rate * dt, 0, T);
        s = display(t);
      }
      if (t >= T) {
        play = false;
        playButton();
        activity();
      }
    }
    last = now;
    if (refresh || play || t >= T) {
      draw(dt);
      refresh = false;
    }
    if (play) raf = requestAnimationFrame(tick);
  }
  function dirty() {
    refresh = true;
    if (!raf) raf = requestAnimationFrame(tick);
  }
  function resize() {
    const w = host.clientWidth,
      h = host.clientHeight;
    if (!w || !h) return;
    const ratio = Math.min(
      devicePixelRatio,
      compact ? 1.45 : 1.7,
      Math.sqrt((compact ? 1140000 : 2950000) / (w * h))
    );
    a.size(w * ratio, h * ratio, compact ? 0.82 : 1);
    dirty();
  }
  const down = new Map();
  let moved = false,
    dist0 = 0,
    scale0 = 1;
  function unhook() {
    if (view === 'film') selectView('orbit', true);
  }
  function scale(f) {
    unhook();
    let mn = 0.18,
      mx = 13;
    if (view === 'line') {
      mn = 0.978;
      mx = 1.27;
    }
    if (view === 'crew' || view === 'window') {
      mn = 0.49;
      mx = 1.39;
    }
    if (view === 'orbit') mn = 28 / (user.freeze?.[2] || 88);
    if (view === 'roof') mn = 0.33;
    if (view === 'pad') mx = 5.7;
    if (view === 'planet' || view === 'nozzle') {
      mn = view === 'planet' ? 0.3 : 0.38;
      mx = view === 'planet' ? 2 : 3;
    }
    user.scale = clamp(f, mn, mx);
    dirty();
  }
  function gap() {
    let [a, b] = [...down.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (menu) {
      closeMenu();
      return;
    }
    canvas.setPointerCapture(e.pointerId);
    down.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (down.size === 1) moved = false;
    if (down.size === 2) {
      dist0 = gap();
      scale0 = user.scale;
      moved = true;
    }
  });
  canvas.addEventListener('pointermove', (e) => {
    const q = down.get(e.pointerId);
    if (!q) return;
    const dx = e.clientX - q.x,
      dy = e.clientY - q.y;
    if (!moved && Math.hypot(dx, dy) < 3) return;
    moved = true;
    q.x = e.clientX;
    q.y = e.clientY;
    if (down.size === 2) {
      scale((scale0 * dist0) / Math.max(1, gap()));
      return;
    }
    unhook();
    const h = Math.max(240, host.clientHeight);
    if (e.buttons & 2 || e.shiftKey) {
      if (view !== 'window' && view !== 'crew') {
        user.panX -= (dx * 0.8) / h;
        user.panY += (dy * 0.8) / h;
      }
    } else {
      user.theta -= (dx * 146) / h;
      user.phi = clamp(user.phi + (dy * 118) / h, -167, 167);
      if (view === 'line') user.phi = clamp(user.phi, -43, 41);
    }
    dirty();
  });
  function up(e) {
    if (down.has(e.pointerId) && !moved && hidden) showHide(false);
    down.delete(e.pointerId);
  }
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.oncontextmenu = (e) => e.preventDefault();
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      activity();
      scale(user.scale * Math.exp(clamp(e.deltaY, -230, 230) * 0.00177));
    },
    { passive: false }
  );
  canvas.ondblclick = () => selectView(view === 'orbit' ? 'film' : view);
  window.addEventListener('pointermove', activity, { passive: true });
  window.addEventListener(
    'pointerdown',
    (e) => {
      activity();
      if (menu && !e.target.closest('.panel,[data-menu]')) closeMenu();
    },
    { passive: true }
  );
  window.addEventListener('resize', resize);
  if (window.ResizeObserver) new ResizeObserver(resize).observe(host);
  document.addEventListener('visibilitychange', () => {
    last = performance.now();
    sound.update(t, play && !document.hidden, returning);
    if (!document.hidden) dirty();
  });
  document.addEventListener('fullscreenchange', () => {
    use('full', document.fullscreenElement ? 'small' : 'full');
    resize();
  });
  const full = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      notice('浏览器未开放全屏，可按 H 隐藏界面');
    }
  };
  function helpOpen() {
    closeMenu();
    needsResume = play;
    toggle(false);
    help.showModal();
    const f = state(t, returning);
    const z = drives(t, returning, f);
    const thermal =
      z.spray > 0.001 ? '　' + pressureText(z.pressure) + '　供水 ' + Math.round(z.spray * 100) + '%' : '';
    el(
      'extra',
      '当前沿缆加速度 ' +
        (f.a > 0 ? '+' : '') +
        f.a.toFixed(3) +
        ' m/s²　横向加速度 ' +
        f.east.toFixed(3) +
        ' m/s²　相对喷流功率 ' +
        (100 * f.power).toFixed(1) +
        '%　标称焰长 ' +
        f.jetLength.toFixed(1) +
        ' m' +
        thermal
    );
  }
  help.addEventListener('close', () => {
    if (needsResume) toggle(true);
  });
  $('close').onclick = () => help.close();
  $('info').onclick = helpOpen;
  $('play').onclick = () => toggle();
  $('sound').onclick = toggleSound;
  $('hide').onclick = () => showHide(true);
  $('show').onclick = () => showHide(false);
  $('follow').onclick = () => selectView('film');
  $('full').onclick = full;
  $('restart').onclick = reset;
  $('outbound').onclick = () => selectTrip(false);
  $('inbound').onclick = () => selectTrip(true);
  $('cine').onclick = () => mode(0);
  $('real').onclick = () => mode(1);
  slider.oninput = () => seek(+slider.value);
  slider.onpointermove = (e) => {
    let box = slider.getBoundingClientRect();
    const x = clamp((e.clientX - box.left - 6) / (box.width - 12)),
      tt = x * duration,
      ff = state(film ? screen(tt).t : tt, returning);
    $('hint').hidden = false;
    el(
      'hint',
      clock(tt) +
        '  ·  ' +
        ff.phase[1] +
        '  ·  ' +
        num(ff.distance / 1000, ff.distance < 10000 ? 1 : 0) +
        ' km'
    );
    $('hint').style.left = clamp(x * (box.width - 12), 99, box.width - 108) + 'px';
  };
  slider.onpointerleave = () => {
    $('hint').hidden = true;
  };
  slider.onpointerup = () => {
    $('hint').hidden = true;
  };
  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || help.open || e.target.closest?.('.site-header')) return;
    activity();
    if (e.repeat && e.code !== 'ArrowLeft' && e.code !== 'ArrowRight') return;
    let key = e.key.toLowerCase();
    const hotkey = views.find((v) => v[3].toLowerCase() === key);
    if (key === ' ') {
      toggle();
    } else if (key === 'arrowleft' || key === 'arrowright')
      seek(position() + (key === 'arrowleft' ? -1 : 1) * (e.shiftKey ? 30 : 5));
    else if (key === 'r') reset();
    else if (key === 'h') showHide();
    else if (key === 'm') toggleSound();
    else if (hotkey) selectView(hotkey[0]);
    else if (key === 'f') full();
    else if (key === '?') helpOpen();
    else if (key === 'escape') {
      if (menu) closeMenu();
      else if (hidden) showHide(false);
      else selectView('film');
    } else return;
    e.preventDefault();
  });
  route(returning);
  initMenus();
  setupPins();
  bar();
  selectView(view);
  playButton();
  resize();
  $('openCurves').addEventListener('click', () => {
    toggle(false);
  });
  $('openCurvesHelp').addEventListener('click', () => {
    needsResume = false;
  });
  $('quickWatch').addEventListener('click', () => {
    toggle(false);
  });
  window.addEventListener('hashchange', () => {
    const params = new URLSearchParams(location.hash.slice(1));
    toggle(false);
    route(params.get('trip') === 'return');
    mode(0);
    seek(clamp(get('s'), 0, SHOW));
    selectView(params.get('view') || 'film');
  });

  await fresh();
  loading('正在校准导缆和机位', 0.95);
  draw();
  await fresh();
  loading('02 号轿厢就绪', 1);
  $('loading').style.opacity = 0;
  $('loading').style.pointerEvents = 'none';
  setTimeout(() => ($('loading').hidden = true), 550);
  host.dataset.ready = 'true';
}
