const economy = document.getElementById('viewerRoot')?.dataset.render === 'compact';
import { init, defaults, presets } from './scene.js?v=20261230pe1';
import {
  dimensions,
  sectionNames,
  SUMMIT,
  ENGINE_X as E,
  PEAK_X as P,
  clamp,
  runProgram,
  blend,
} from './scale.mjs?v=20261230pe1';
import { getData } from './data.js';
const $ = (s) => document.getElementById(s),
  all = (s) => Array.from(document.querySelectorAll(s));
const sprite = (s) => '<svg class="glyph" aria-hidden="true"><use href="#ico-' + s + '"/></svg>';
const num = (n, p = 0) => n.toLocaleString('en-US', { maximumFractionDigits: p, minimumFractionDigits: p });
const frame = () => new Promise((res) => requestAnimationFrame(res));
function active(element, x) {
  element.setAttribute('aria-pressed', String(x));
}
function display(v) {
  return num(v) + ' <i>m</i>';
}
function guides(lab, host) {
  const q = lab.model,
    d = dimensions(q.type),
    svg = $('guides'),
    w = host.clientWidth,
    h = host.clientHeight;
  if (
    !q.scale ||
    q.split > 0.001 ||
    q.solo >= 0 ||
    !q.peak ||
    !q.engine ||
    q.hidden.length ||
    !['both', 'ruler'].includes(q.view)
  ) {
    svg.replaceChildren();
    return;
  }
  const small = w < 600 || h < 340,
    front = q.view === 'ruler';
  const pos = lab.project(E, d.height),
    top = lab.project(P, SUMMIT),
    foot = lab.project(0, 0);
  const orange = '#ffc176',
    blue = '#cff0ff';
  const scaleW = Math.abs(top.x - pos.x);
  const gap = Math.max(13, Math.min(40, scaleW * 0.076));
  const stacked = w / h < 0.91 && !front;
  const left = pos.x - (front ? 0 : Math.min(54, w * 0.045)),
    right = top.x;
  function line(x, y, x2, y2, c, a = 1, dash = '') {
    return (
      '<path d="M' +
      x +
      ' ' +
      y +
      ' L' +
      x2 +
      ' ' +
      y2 +
      '" fill="none" stroke="' +
      c +
      '" stroke-width="1" opacity="' +
      a +
      '" stroke-dasharray="' +
      dash +
      '"/>'
    );
  }
  function dot(x, y, c) {
    return (
      '<circle r="4.6" fill="#122432" stroke="' +
      c +
      '" cx="' +
      x +
      '" cy="' +
      y +
      '"/><circle r="2" fill="' +
      c +
      '" cx="' +
      x +
      '" cy="' +
      y +
      '"/>'
    );
  }
  function text(x, y, c, cls, s, anchor = 'middle') {
    return (
      '<text x="' +
      x +
      '" y="' +
      y +
      '" text-anchor="' +
      anchor +
      '" class="' +
      cls +
      '" fill="' +
      c +
      '">' +
      s +
      '</text>'
    );
  }
  function flag(x, y, c, side, title, val) {
    const rise = small ? 15 : 27,
      dx = small ? 8 : 18;
    let leaderY = y - rise,
      tx = x + side * dx,
      anchor = 'middle';
    if (!small) {
      tx = x + side * (dx + 7);
      anchor = side < 0 ? 'end' : 'start';
    }
    const close = leaderY < 87;
    if (close && h < 335) {
      leaderY = y - 12;
      tx = x + side * 21;
    }
    let r = line(x, y, x, leaderY, c, 0.95) + line(x, leaderY, x + side * dx, leaderY, c);
    if (stacked && side < 0) {
      const tx = Math.min(w - 59, x + w * 0.405);
      r =
        line(x, y, tx - 47, y, c) +
        text(tx, y + 4, c, 'dim', val + ' m') +
        text(tx, y - 16, '#e6f2fc', 'label', title);
    } else if (stacked && side > 0) {
      const tx = Math.min(x - 85, w * 0.216);
      r =
        line(x, y, x - 28, y - 37, c) +
        line(x - 28, y - 37, tx + 43, y - 37, c) +
        text(tx, y - 32, c, 'dim', val + ' m') +
        text(tx, y - 54, '#e6f2fc', 'label', title);
    } else if (small) {
      r = line(x, y, x, leaderY, c, 0.95) + text(x, leaderY - 6, c, 'dim', val + ' m');
      if (!close) r += text(x, leaderY - 27, '#e6f2fc', 'label', title);
    } else {
      r += text(tx, leaderY + 4, c, 'dim', val + ' m', anchor);
      if (leaderY > 96) r += text(tx, leaderY - 20, '#ecf5ff', 'label', title, anchor);
    }
    return r + dot(x, y, c);
  }
  let html = '';
  const mid = (left + right) / 2;
  if (front) {
    const mx = lab.project(0, 0).x + scaleW * 0.035;
    html += line(w * 0.038, foot.y, w * 0.962, foot.y, '#d8eaf6', 0.72, '6 4');
    if (h > 310) html += text(mx, foot.y + 22, '#dcebf3', 'label', '0 m · 海平面');
    html +=
      line(left, pos.y, mx, pos.y, orange, 0.82, '5 4') + line(mx, top.y, right, top.y, blue, 0.82, '5 4');
    html +=
      line(mx, pos.y, mx, top.y, '#e6f7ff', 0.9) +
      line(mx - 5, pos.y, mx + 5, pos.y, orange) +
      line(mx - 5, top.y, mx + 5, top.y, blue);
    if (w > 670 && h > 345)
      html += text(
        mx,
        Math.min(pos.y, top.y) - 14,
        orange,
        'label',
        '高差  ' + num(Math.abs(d.gap), 2) + ' m'
      );
  }
  html += flag(left, pos.y, orange, -1, d.name + ' · 机体', num(d.height));
  html += flag(right, top.y, blue, 1, '珠穆朗玛峰', num(SUMMIT, 2));
  svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
  svg.innerHTML = html;
}
async function start() {
  const host = $('stage'),
    notice = $('note'),
    small =
      economy || matchMedia('(pointer:coarse),(max-width:820px)').matches || navigator.deviceMemory <= 4;
  for (const b of all('[data-i]')) b.insertAdjacentHTML('afterbegin', sprite(b.dataset.i));
  const bytes = await getData();
  await frame();
  const lab = init(host, bytes, { lite: small }),
    q = lab.model;
  const canvas = lab.renderer.domElement;
  let dirty = true,
    raf = 0,
    manual = false,
    last = 0,
    automatic = false,
    program = 0,
    moment = -1,
    toastID = 0,
    activePress = null;
  let marksKey = '',
    resume = false,
    saved;
  const lowMotion = economy || matchMedia('(prefers-reduced-motion:reduce)').matches;
  const unitNames = sectionNames.map((x) => x[1]).concat('珠穆朗玛峰');
  function note(t) {
    clearTimeout(toastID);
    notice.textContent = t;
    notice.hidden = false;
    toastID = setTimeout(() => (notice.hidden = true), 2200);
  }
  function panel(on) {
    $('drawer').hidden = !on;
    $('openLayers').setAttribute('aria-expanded', String(on));
  }
  function setFaders() {
    for (let k of ['power', 'flaps', 'split']) {
      let pct = Math.round(q[k] * 100);
      $(k).value = pct;
      $(k).style.setProperty('--part', pct + '%');
      $(k + 'Out').textContent = pct + '%';
    }
  }
  function ui() {
    const d = dimensions(q.type);
    $('engineH').innerHTML = display(d.height);
    $('engineW').innerHTML = display(d.diameter);
    $('delta').innerHTML = num(Math.abs(d.gap), 2) + ' <i>m</i>';
    $('highlow').textContent = d.gap > 0 ? '比珠峰高' : '比珠峰低';
    $('deltaField').hidden = !q.peak;
    $('scaleRead').hidden = q.solo >= 0 || q.split > 0.001 || q.hidden.length > 0 || !q.engine;
    $('peak').disabled = q.solo >= 0;
    active($('peak'), q.peak);
    active($('scale'), q.scale);
    active($('sun'), q.day);
    active($('truck'), q.vehicles);
    $('truck').setAttribute('aria-label', q.vehicles ? '暂停进料车' : '运行进料车');
    $('truck').title = $('truck').getAttribute('aria-label');
    $('play').innerHTML =
      sprite(automatic ? 'stop' : 'play') + '<span>' + (automatic ? '暂停演示' : '联动演示') + '</span>';
    active($('play'), automatic);
    for (const e of all('[data-type]')) active(e, e.dataset.type === q.type);
    for (const e of all('[data-view]')) {
      const on = e.dataset.view === q.view;
      e.classList.toggle('active', on);
      active(e, on);
    }
    for (let [i, e] of all('.unit').entries()) {
      e.classList.toggle('on', i === q.picked);
      const b = e.querySelector('.eye'),
        visible = q.solo >= 0 ? q.solo === i : !q.hidden.includes(i);
      b.classList.toggle('dimmed', !visible);
      active(b, visible);
      e.querySelector('.only').textContent = q.solo === i ? '还原' : '单独';
    }
    $('focusBar').hidden = q.picked < 0 || !$('drawer').hidden;
    if (q.picked >= 0) {
      $('selected').textContent = unitNames[q.picked];
      $('isolate').textContent = q.solo >= 0 ? '还原总装' : '单独查看';
    }
    setFaders();
    marksKey = '';
    invalidate();
  }
  function stop() {
    const was = automatic;
    automatic = false;
    program = 0;
    moment = -1;
    if (was) ui();
  }
  function restore() {
    if (q.solo >= 0 && saved) {
      q.peak = saved.peak;
      q.engine = true;
      q.hidden = saved.hidden;
    }
    q.solo = q.picked = -1;
    saved = null;
  }
  function preset(id, fluid = true) {
    restore();
    panel(false);
    q.picked = -1;
    q.hidden = [];
    if (['both', 'ruler'].includes(id)) {
      q.peak = true;
      q.engine = true;
      q.split = 0;
    } else if (id === 'summit') {
      q.peak = true;
      q.split = 0;
    } else {
      q.peak = false;
      q.engine = true;
    }
    if (id === 'ruler') q.scale = true;
    const dur = fluid && !lowMotion ? 527 : 0;
    lab.sync();
    lab.focus(id, dur);
    ui();
  }
  function reset() {
    stop();
    saved = null;
    Object.assign(q, defaults());
    if (lowMotion) q.vehicles = false;
    preset('both', false);
  }
  function isolate(i) {
    stop();
    if (q.solo === i || i < 0) {
      preset('both', false);
      return;
    }
    restore();
    saved = { peak: q.peak, hidden: [...q.hidden] };
    q.engine = i !== 9;
    q.peak = i === 9;
    q.solo = i;
    q.picked = i;
    q.split = 0;
    q.hidden = [];
    panel(false);
    lab.sync();
    if (i === 9) lab.focus('summit', 0);
    else lab.focus('detail', 0, lab.inspect(i));
    ui();
  }
  function select(i) {
    stop();
    if (q.solo >= 0) return;
    q.picked = i;
    panel(false);
    ui();
  }
  function unit(i) {
    stop();
    restore();
    q.peak = false;
    q.engine = true;
    q.split = 0;
    q.hidden = q.hidden.filter((k) => k !== i);
    q.picked = i;
    panel(false);
    lab.sync();
    const dest = ['wall', 'plan', 'road', 'span', 'road', 'machine', 'cone', 'vent', 'vent'][i];
    lab.focus(dest, 0);
    ui();
    note(sectionNames[i][2]);
  }
  function install() {
    $('views').innerHTML = presets
      .map(
        ([id, title], i) =>
          '<button data-view="' + id + '" title="机位 ' + (i + 1) + '">' + title + '</button>'
      )
      .join('');
    $('units').innerHTML = sectionNames
      .map(
        ([no, n]) =>
          '<div class="unit"><button class="unitName"><small>' +
          no +
          '</small>' +
          n +
          '</button><button class="only" aria-label="单独查看' +
          n +
          '">单独</button><button class="eye" aria-label="切换' +
          n +
          '显隐">' +
          sprite('eye') +
          '</button></div>'
      )
      .join('');
    all('.unit').forEach((row, i) => {
      row.querySelector('.unitName').onclick = () => unit(i);
      row.querySelector('.only').onclick = () => isolate(i);
      row.querySelector('.eye').onclick = () => {
        stop();
        restore();
        if (q.hidden.includes(i)) q.hidden = q.hidden.filter((k) => k !== i);
        else if (q.hidden.length < 8) q.hidden.push(i);
        else note('至少保留一个机体模块');
        q.picked = -1;
        ui();
      };
    });
    all('[data-view]').forEach(
      (e) =>
        (e.onclick = () => {
          stop();
          preset(e.dataset.view);
        })
    );
    all('[data-type]').forEach(
      (e) =>
        (e.onclick = () => {
          stop();
          const compare = q.view === 'ruler';
          q.type = e.dataset.type;
          preset(compare ? 'ruler' : 'both', false);
        })
    );
    for (const k of ['power', 'flaps', 'split']) {
      $(k).oninput = (e) => {
        stop();
        if (q.solo >= 0 && (k === 'split' || q.solo === 9)) restore();
        const n = Number(e.target.value) / 100;
        if (k === 'split') {
          q.picked = -1;
          q.hidden = [];
          if (n > 0 && q.split === 0) {
            q.peak = false;
            q.split = n;
            lab.focus('machine');
          }
          q.split = n;
          if (q.view === 'machine') lab.focus('machine');
        } else {
          if (k === 'power' && q.view === 'ruler') preset('both', false);
          if (k === 'power' && q.split > 0) {
            q.split = 0;
            lab.focus('machine');
          }
          q[k] = n;
        }
        ui();
      };
    }
    $('reset').onclick = reset;
    $('peak').onclick = () => {
      stop();
      if (q.peak) preset('machine');
      else preset('both');
    };
    $('scale').onclick = () => {
      stop();
      if (!['ruler', 'both'].includes(q.view)) {
        preset('ruler', false);
        return;
      }
      q.scale = !q.scale;
      ui();
    };
    $('sun').onclick = () => {
      q.day = !q.day;
      ui();
    };
    $('truck').onclick = () => {
      stop();
      q.vehicles = !q.vehicles;
      ui();
    };
    $('openLayers').onclick = () => {
      panel($('drawer').hidden);
      ui();
    };
    $('closeLayers').onclick = () => {
      panel(false);
      ui();
    };
    $('restore').onclick = () => {
      stop();
      preset('both', false);
    };
    $('isolate').onclick = () => isolate(q.picked);
    $('unselect').onclick = () => {
      if (q.solo >= 0) preset('both');
      else select(-1);
    };
    $('plus').onclick = () => {
      stop();
      lab.nudge(0.739);
      ui();
    };
    $('minus').onclick = () => {
      stop();
      lab.nudge(1.35);
      ui();
    };
    $('play').onclick = () => {
      if (automatic) {
        automatic = false;
        ui();
        return;
      }
      if (program === 0 || program >= 36) {
        program = 0;
        moment = -1;
        preset('machine', false);
        q.power = q.flaps = 0;
      }
      q.vehicles = true;
      automatic = true;
      last = performance.now();
      ui();
    };
    $('about').onclick = () => {
      resume = automatic;
      manual = true;
      $('manual').showModal();
    };
    $('closeManual').onclick = () => $('manual').close();
    $('manual').onclose = () => {
      manual = false;
      last = performance.now();
      invalidate();
    };
    $('full').onclick = async () => {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
      } catch {
        note('浏览器未开放全屏，按 H 隐藏操作区');
      }
    };
    canvas.addEventListener('pointerdown', (e) => {
      if (!$('drawer').hidden) {
        panel(false);
        ui();
      }
      activePress = [e.clientX, e.clientY];
    });
    canvas.addEventListener('pointerup', (e) => {
      if (
        !activePress ||
        e.button !== 0 ||
        Math.hypot(e.clientX - activePress[0], e.clientY - activePress[1]) > 4
      )
        return;
      if (document.body.classList.contains('clean')) {
        document.body.classList.remove('clean');
        return;
      }
      const b = canvas.getBoundingClientRect();
      select(lab.hit(e.clientX - b.left, e.clientY - b.top));
      activePress = null;
    });
    canvas.ondblclick = (e) => {
      const b = canvas.getBoundingClientRect();
      isolate(lab.hit(e.clientX - b.left, e.clientY - b.top));
    };
    lab.control.addEventListener('start', () => {
      stop();
      if (program) program = 0;
    });
    lab.control.addEventListener('end', ui);
    document.addEventListener('visibilitychange', () => {
      last = performance.now();
      if (!document.hidden) invalidate();
    });
    document.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || manual || e.repeat || e.target.closest?.('.shelf')) return;
      const k = e.key.toLowerCase();
      if (k === 'escape') {
        stop();
        if (q.solo >= 0) preset('both');
        else {
          panel(false);
          q.picked = -1;
          document.body.classList.remove('clean');
          ui();
        }
      } else if (k === 'r') reset();
      else if (k === 'h') {
        document.body.classList.toggle('clean');
        resize();
      } else if (k === 'g') $('scale').click();
      else if (k === 'f') $('full').click();
      else if (k === ' ') $('play').click();
      else if (+k > 0 && +k <= presets.length) {
        stop();
        preset(presets[+k - 1][0]);
      } else return;
      e.preventDefault();
    });
  }
  function resize() {
    let w = host.clientWidth,
      h = host.clientHeight;
    if (!w || !h) return;
    const px = Math.min(
      small && !economy ? Math.max(1.5, devicePixelRatio) : devicePixelRatio,
      small ? 1.6 : 2,
      Math.sqrt((economy ? 350000 : small ? 1270000 : 3250000) / (w * h))
    );
    lab.resize(w, h, px);
    marksKey = '';
    invalidate();
  }
  function invalidate() {
    dirty = true;
    if (!raf) raf = requestAnimationFrame(draw);
  }
  function draw(now) {
    raf = 0;
    if (document.hidden || manual) return;
    const dt = last ? clamp((now - last) / 1000, 0, economy ? 2 : 0.13) : 0;
    last = now;
    if (automatic) {
      program = Math.min(36, program + dt);
      const s = runProgram(program);
      q.power = s.power;
      q.flaps = s.flaps;
      const next = program < 5 ? 0 : program < 11 ? 1 : program < 21 ? 2 : program < 28 ? 3 : 4;
      if (next !== moment) {
        moment = next;
        const key = ['road', 'vent', 'machine', 'both', 'ruler'][next];
        preset(key, true);
      }
      setFaders();
      if (program >= 36) {
        automatic = false;
        program = 0;
        moment = -1;
        if (lowMotion) q.vehicles = false;
        ui();
      }
    }
    let active =
      q.engine &&
      ((!lowMotion && q.power > 0.002 && (q.solo < 0 || q.solo === 7)) ||
        (q.vehicles && (q.solo < 0 || q.solo === 4)));
    if (active || dirty || lab.moving || automatic) {
      q.time += dt;
      q.spin += dt * (q.power * 0.32);
      if (q.vehicles) q.motion += dt;
      lab.tick(now);
      dirty = false;
      const key = [
        q.view,
        q.scale,
        q.type,
        q.split,
        q.peak,
        q.solo,
        host.clientWidth,
        host.clientHeight,
      ].join('.');
      if (marksKey !== key || lab.moving) {
        guides(lab, host);
        marksKey = lab.moving ? '' : key;
      }
    }
    if (!raf && (lab.moving || active || automatic)) raf = requestAnimationFrame(draw);
  }
  install();
  lab.watch(invalidate);
  resize();
  reset();
  function restoreView() {
    const view = new URLSearchParams(location.hash.slice(1)).get('view');
    if (presets.some(([id]) => id === view)) preset(view, false);
  }
  restoreView();
  window.addEventListener('hashchange', restoreView);
  lab.tick();
  dirty = false;
  guides(lab, host);
  const info = lab.describe();
  $('stats').textContent =
    info.parts.toLocaleString('en-US') +
    ' 个几何构件 · ' +
    info.tris.toLocaleString('en-US') +
    ' 个三角面 · 64 辆进料车';
  new ResizeObserver(resize).observe(host);
  $('boot').hidden = true;
  document.body.classList.add('ready');
  window.lab = lab;
  window.ready = true;
}
start().catch((e) => {
  console.error(e);
  $('status').textContent = '场景未能启动。请用支持 WebGL 2 的浏览器打开，或查看模型预览。';
  document.body.classList.add('failed');
});
