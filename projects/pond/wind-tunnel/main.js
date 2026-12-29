import * as T from './three.mjs';
import { exportCar } from './export.js';
import { icon, mountIcons } from './icons.js';
import { Tunnel } from './tunnel.js';
import { Wind, packModel } from './flow.js?v=20261229';
import { loadRaceCar, linkCar } from './fleet/load.js';
import { cars, setupGarage, openGarage, renderCar } from './fleet/garage.js';
import { fromFile, disposeModel, orient } from './import.js';
import { clamp, ease } from './geometry.js';

const $ = (id) => document.getElementById(id),
  all = (q) => Array.from(document.querySelectorAll(q));
const on = (id, fn) => $(id).addEventListener('click', fn);
const press = (el, active) => el.setAttribute('aria-pressed', String(active));
const toggleSet = (key, name) =>
  all('[data-' + key + ']').forEach((el) => press(el, el.dataset[key] === String(name)));
let toastTimer;
function say(message, ms = 2450) {
  $('toast').textContent = message;
  $('toast').hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($('toast').hidden = true), ms);
}
const popupLinks = { more: 'moreViews', wing: 'wings', rate: 'rates' };
function dismiss(except = '') {
  for (let [button, id] of Object.entries(popupLinks))
    if (button !== except) {
      $(button).setAttribute('aria-expanded', 'false');
      $(id).hidden = true;
    }
}
function controls() {
  for (let [button, id] of Object.entries(popupLinks))
    on(button, () => {
      dismiss(button);
      const open = $(id).hidden;
      $(id).hidden = !open;
      $(button).setAttribute('aria-expanded', String(open));
    });
  document.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('.popup,#wing,#more,#rate')) dismiss();
  });
  document.addEventListener('focusin', (e) => {
    if (!e.target.closest('.popup,#wing,#more,#rate')) dismiss();
  });
}
let reduced = matchMedia('(prefers-reduced-motion: reduce)');
const defaults = () => ({
  probe: null,
  real: new URL(location.href).searchParams.get('solver') === 'real',
  slice: false,
  speed: 220,
  yaw: 0,
  density: 0.32,
  height: 0.42,
  rate: 1,
  mode: 'lines',
  visible: true,
  straight: false,
  heat: false,
  playing: !reduced.matches,
});
const initial = new URL(location.href).searchParams;
let opts = defaults(),
  lab,
  racer,
  wind,
  custom = null,
  working = 'solving',
  simTime = 0,
  view = 'main',
  generation = 0,
  wingMotion = null;
let lastTime = 0,
  busyImport = false;
