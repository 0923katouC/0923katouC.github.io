import { T, PI, D, S, v, xz, up, front, towers, launch, ropes, engine, geo } from './works.js';
import { OrbitControls } from '../../games/rooftop-reunion/vendor/OrbitControls.js';
const $ = (id) => document.getElementById(id),
  all = (q) => [...document.querySelectorAll(q)];
const presets = {
  station: ['海上始发站', 'GABON　 /　 01', 41, 14.2, 5950, [0, 895, 0], 36],
  deck: ['A 区发射甲板', 'LAUNCH　 /　 SEV 01–03', -61, 19, 677, xz(front, 488, 211), 35],
  berths: ['九舱待命', 'BERTHS　 /　 09', -61, 89.98, 2090, [0, 166, 0], 40],
  port: ['港区与接驳桥', 'HARBOUR　 /　 03', -40, 28, 8070, [0, 421, 0], 44],
  estuary: ['利伯维尔海岸', 'COAST　 /　 04', -11, 46, 32400, [0, 0, 0], 44],
  engine: ['沿岸试验机', 'BACKGROUND　 /　 05', -86, 2.5, 5716, [0, 1201, 0], 41],
  drive: ['始发站与行星发动机', 'SCALE   /   1 : 1', -1, 13.7, 40900, [12800, 3920, -5050], 38],
  aerial: ['加蓬河口', 'ESTUARY　 /　 06', 0, 82, 103000, [0, 0, 0], 45],
};
export function start(api) {
  const { renderer: r, camera: c, stage, draw, light, resize, manifest, scene } = api;
  const canvas = r.domElement,
    orb = new OrbitControls(c, canvas);
  orb.enableDamping = false;
  orb.minDistance = 3;
  orb.maxPolarAngle = PI * 0.998;
  orb.zoomToCursor = false;
  orb.screenSpacePanning = true;
  orb.rotateSpeed = 0.66;
  const keys = new Set(),
    pins = [],
    target = new T.Vector3();
  let mode = 'station',
    lastChoice = 'station',
    flying = false,
    grab = null,
    pitch = 0,
    yaw = 0,
    prev = 0,
    anim = 0,
    timeout = 0,
    drag = false,
    setting = false,
    selection = -1,
    notes = '',
    cut = false;
  const labels = (q) => q.toString().padStart(2, '0');
  function list(open) {
    $('fleet').hidden = !open;
    $('toggle').setAttribute('aria-expanded', String(open));
    $('toggle').querySelector('svg').style.transform = open ? 'rotate(180deg)' : '';
  }
  function build() {
    for (let j = 0; j < 9; j++) {
      if (j % 3 === 0)
        $('slots').insertAdjacentHTML(
          'beforeend',
          '<div class="label">' + ['A', 'B', 'C'][Math.floor(j / 3)] + '</div>'
        );
      const o = document.createElement('button'),
        id = labels(j + 1);
      o.dataset.ship = id;
      o.title = '定位 SEV-' + id;
      o.innerHTML = '<i class="signal"></i>' + id;
      o.onclick = () => go('car', j);
      $('slots').append(o);
      const b = document.createElement('button');
      b.innerHTML = '<span>SEV-</span>' + id + '<b></b>';
      b.onclick = o.onclick;
      $('tags').append(b);
      pins.push(b);
    }
    $('toggle').onclick = () => list($('fleet').hidden);
    $('fleetView').onclick = () => go('berths');
    $('guide').onclick = () => {
      $('about').showModal();
      release();
    };
    $('close').onclick = () => $('about').close();
    $('about').addEventListener('click', (e) => {
      let b = $('about').getBoundingClientRect();
      if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
        $('about').close();
    });
    if (!document.documentElement.requestFullscreen) $('full').hidden = true;
    $('full').onclick = () =>
      document.fullscreenElement
        ? document.exitFullscreen()
        : document.documentElement.requestFullscreen().catch(() => {});
    for (let el of all('nav [data-cam]'))
      el.onclick = () => {
        const next = el.dataset.cam;
        if (next === 'estuary' && !flying && ['estuary', 'engine', 'aerial', 'drive'].includes(mode))
          go(mode === 'estuary' ? 'aerial' : mode === 'aerial' ? 'engine' : 'estuary');
        else go(next);
      };
    for (const el of all('[data-zone]'))
      el.onclick = () => (el.dataset.zone === 'drive' ? matchView() : go(el.dataset.zone));
    $('reset').onclick = () => go('station');
    $('pilot').onclick = () => fly(!flying);
    $('minus').onclick = () => zoom(1.25);
    $('plus').onclick = () => zoom(0.8);
    for (let [code, label] of Object.entries({
      KeyQ: 'Q ↓',
      KeyW: 'W ↑',
      KeyE: 'E ↑',
      KeyA: 'A ←',
      KeyS: 'S ↓',
      KeyD: 'D →',
    })) {
      let b = document.createElement('button');
      b.innerText = label;
      b.dataset.key = code;
      b.onpointerdown = (e) => {
        b.setPointerCapture(e.pointerId);
        press(code, true);
      };
      b.onpointerup = b.onlostpointercapture = b.onpointercancel = () => press(code, false);
      $('flykeys').append(b);
    }
    list(innerWidth >= 1080 && innerHeight > 640);
  }
  let comparison = null,
    pending = null;
  async function matchView() {
    const button = document.querySelector('[data-zone="drive"]');
    if (comparison) {
      go('drive');
      return;
    }
    button.disabled = true;
    button.textContent = '载入中…';
    const next = {};
    pending = next;
    try {
      const module = await import('./propulsion.js?v=20261230pe1');
      if (pending !== next) return;
      comparison = module.install(scene);
      comparison.visible = false;
      go('drive');
    } catch (error) {
      console.error(error);
      if (pending === next) $('sceneTitle').textContent = '载入失败，请重试';
    } finally {
      button.disabled = false;
      button.textContent = '发动机同框';
    }
  }
  function publish() {
    for (let el of all('nav [data-cam]')) {
      const on =
        !flying &&
        (el.dataset.cam === mode ||
          (el.dataset.cam === 'estuary' && ['aerial', 'engine', 'drive'].includes(mode)));
      el.classList.toggle('on', on);
      el.setAttribute('aria-pressed', String(on));
    }
    for (let el of all('#slots button'))
      el.classList.toggle('active', Number(el.dataset.ship) - 1 === selection);
    $('pilot').classList.toggle('on', flying);
    $('pilot').setAttribute('aria-pressed', String(flying));
    $('flykeys').hidden = !flying;
    $('identifier').textContent = flying
      ? 'SURVEY　 /　 FREE'
      : selection >= 0
        ? '泊位 ' + ['A', 'B', 'C'][Math.floor(selection / 3)] + '　/　待命'
        : presets[mode][1];
    $('sceneTitle').textContent = flying
      ? '自由漫游'
      : selection >= 0
        ? 'SEV-' + manifest[selection].id
        : presets[mode][0];
    $('hint').textContent = flying
      ? '拖动转向　·　W A S D 移动　·　Q E 升降　·　Shift 加速　·　F 退出'
      : cut
        ? '点选编号进入泊位　·　主塔和缆索已临时隐藏'
        : ['estuary', 'engine', 'aerial', 'drive'].includes(mode)
          ? '拖动旋转　·　滚轮缩放　·　R 回到始发站'
          : '拖动旋转　·　滚轮缩放　·　右键平移　·　F 自由漫游';
    $('tags').hidden = !cut;
    $('zones').hidden = flying || !['aerial', 'estuary', 'engine', 'drive'].includes(mode);
    for (let el of all('[data-zone]')) el.classList.toggle('on', el.dataset.zone === mode);
    const coastButton = document.querySelector('[data-cam="estuary"]');
    coastButton.title = '查看海岸、河口、试验机和等比例行星发动机';
  }
  function expose(value) {
    cut = value;
    for (let g of [towers, launch, ropes]) g.visible = !cut;
    r.shadowMap.needsUpdate = true;
  }
  function go(k, index = -1, keepList = false) {
    release();
    flying = false;
    orb.enabled = true;
    drag = false;
    grab = null;
    pending = null;
    if (comparison) comparison.visible = k === 'drive';
    engine.visible = k !== 'drive';
    mode = lastChoice = k;
    selection = index;
    let region = k === 'estuary' || k === 'aerial' || k === 'drive';
    expose(k === 'berths');
    let b = index >= 0 ? manifest[index] : null;
    let params = index >= 0 ? ['', '', b.a / D + 19, 23.3, 112, b.g.position.toArray(), 36.5] : presets[k];
    const [, , az, alt, d, p, f] = params;
    let narrow = c.aspect < 1.15;
    let distance =
      d *
      Math.max(
        1,
        (k === 'drive' ? 1.4 : region ? 1.09 : k === 'port' ? 1.32 : cut ? 1.005 : b ? 1.13 : 1.24) / c.aspect
      );
    if (k === 'aerial' && narrow) distance = Math.min(distance, 161500);
    c.fov = f;
    c.near = Math.max(0.345, Math.min(38, d / 226));
    c.updateProjectionMatrix();
    orb.maxDistance = region
      ? Math.min(183000, 181000 / Math.max(c.aspect * 0.58, 1))
      : Math.max(9700, 1.13 * distance);
    orb.minDistance = region ? 6200 : cut ? 435 : 3;
    orb.minPolarAngle = 0.001;
    orb.maxPolarAngle = k === 'drive' ? 1.43 : region ? 1.158 : cut ? 0.46 : PI * 0.998;
    orb.target.set(...p);
    if (k === 'drive' && narrow) orb.target.x = 14500;
    c.position.setFromSphericalCoords(distance, (90 - alt) * D, az * D).add(orb.target);
    c.up.set(0, 1, 0);
    c.lookAt(orb.target);
    setting = true;
    orb.update();
    setting = false;
    c.updateMatrixWorld(true);
    if (k === 'drive') light(v(12700, 4200, -5700), 22100);
    else light(b ? b.g.position : null, b ? 174 : 2220);
    if (!keepList) {
      if (cut || region || k === 'engine' || innerWidth < 1080 || innerHeight < 623) list(false);
      else if (k === 'station' || index >= 0) list(true);
      else if (k === 'deck' || k === 'port') list(false);
    }
    publish();
    schedule();
  }
  function clamp(p, radius, lowest, highest) {
    const n = Math.hypot(p.x, p.z);
    if (n > radius) {
      p.x *= radius / n;
      p.z *= radius / n;
    }
    p.y = T.MathUtils.clamp(p.y, lowest, highest);
  }
  function hud() {
    c.updateMatrixWorld(true);
    const f = innerWidth < 700;
    const rh = Math.max(0, Math.round(c.position.y));
    $('height').textContent =
      (cut ? '检视模式　·　' : '') +
      '海拔 ' +
      (rh < 10000 ? rh.toLocaleString('en-US') + ' m' : (rh / 1000).toFixed(1) + ' km');
    let a = c.getWorldDirection(target);
    $('heading').firstElementChild.style.transform = 'rotate(' + Math.atan2(-a.x, -a.z) + 'rad)';
    if (cut)
      for (let j = 0; j < 9; j++) {
        const p = manifest[j].g.position.clone().project(c),
          b = pins[j],
          x = (1 + p.x) * 0.5 * stage.clientWidth,
          y = (1 - p.y) * 0.5 * stage.clientHeight - (f ? 26 : 39);
        b.style.left = x + 'px';
        b.style.top = y + 'px';
        b.hidden =
          x < 34 || x > innerWidth - 34 || y < 50 || y > stage.clientHeight - 49 || Math.abs(p.z) > 1;
      }
  }
  function zoom(v) {
    if (flying) {
      c.position.addScaledVector(
        c.getWorldDirection(target),
        -Math.sign(v - 1) * (c.position.y < 400 ? 13 : 58)
      );
      clamp(c.position, 7500, 3, 5560);
    } else {
      c.position.sub(orb.target).multiplyScalar(v).add(orb.target);
      orb.update();
    }
    schedule();
  }
  function release() {
    keys.clear();
    for (let b of all('#flykeys button')) b.classList.remove('held');
    prev = 0;
  }
  function press(code, on) {
    if (on) keys.add(code);
    else keys.delete(code);
    document.querySelector('[data-key="' + code + '"]')?.classList.toggle('held', on);
    schedule();
  }
  function aim() {
    c.rotation.set(pitch, yaw, 0, 'YXZ');
  }
  function fly(on) {
    if (on === flying) return;
    if (!on) {
      go(lastChoice, selection);
      return;
    }
    if (cut || mode === 'aerial' || mode === 'estuary' || mode === 'drive') go('station');
    flying = true;
    orb.enabled = false;
    drag = false;
    grab = null;
    expose(false);
    list(false);
    clamp(c.position, 7500, 3, 5560);
    const e = new T.Euler().setFromQuaternion(c.quaternion, 'YXZ');
    pitch = T.MathUtils.clamp(e.x, -1.56, 1.56);
    yaw = e.y;
    aim();
    c.fov = 51;
    c.near = 0.345;
    c.updateProjectionMatrix();
    light();
    publish();
    schedule();
  }
  function tick(now) {
    anim = 0;
    if (flying && keys.size) {
      const dt = prev ? Math.min(0.09, (now - prev) * 0.001) : 0.016;
      prev = now;
      const n = (a, b) => Number(keys.has(a)) - Number(keys.has(b));
      yaw += dt * 1.14 * n('ArrowLeft', 'ArrowRight');
      pitch = T.MathUtils.clamp(pitch + dt * 1.14 * n('ArrowUp', 'ArrowDown'), -1.553, 1.553);
      aim();
      let q = v(n('KeyD', 'KeyA'), 0, n('KeyS', 'KeyW')).applyQuaternion(c.quaternion);
      q.y += n('KeyE', 'KeyQ');
      const speed =
        (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 4.5 : 1) *
        T.MathUtils.clamp(c.position.y * 0.245, 13, 406);
      c.position.addScaledVector(q.clampLength(0, 1), dt * speed);
      clamp(c.position, 7500, 3, 5560);
    } else prev = 0;
    if (!flying) {
      let geo = mode === 'aerial' || mode === 'estuary' || mode === 'drive';
      if (!geo) {
        clamp(orb.target, 5900, -35, 3520);
        c.position.y = Math.max(3.5, c.position.y);
      } else clamp(orb.target, 19900, 0, 11000);
      c.near = Math.max(0.37, Math.min(38, orb.getDistance() / 246));
      c.updateProjectionMatrix();
    }
    hud();
    draw(false);
    clearTimeout(timeout);
    if (flying && keys.size) anim = requestAnimationFrame(tick);
    else
      timeout = setTimeout(() => {
        if (!anim && !drag) draw(true);
      }, 155);
  }
  function schedule() {
    if (!anim) anim = requestAnimationFrame(tick);
  }
  orb.addEventListener('start', () => (drag = true));
  orb.addEventListener('change', () => {
    if (!setting) schedule();
  });
  orb.addEventListener('end', () => {
    drag = false;
    schedule();
  });
  canvas.addEventListener('pointerdown', (e) => {
    if (flying) {
      e.preventDefault();
      canvas.setPointerCapture(e.pointerId);
      grab = { x: e.clientX, y: e.clientY };
      drag = true;
    }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!flying || !grab) return;
    yaw -= (e.clientX - grab.x) * 0.00335;
    pitch = T.MathUtils.clamp(pitch - (e.clientY - grab.y) * 0.00335, -1.553, 1.553);
    grab = { x: e.clientX, y: e.clientY };
    aim();
    schedule();
  });
  const up = () => {
    if (grab) {
      grab = null;
      drag = false;
      schedule();
    }
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (flying) {
        e.preventDefault();
        zoom(e.deltaY < 0 ? 0.8 : 1.2);
      }
    },
    { passive: false }
  );
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('keydown', (e) => {
    if (e.altKey || e.metaKey || e.ctrlKey || $('about').open) return;
    if (!e.repeat) {
      if (e.code === 'KeyF') {
        fly(!flying);
        return;
      }
      if (e.code === 'Escape') {
        if (flying) fly(false);
        else go('station');
        return;
      }
      if (e.code === 'KeyR' || e.code === 'Digit0') {
        go('station');
        return;
      }
      if (/^Digit[1-9]$/.test(e.code)) {
        go('car', Number(e.code.slice(-1)) - 1);
        return;
      }
    }
    if (/^(Key[WASDQE]|Arrow(Up|Down|Left|Right)|Shift(Left|Right))$/.test(e.code)) {
      if (!flying && !e.code.startsWith('Shift')) fly(true);
      if (flying) {
        e.preventDefault();
        press(e.code, true);
      }
    }
  });
  window.addEventListener('keyup', (e) => {
    if (keys.has(e.code)) press(e.code, false);
  });
  window.addEventListener('blur', release);
  document.addEventListener('visibilitychange', release);
  let oldSize = [stage.clientWidth, stage.clientHeight].join();
  new ResizeObserver(() => {
    let n = [stage.clientWidth, stage.clientHeight].join();
    if (n === oldSize) return;
    oldSize = n;
    resize();
    if (flying) schedule();
    else go(mode, selection);
  }).observe(stage);
  build();
  go('station');
  hud();
  draw(false);
  Object.assign(api, {
    go,
    fly,
    orb,
    state: () => ({ mode, selection, flying, cut, position: c.position.toArray() }),
    schedule,
  });
}