let pending = null;
opts.slice = opts.real && initial.get('slice') === '1';
function status() {
  let txt, state;
  if (pending) {
    txt = '正在载入 ' + pending.name;
    state = 'pending';
  } else if (busyImport) {
    txt = '读取模型';
    state = 'pending';
  } else if (working === 'error') {
    txt = '流场错误';
    state = 'error';
  } else if (!opts.visible) {
    txt = '模型预览';
    state = 'pause';
  } else if (wingMotion || working === 'solving' || working === 'tracing') {
    txt = '生成流场';
    state = 'pending';
  } else if (!opts.playing) {
    txt = '已暂停';
    state = 'pause';
  } else if (!opts.speed) {
    txt = '无风';
    state = 'pause';
  } else {
    txt = '运行中';
    state = 'run';
  }
  $('state').dataset.run = state;
  $('viewport').dataset.solver = opts.real ? 'real' : 'classic';
  $('gridInfo').textContent =
    working === 'error'
      ? '求解失败'
      : state === 'pending'
        ? '计算中…'
        : opts.real && wind.stats
          ? Math.round(wind.stats.h * 100) + ' cm 网格'
          : '';
  $('status').textContent = txt;
}
function range(id, value) {
  const input = $(id);
  input.value = value;
  const n = input.valueAsNumber,
    pct = ((n - Number(input.min)) * 100) / (Number(input.max) - Number(input.min));
  input.style.setProperty('--progress', pct + '%');
  if (id === 'yaw') {
    input.style.setProperty(
      '--fill',
      'linear-gradient(90deg,#304053 ' +
        Math.min(50, pct) +
        '%,#54d8cf ' +
        Math.min(50, pct) +
        '%,#54d8cf ' +
        Math.max(50, pct) +
        '%,#304053 ' +
        Math.max(50, pct) +
        '%)'
    );
  }
  $(id + 'Read').textContent = id === 'height' ? n.toFixed(2) : id === 'yaw' && n > 0 ? '+' + n : String(n);
}
function sync() {
  range('speed', opts.speed);
  range('yaw', opts.yaw);
  range('density', Math.round(opts.density * 100));
  range('height', opts.height);
  $('play').innerHTML = icon(opts.playing ? 'pause' : 'play');
  $('play').setAttribute('aria-label', opts.playing ? '暂停' : '播放');
  $('rateRead').textContent = opts.rate + '×';
  toggleSet('rate', opts.rate);
  $('wingLabel').textContent =
    racer.info.system === 'drs'
      ? opts.straight
        ? 'DRS 开启'
        : 'DRS 关闭'
      : opts.straight
        ? '直道翼位'
        : '弯道翼位';
  $('wing').querySelector('svg').outerHTML = icon(opts.straight ? 'flat' : 'wing');
  toggleSet('wing', opts.straight ? 'straight' : 'curve');
  toggleSet('mode', opts.visible ? opts.mode : 'car');
  for (const b of all('button[data-solver]')) press(b, (b.dataset.solver === 'real') === opts.real);
  $('fieldTools').hidden = !opts.real || !opts.visible;
  press($('slice'), opts.slice);
  $('heightLabel').textContent =
    opts.slice && opts.mode !== 'smoke' ? '切片高度' : opts.slice ? '烟流与切片高度' : '烟流高度';
  $('height').setAttribute('aria-label', $('heightLabel').textContent + '，米');
  $('height').disabled = !opts.visible;
  const smoke = opts.mode === 'smoke' && opts.visible;
  $('probe').hidden = !smoke;
  $('probeHint').hidden = !!opts.probe;
  $('clearProbe').hidden = !opts.probe;
  if (!smoke || !opts.probe?.target) $('spot').hidden = true;
  const showHeight = smoke || (opts.visible && opts.slice);
  $('smokeHeight').hidden = !showHeight;
  document.body.classList.toggle('smoking', showHeight);
  document.body.classList.toggle('sliceOnly', showHeight && !smoke);
  if (!opts.slice || !opts.visible || !opts.speed) $('sample').hidden = true;
  const legend = opts.real ? ['0.3×', '1×', '1.4×'] : ['慢', '来流', '快'];
  [...$('key').children].forEach((b, i) => {
    b.textContent = legend[i];
  });
  $('densityTitle').textContent = { smoke: '烟流密度', lines: '流线密度', points: '粒子密度' }[opts.mode];
  press($('heat'), opts.heat);
  $('heat').disabled = !opts.visible;
  $('key').hidden = !opts.visible || !(opts.heat || opts.slice) || !opts.speed;
  status();
  lab.dirty = true;
  wind.update(opts);
  if (opts.real && opts.probe?.target && wind.focus) range('height', +opts.height.toFixed(2));
  wind.u.fade.value = opts.speed ? 1 : 0;
}
function selectView(next, instant = false) {
  if (custom && ['wing', 'tail', 'cockpit'].includes(next)) next = 'main';
  view = next;
  toggleSet('view', next);
  $('more').dataset.selected = ['main', 'side', 'top', 'rear'].includes(next) ? 'no' : 'yes';
  lab.preset(next, instant || reduced.matches);
  dismiss();
}
function renderShape(root) {
  // Use the assembled world bounds, including the actual wing position.
  const box = new T.Box3().setFromObject(root, true);
  const span = box.getSize(new T.Vector3());
  return {
    rig: racer.info,
    height: span.y,
    length: span.x,
    width: span.z,
    maxX: box.max.x,
    straight: opts.straight,
  };
}
function runModel(orientation) {
  if (orientation) opts.probe = null;
  const root = custom ? custom.root : racer.car;
  const shape = custom ? orient(custom, orientation) : renderShape(root);
  const packed = packModel(root);
  lab.mount(root, shape, packed);
  wind.init(root, shape, opts, packed);
  renderCar(racer.info, custom);
  sync();
}
function browse() {
  dismiss();
  openGarage();
}
function stepCar(direction) {
  const i = cars.indexOf(pending || racer.info);
  selectCar(cars[(i + direction + cars.length) % cars.length]);
}
async function selectCar(info) {
  dismiss();
  const token = ++generation;
  busyImport = false;
  pending = null;
  if (info === racer.info) {
    if (custom) restore();
    status();
    return;
  }
  pending = info;
  status();
  let next;
  const previous = racer,
    previousCustom = custom;
  try {
    next = await loadRaceCar(info, () => token === generation);
    if (!next) return;
    if (token !== generation) {
      disposeModel(next.car);
      return;
    }
    wingMotion = null;
    opts.probe = null;
    if (info.system === 'fixed') opts.straight = false;
    for (const p of next.pivots) p.g.rotation.z = opts.straight ? p.deflection : 0;
    racer = next;
    custom = null;
    runModel();
    if (view !== 'free') selectView(view, true);
    linkCar(info);
    disposeModel(previous.car);
    if (previousCustom) disposeModel(previousCustom.root);
  } catch (error) {
    if (token !== generation) return;
    if (next && lab.root !== next.car) {
      racer = previous;
      custom = previousCustom;
      disposeModel(next.car);
    }
    console.error(error);
    say('车型载入失败，请检查网络后再试。', 3700);
  } finally {
    if (token === generation) {
      pending = null;
      status();
    }
  }
}
function changeWing(straight, instant = false) {
  dismiss();
  if (custom || !racer.pivots.length || opts.straight === straight) return;
  opts.straight = straight;
  wingMotion = {
    from: racer.pivots.map((p) => p.g.rotation.z),
    to: straight ? 1 : 0,
    start: performance.now(),
    duration: instant || reduced.matches ? 0 : 420,
  };
  sync();
}
function changeSolver(real) {
  dismiss();
  if (opts.real === real && working !== 'error') return;
  opts.real = real;
  opts.slice = false;
  const url = new URL(location.href);
  url.searchParams.delete('slice');
  if (real) url.searchParams.set('solver', 'real');
  else url.searchParams.delete('solver');
  history.replaceState(null, '', url);
  wind.init(lab.root, lab.shape, opts);
  sync();
  lab.offset();
}
function setMode(mode) {
  const old = opts.visible;
  if (mode !== 'car') opts.mode = mode;
  opts.visible = mode !== 'car';
  sync();
  lab.offset();
  if (!opts.visible && old) say('仅显示模型 · 按 V 恢复流场', 1350);
}
function play() {
  if (!opts.visible) {
    opts.visible = true;
    opts.playing = true;
    lab.offset();
  } else if (opts.speed === 0) {
    opts.speed = 220;
    opts.playing = true;
  } else opts.playing = !opts.playing;
  sync();
}
function reset() {
  dismiss();
  const change = opts.straight || wingMotion;
  opts = defaults();
  const url = new URL(location.href);
  url.searchParams.delete('slice');
  history.replaceState(null, '', url);
  simTime = 0;
  wingMotion = null;
  if (custom) runModel('reset');
  else if (change) {
    for (let p of racer.pivots) p.g.rotation.z = 0;
    runModel();
  }
  sync();
  lab.offset();
  selectView('main');
}
function setClean(active) {
  dismiss();
  lab.clean = active;
  document.body.classList.toggle('clean', active);
  $('show').hidden = !active;
  lab.offset();
}
async function uploadFile(file) {
  if (!file) return;
  const token = ++generation;
  dismiss();
  pending = null;
  busyImport = true;
  status();
  let incoming,
    old = custom;
  try {
    incoming = await fromFile(file);
    if (token !== generation) {
      disposeModel(incoming.root);
      return;
    }
    custom = incoming;
    opts.probe = null;
    wingMotion = null;
    for (let p of racer.pivots) p.g.rotation.z = 0;
    opts.straight = false;
    opts.visible = true;
    runModel();
    selectView('main');
    setClean(false);
    if (old) disposeModel(old.root);
    say('模型已居中 · 可用“转向”和“翻转”调整迎风面', 2700);
  } catch (e) {
    if (token !== generation) return;
    custom = old;
    if (incoming) disposeModel(incoming.root);
    const msg = String(e.message || '');
    say(/[\u4e00-\u9fa5]/.test(msg) ? msg : '读取失败，请检查文件格式和网格是否完整。', 4200);
  } finally {
    if (token === generation) {
      busyImport = false;
      status();
    }
  }
}
function restore() {
  ++generation;
  busyImport = false;
  let old = custom;
  custom = null;
  opts.probe = null;
  opts.straight = false;
  runModel();
  selectView('main');
  if (old) disposeModel(old.root);
}
function snapshot() {
  dismiss();
  const { r, w, h, dpr } = lab;
  try {
    const scale = Math.min(3, Math.max(dpr, 2600 / w), 4096 / Math.max(w, h), Math.sqrt(10000000 / (w * h)));
    r.setPixelRatio(scale);
    wind.draw(simTime, w, h, scale);
    lab.refresh = true;
    lab.render();
    const title =
      (custom ? 'Model' : racer.info.name) +
      '-' +
      (opts.real ? 'real-' : '') +
      (opts.slice ? 'slice-' : '') +
      (opts.visible ? opts.mode : 'studio') +
      '-' +
      opts.speed +
      'kmh-' +
      opts.yaw +
      'deg.png';
    r.domElement.toBlob((blob) => {
      if (!blob) {
        say('无法保存截图');
        return;
      }
      const url = URL.createObjectURL(blob),
        link = document.createElement('a');
      link.href = url;
      link.download = title;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 20000);
      say('已生成高清 PNG 截图');
    }, 'image/png');
  } catch (e) {
    say('无法保存截图，请检查浏览器的图形加速设置。');
  } finally {
    r.setPixelRatio(dpr);
    wind.draw(simTime, w, h, dpr);
    lab.refresh = true;
    lab.render();
  }
}
async function full() {
  try {
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      if (document.exitFullscreen) await document.exitFullscreen();
      else document.webkitExitFullscreen();
    } else if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
    else if (document.documentElement.webkitRequestFullscreen)
      document.documentElement.webkitRequestFullscreen();
    else setClean(!lab.clean);
  } catch {
    setClean(!lab.clean);
  }
}
function releaseProbe() {
  opts.probe = null;
  sync();
}
function nozzle() {
  let press = null,
    cancel = false;
  const world = $('world'),
    ray = new T.Raycaster(),
    marker = $('spot');
  world.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary) {
      cancel = true;
      return;
    }
    cancel = false;
    press = e.button === 0 && opts.mode === 'smoke' && opts.visible ? [e.clientX, e.clientY] : null;
  });
  world.addEventListener('pointermove', (e) => {
    if (press && Math.hypot(press[0] - e.clientX, press[1] - e.clientY) > 6) cancel = true;
  });
  world.addEventListener('pointercancel', () => {
    press = null;
  });
  world.addEventListener('pointerup', (e) => {
    if (!press || !e.isPrimary || cancel || !opts.visible || opts.mode !== 'smoke') return;
    press = null;
    const bounds = world.getBoundingClientRect();
    const x = e.clientX - bounds.left,
      y = e.clientY - bounds.top;
    ray.setFromCamera(new T.Vector2((2 * x) / bounds.width - 1, 1 - (2 * y) / bounds.height), lab.camera);
    const hit = ray
      .intersectObject(lab.root, true)
      .find((r) => r.object.visible && r.object.material?.name !== 'Livery | screen print');
    if (!hit) {
      releaseProbe();
      return;
    }
    opts.probe = { target: hit.point.toArray().map((x) => +x.toFixed(4)), lateral: hit.point.z };
    marker.style.left = x + 'px';
    marker.style.top = y + 'px';
    marker.hidden = false;
    marker.getAnimations().forEach((a) => a.cancel());
    marker.animate(
      [
        { opacity: 1, transform: 'translate(-50%,-50%) scale(1.8)' },
        { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: 0.22 },
        { opacity: 0, transform: 'translate(-50%,-50%) scale(.96)' },
      ],
      { duration: 1250, fill: 'forwards' }
    );
    sync();
  });
  on('clearProbe', releaseProbe);
}
// Intersect the pointer ray with the same horizontal plane used by the
// colour map. Read only air cells, with no raycast through millions of faces.
function sliceProbe() {
  const world = $('world'),
    label = $('sample');
  const ray = new T.Raycaster(),
    plane = new T.Plane(new T.Vector3(0, 1, 0), 0);
  const hit = new T.Vector3(),
    mouse = new T.Vector2();
  let cursor = null,
    last = 0;
  const hide = () => {
    cursor = null;
    label.hidden = true;
  };
  function sample() {
    const grid = wind.live?.grid;
    if (!grid || !opts.slice || !opts.visible || !opts.speed || lab.clean || !wind.ready || !cursor) {
      label.hidden = true;
      return;
    }
    const { width, height, left, top } = world.getBoundingClientRect();
    const x = cursor.x - left,
      y = cursor.y - top;
    mouse.set((2 * x) / width - 1, 1 - (2 * y) / height);
    ray.setFromCamera(mouse, lab.camera);
    plane.constant = -opts.height;
    const point = ray.ray.intersectPlane(plane, hit);
    if (
      !point ||
      hit.x < grid.origin + grid.h ||
      hit.x > grid.end ||
      Math.abs(hit.z) > (grid.nz / 2 - 1) * grid.h
    ) {
      label.hidden = true;
      return;
    }
    const [u, v, w, solid] = grid.sample(hit.x, hit.y, hit.z);
    if (solid) {
      label.hidden = true;
      return;
    }
    const rel = Math.hypot(u, v, w);
    label.textContent =
      Math.round(rel * opts.speed) + ' km/h  ·  ' + rel.toFixed(2) + '×' + (u < -0.02 ? '  回流' : '');
    const tools = $('fieldTools').getBoundingClientRect();
    const leftEdge = clamp(x + 14, 8, width - 169);
    const nearControls = leftEdge + 162 > tools.left - left && y - 42 < tools.bottom - top + 5;
    label.style.left = leftEdge + 'px';
    label.style.top =
      clamp(nearControls ? Math.max(y + 16, tools.bottom - top + 6) : y - 42, 4, height - 48) + 'px';
    label.hidden = false;
  }
  world.addEventListener('pointermove', (e) => {
    if (e.buttons || !opts.slice) {
      hide();
      return;
    }
    cursor = { x: e.clientX, y: e.clientY };
    sample();
  });
  world.addEventListener('pointerdown', hide);
  world.addEventListener('pointerleave', (e) => {
    if (e.pointerType !== 'touch') hide();
  });
  world.addEventListener('pointerup', (e) => {
    if (e.pointerType === 'touch' && opts.slice && opts.mode !== 'smoke') {
      cursor = { x: e.clientX, y: e.clientY };
      sample();
    }
  });
  addEventListener('resize', hide);
  return (time) => {
    if (cursor && time - last > 100) {
      last = time;
      sample();
    }
  };
}
let sampleSlice;
function wire() {
  controls();
  nozzle();
  sampleSlice = sliceProbe();
  setupGarage(selectCar, stepCar, browse);
  for (let id of ['speed', 'yaw', 'density', 'height']) {
    $(id).addEventListener('input', (e) => {
      const n = e.target.valueAsNumber;
      range(id, n);
      opts[id] = id === 'density' ? n / 100 : n;
      if (id === 'height' && opts.probe) opts.probe = { lateral: opts.probe.lateral };
      if (!opts.visible) opts.visible = true;
      sync();
    });
  }
  on('play', play);
  on('reset', reset);
  for (const b of all('button[data-solver]')) b.onclick = () => changeSolver(b.dataset.solver === 'real');
  on('slice', () => {
    opts.slice = !opts.slice;
    const url = new URL(location.href);
    if (opts.slice) url.searchParams.set('slice', '1');
    else url.searchParams.delete('slice');
    history.replaceState(null, '', url);
    sync();
    lab.offset();
  });
  on('heat', () => {
    opts.heat = !opts.heat;
    sync();
  });
  on('hide', () => setClean(true));
  on('show', () => setClean(false));
  on('exportModel', async () => {
    let button = $('exportModel'),
      label = button.querySelector('span');
    const exported = racer;
    button.disabled = true;
    label.textContent = '正在生成模型…';
    try {
      await exportCar(exported);
      label.textContent = '已生成 ' + exported.info.name + '.glb';
    } catch {
      label.textContent = '生成失败，点击重试';
    } finally {
      button.disabled = false;
      setTimeout(() => (label.textContent = '导出 ' + racer.info.name + ' 模型 · GLB'), 3200);
    }
  });
  on('snapshot', snapshot);
  on('full', full);
  on('help', () => {
    dismiss();
    $('manual').showModal();
  });
  on('close', () => $('manual').close());
  $('manual').addEventListener('click', (e) => {
    const b = $('manual').getBoundingClientRect();
    if (
      e.target === $('manual') &&
      (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
    )
      $('manual').close();
  });
  for (let b of all('[data-mode]')) b.onclick = () => setMode(b.dataset.mode);
  for (let b of all('[data-wing]')) b.onclick = () => changeWing(b.dataset.wing === 'straight');
  for (let b of all('[data-rate]'))
    b.onclick = () => {
      opts.rate = +b.dataset.rate;
      dismiss();
      sync();
    };
  for (let b of all('[data-view]')) b.onclick = () => selectView(b.dataset.view);
  on('upload', () => $('file').click());
  $('file').onchange = (e) => {
    uploadFile(e.target.files[0]);
    e.target.value = '';
  };
  on('turn', () => {
    runModel('y');
    selectView('main');
  });
  on('flip', () => {
    runModel('x');
    selectView('main');
  });
  on('return', restore);
  const hasFiles = (e) => e.dataTransfer && Array.from(e.dataTransfer.types).includes('Files');
  document.addEventListener('dragover', (e) => {
    e.preventDefault();
    if (!hasFiles(e)) return;
    e.dataTransfer.dropEffect = 'copy';
    $('drag').hidden = false;
  });
  document.addEventListener('dragleave', (e) => {
    if (!e.relatedTarget) $('drag').hidden = true;
  });
  document.addEventListener('drop', (e) => {
    e.preventDefault();
    $('drag').hidden = true;
    if (e.dataTransfer.files.length !== 1) {
      say('请一次放入一个模型。');
      return;
    }
    if ($('manual').open) $('manual').close();
    if ($('garage').open) $('garage').close();
    uploadFile(e.dataTransfer.files[0]);
  });
  const updateFullscreen = () => {
    const yes = document.fullscreenElement || document.webkitFullscreenElement;
    $('full').innerHTML = icon(yes ? 'shrink' : 'full');
    $('full').setAttribute('aria-label', yes ? '退出全屏' : '全屏');
  };
  document.addEventListener('fullscreenchange', updateFullscreen);
  document.addEventListener('webkitfullscreenchange', updateFullscreen);
  const fit = new ResizeObserver(() => lab.resize());
  fit.observe($('viewport'));
  let resizeWatcher = new ResizeObserver(() => lab.offset());
  resizeWatcher.observe($('deck'));
  resizeWatcher.observe(document.querySelector('.lab-header'));
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.altKey || e.ctrlKey || e.repeat || $('manual').open || $('garage').open) return;
    const key = e.key.toLowerCase();
    if (e.key === 'Escape') {
      dismiss();
      if (lab.clean) setClean(false);
      return;
    }
    if (e.key === ' ') {
      if (e.target.tagName === 'BUTTON' && e.target.matches(':focus-visible')) return;
      e.preventDefault();
      play();
      return;
    }
    if (key === 'g') {
      browse();
      return;
    }
    if (key === '[' || key === ']') {
      stepCar(key === ']' ? 1 : -1);
      return;
    }
    if (key === '?') $('manual').showModal();
    if (key === 't') changeSolver(!opts.real);
    if (key === 'v') setMode(opts.visible ? 'car' : opts.mode);
    if (key === 'f') full();
    if (key === 'p') snapshot();
    if (key === 'r') reset();
    if (key === 'h') setClean(!lab.clean);
    const v = ['', 'main', 'side', 'top', 'rear', 'front', 'wake', 'wing', 'cockpit', 'tail'][+key];
    if (v) selectView(v);
  });
  $('world').addEventListener('dblclick', () => selectView('main'));
  $('world').addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    $('fallback').hidden = false;
  });
  $('world').addEventListener('webglcontextrestored', () => {
    $('fallback').hidden = true;
    lab.relight();
  });
  let starting = null;
  lab.onUser = () => {
    starting = lab.camera.position.clone();
  };
  lab.control.addEventListener('change', () => {
    if (!starting || lab.transition) return;
    if (starting.distanceToSquared(lab.camera.position) > 1e-5) {
      starting = null;
      toggleSet('view', '');
      $('more').dataset.selected = 'no';
      view = 'free';
    }
  });
  lab.control.addEventListener('end', () => {
    starting = null;
  });
}
function loop(time) {
  requestAnimationFrame(loop);
  const dt = clamp((time - lastTime) * 0.001, 0, 0.1);
  lastTime = time;
  if (wingMotion) {
    const { start, duration, from, to } = wingMotion;
    let t = duration ? ease(0, 1, (time - start) / duration) : 1;
    racer.pivots.forEach(
      ({ g, deflection }, i) => (g.rotation.z = from[i] + t * (deflection * to - from[i]))
    );
    lab.relight();
    if (t >= 1) {
      wingMotion = null;
      runModel();
    }
  }
  if (opts.playing && opts.visible && opts.speed && !$('manual').open && !$('garage').open) {
    simTime += (((dt * opts.speed) / 3.6) * opts.rate) / 30;
    lab.dirty = true;
  }
  lab.animate(time);
  sampleSlice(time);
  if (lab.dirty || lab.refresh) {
    wind.draw(simTime, lab.w, lab.h, lab.dpr);
    lab.render();
  }
}
export function start(initialModel) {
  mountIcons();
  on('reload', () => location.reload());
  try {
    lab = new Tunnel($('world'));
    racer = initialModel;
    wind = new Wind(lab.scene, (s) => {
      if (s === 'frame') {
        lab.dirty = true;
        return;
      }
      working = s;
      status();
      lab.dirty = true;
      if (s === 'done' && opts.probe && wind.focus) range('height', +opts.height.toFixed(2));
      if (s === 'error') say('生成流场失败，可重新载入模型后再试。');
    });
    wire();
    runModel();
    selectView(opts.slice ? 'top' : 'main', true);
    lastTime = performance.now();
    requestAnimationFrame(loop);
  } catch (e) {
    console.error(e);
    $('fallback').hidden = false;
  }
}
