import { T, pi, rad, root, mats, move, moves, set, explode, parts, V, tween, mix } from './kit.js';
import { leads } from './pods.js';
const $ = (id) => document.getElementById(id);
const paths = {
  reset: 'M3 4v6h6 M4 9a9 9 0 1 1 1 8',
  info: 'M12 21a9 9 0 1 1 0-18a9 9 0 1 1 0 18 M12 11v5 M12 7.5v.6',
  full: 'M3 9V3h6 M15 3h6v6 M3 15v6h6 M21 15v6h-6',
  cube: 'M3 7 12 2 21 7v10l-9 5-9-5Z M3 7l9 5 9-5 M12 12v10',
  layers: 'M2 7 12 2 22 7 12 12Z M2 12l10 5 10-5 M2 17l10 5 10-5',
  cut: 'M3 6l9 5 9-5v10l-9 6-9-6Z M12 11v11 M3 6l9-4 9 4 M7 12l5 3 5-3',
  lead: 'M8 2v20 M16 2v20 M5 7h14v4H5Z M5 14h14v3H5Z',
  plus: 'M5 12h14 M12 5v14',
  minus: 'M5 12h14',
  x: 'M6 6l12 12 M6 18 18 6',
  down: 'M5 9l7 7 7-7',
  up: 'M5 15l7-7 7 7',
  play: 'M6 4v16l13-8Z',
  pause: 'M7 5v14 M17 5v14',
  back: 'M18 4v16L5 12Z',
  locate: 'M8 4H4v4 M16 4h4v4 M8 20H4v-4 M20 16v4h-4 M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
};
const svg = (k) =>
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path ' +
  (['play', 'back'].includes(k) ? 'fill="currentColor" ' : '') +
  'd="' +
  paths[k] +
  '"/></svg>';
const mechanisms = [
  [
    'ice',
    '冰盾展开',
    'bottom',
    '动态演示',
    '主框下移，四组冷却翼外展。翼端和中央框的六片网格减速板随后翻出。',
    3,
  ],
  [
    'brake',
    '降落扰流板',
    'pod',
    '设计两态',
    '每组推进器外端的两片短板向外翻起，推杆跟着铰点伸出。下方金色大板保持竖直。',
    1.65,
  ],
  ['dock', '对接盖板', 'top', '设计两态', '两侧盖板立起，露出八个吸盘连接点。折叠方式按开合两态推定。', 1.85],
  [
    'burn',
    '推进器点火',
    'engines',
    '影片动作',
    '四角喷口点火，尾焰仅作示意。联动演示中先熄火，再打开顶部盖板，等待站端吸盘接驳。',
    1.16,
  ],
  [
    'cargo',
    '货舱跳板',
    'bay',
    '结构推定',
    '两端舱板以下缘为轴向外翻下，两侧伸缩杆随动。同步开启便于查看贯通的装卸通道。',
    2.38,
  ],
  ['bridge', '吊车走行', 'hold', '结构推定', '吊车沿货舱两侧的纵轨移动，桥架、吊索和吊具一起走行。', 3.15],
  ['lift', '吊具下放', 'hold', '结构推定', '四条吊索随吊具下放而变长，吊具保持水平。', 2.23],
  [
    'door',
    '客舱隔离门',
    'passage',
    '结构推定',
    '客舱两端的隔离门先退出门框，再沿隔舱壁横移。圆窗和门锁参考实景照片。',
    1.78,
  ],
  [
    'lock',
    '座椅约束架',
    'cabin',
    '结构推定',
    '约束架绕靠背上端转动。十排四加一座椅参考客舱草图及置景，数量与转角为估计。',
    1.55,
  ],
];
const configs = Object.fromEntries(mechanisms.map((a) => [a[0], a]));
const views = {
  all: ['总览', -36, 22, 109, 180, [0, -2.78, 0]],
  split: ['分解', -33, 20, 167, 248, [0, -1.5, 0]],
  cut: ['舱内', -23, 64, 115, 144, [0, 0.5, 0]],
  front: ['正视', 0, 0, 104, 152, [0, -1.79, 0]],
  top: ['顶部', -14, 60, 75, 102, [0, 4.71, 0]],
  bottom: ['腹部', -31, -24, 118, 181, [0, -3.18, 0]],
  pod: ['推进器', -19, 16, 43, 59, [-20.71, 0.548, 14.42]],
  engines: ['喷口', -32, -19, 82, 101, [-19.988, -6.396, 13.913]],
  bay: ['跳板', -18, 9, 59, 86, [0, -0.97, 15.69]],
  hold: ['货舱', -16, 46, 78, 94, [0, 0.79, -3.135]],
  cabin: ['客舱', -57, 34, 19, 24, [-0.981, 2.116, 11.48]],
  passage: ['隔离门', -90, 6, 9.72, 11.88, [6.54, 2.304, 13.363]],
};
const labels = {
  body: '主舱体',
  roof: '顶盖',
  dock: '对接槽',
  pod: '推进器角架',
  brake: '扰流板',
  thrust: '推进器',
  guide: '导缆装置',
  cabin: '客舱',
  door: '隔离门',
  seat: '抗荷座椅',
  hold: '货舱',
  crane: '吊机',
  ice: '冰盾',
  cargo: '货舱跳板',
};
const names = ['all', 'front', 'top', 'bottom', 'pod', 'cabin', 'hold'];
const isInside = (k) => ['cut', 'cabin', 'hold', 'passage'].includes(k);
const Q = (s) => Array.from(document.querySelectorAll(s));
export function controlsUI(api) {
  const { renderer, camera, controls: orb, stats, resize, render, snap } = api,
    cn = renderer.domElement,
    stage = $('stage');
  const state = {},
    items = {},
    playing = {},
    bundles = [];
  const inspection = new T.PointLight(0xfff6e4, 38, 14, 1.63);
  inspection.position.set(-1, 5.7, 12);
  inspection.visible = false;
  api.scene.add(inspection);
  let mode = 'all',
    view = 'all',
    frame = 0,
    hqTimer = 0,
    busy = false,
    selected = null,
    solo = false,
    wire = false,
    demo = null,
    desired = null,
    baseline = 0;
  const prefersReduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function build() {
    for (const el of Q('[data-svg]')) el.insertAdjacentHTML('afterbegin', svg(el.dataset.svg));
    $('metrics').textContent =
      stats.triangles.toLocaleString('en-US') +
      ' TRI   /   ' +
      stats.materials +
      ' MAT   /   ' +
      stats.animations.length +
      ' CLIPS';
    $('viewnav').innerHTML = names
      .map((k) => '<button data-view="' + k + '">' + views[k][0] + '</button>')
      .join('');
    for (let [k, name, v, grade] of mechanisms) {
      if (k === 'ice' || k === 'cargo')
        $('controls').insertAdjacentHTML(
          'beforeend',
          '<div class="subhead">' + (k === 'ice' ? '外部机构' : '舱门与内装') + '</div>'
        );
      let row = document.createElement('section');
      row.id = 'row-' + k;
      row.innerHTML =
        '<button type="button" class="name" title="定位 · ' +
        name +
        '">' +
        svg('locate') +
        name +
        (k === 'ice' ? '<span class="grade ok">动态演示</span>' : '') +
        '</button>' +
        '<output>0%</output><input type="range" min="0" max="100" value="0" id="' +
        k +
        '" aria-label="' +
        name +
        '"><button class="toggle" title="操作' +
        name +
        '" aria-label="操作' +
        name +
        '">' +
        svg('play') +
        '</button>';
      $('controls').append(row);
      state[k] = 0;
      items[k] = { row, input: $(k), out: row.querySelector('output'), button: row.querySelector('.toggle') };
      row.querySelector('.name').onclick = () => {
        endDemo();
        selectView(v);
        note(k);
      };
      items[k].button.onclick = () => trigger(k);
      items[k].input.oninput = (e) => {
        endDemo();
        delete playing[k];
        if (!solo && mode !== 'split' && view !== v) selectView(v, true);
        note(k);
        value(k, +e.target.value * 0.01);
        draw();
      };
    }
    for (let b of Q('[data-view]'))
      b.onclick = () => {
        endDemo();
        selectView(b.dataset.view);
      };
    for (let b of Q('[data-mode]'))
      b.onclick = () => {
        endDemo();
        selectView(b.dataset.mode);
      };
    $('refs').onclick = () => $('sources').showModal();
    $('close').onclick = () => $('sources').close();
    $('sources').addEventListener('click', (e) => {
      if (e.target === $('sources')) {
        const r = e.target.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
          e.target.close();
      }
    });
    $('reset').onclick = reset;
    $('demo').onclick = toggleDemo;
    $('full').onclick = () => {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (document.documentElement.requestFullscreen)
        document.documentElement.requestFullscreen().catch(() => {});
      else $('app').classList.toggle('wide');
    };
    if (!document.documentElement.requestFullscreen) $('full').hidden = true;
    $('mini').onclick = () => {
      $('mini').innerHTML = svg($('app').classList.toggle('wide') ? 'up' : 'down');
    };
    for (let id of ['out', 'in'])
      $(id).onclick = () => {
        desired = null;
        let d = camera.position.clone().sub(orb.target);
        camera.position.copy(orb.target).addScaledVector(d, id === 'out' ? 1.2 : 0.83);
        orb.update();
        draw();
      };
    $('separate').oninput = (e) => {
      separation(+e.target.value * 0.01);
      draw();
    };
    $('chip').onclick = () => {
      wire = !wire;
      showWires();
      if (view === 'all') selectView('all');
      draw();
    };
    $('clear').onclick = clearSelection;
    $('focus').onclick = () => (solo ? clearSelection() : isolate());
    document.addEventListener('keydown', (e) => {
      if ($('sources').open || e.ctrlKey || e.altKey || e.metaKey) return;
      if (e.key === 'Escape') {
        clearSelection();
        endDemo();
      }
      if (e.key.toLowerCase() === 'r') reset();
      if (e.code === 'Space' && !['BUTTON', 'INPUT'].includes(e.target.tagName)) {
        e.preventDefault();
        toggleDemo();
      }
    });
    for (let i = 0; i < 3; i++)
      $('axis').insertAdjacentHTML(
        'beforeend',
        '<g><line x1="38" y1="38" stroke="' +
          ['#aa5744', '#387c70', '#345c87'][i] +
          '"/><text>' +
          ['X', 'Y', 'Z'][i] +
          '</text></g>'
      );
    // Optional local gauge lengths. These short references are separate from the exported vehicle.
    for (let g of leads) {
      let bundle = new T.Group();
      sceneAdd(bundle);
      bundles.push([g, bundle]);
      for (let j = 0; j < 6; j++) {
        let r = j % 3 === 0 ? 0.063 : 0.132,
          x = Math.cos((j * pi) / 3) * 0.342,
          z = Math.sin((j * pi) / 3) * 0.342;
        let obj = new T.Mesh(new T.CylinderGeometry(r, r, 29, 14), j % 3 === 0 ? mats.red : mats.coal);
        obj.position.set(x, 1, z);
        bundle.add(obj);
      }
    }
    showWires();
  }
  function sceneAdd(o) {
    api.scene.add(o);
  }
  function showWires() {
    root.updateMatrixWorld(true);
    for (let [g, b] of bundles) {
      b.visible = wire && !solo;
      b.position.setFromMatrixPosition(g.matrixWorld);
      b.quaternion.setFromRotationMatrix(g.matrixWorld);
    }
    $('chip').classList.toggle('on', wire);
    $('chip').setAttribute('aria-pressed', String(wire));
  }
  function separation(t) {
    explode(t);
    showWires();
    $('separate').value = Math.round(t * 100);
    $('ratio').textContent = $('separate').value + '%';
    $('separate').style.setProperty('--fill', $('ratio').textContent);
  }
  function note(k) {
    let [_, title, v, grade, desc] = configs[k];
    $('note').innerHTML =
      '<div class="row"><b>' +
      title +
      '</b><span class="grade ' +
      (grade === '结构推定' ? '' : 'ok') +
      '">' +
      grade +
      '</span></div><p>' +
      desc +
      '</p>';
  }
  function value(k, t) {
    state[k] = t;
    set(k, t);
    const r = items[k],
      pct = Math.round(100 * t);
    r.out.textContent = pct + '%';
    r.row.classList.toggle('active', t > 0.0001);
    r.input.value = pct;
    r.input.style.setProperty('--fill', pct + '%');
    let icon = playing[k] ? 'pause' : t >= 0.999 ? 'back' : 'play';
    if (r.button.dataset.icon !== icon) {
      r.button.innerHTML = svg(icon);
      r.button.dataset.icon = icon;
      r.button.title = (playing[k] ? '暂停' : t >= 0.999 ? '收回' : '运行') + ' · ' + configs[k][1];
    }
  }
  function syncView() {
    inspection.visible = isInside(view);
    inspection.position.set(view === 'passage' ? 4 : -1, 5.7, 12);
    for (let b of Q('[data-mode]')) {
      let a = b.dataset.mode === mode;
      b.classList.toggle('on', a);
      b.setAttribute('aria-pressed', String(a));
    }
    for (let b of Q('[data-view]')) b.classList.toggle('on', b.dataset.view === view);
    $('hint').hidden = !['all', 'front'].includes(view) || wire;
    $('explode').hidden = mode !== 'split';
    stage.style.setProperty('--ghost', mode === 'all' && view === 'all' ? '1' : '0');
  }
  function mask() {
    for (let p of parts) p.visible = mode !== 'cut' || p.userData.module !== 'roof';
    root.traverse((o) => {
      if (o.isMesh) o.visible = true;
    });
  }
  function lens(d, point, instant = false) {
    if (instant || prefersReduced) {
      desired = null;
      orb.target.copy(point);
      camera.position.copy(point).add(d);
      orb.update();
      draw();
      return;
    }
    let v = camera.position.clone().sub(orb.target);
    desired = {
      a: orb.target.clone(),
      b: point,
      u: new T.Spherical().setFromVector3(v),
      v: new T.Spherical().setFromVector3(d),
      t: performance.now(),
    };
    let diff = desired.v.theta - desired.u.theta;
    if (Math.abs(diff) > pi) desired.v.theta -= Math.sign(diff) * 2 * pi;
    draw();
  }
  function selectView(k, fast = false) {
    if (selected) clearSelection(false);
    view = k;
    mode = isInside(k) ? 'cut' : k === 'split' ? 'split' : 'all';
    mask();
    separation(mode === 'split' ? 1 : 0);
    syncView();
    let [_, az, el, h, w, t] = views[k];
    baseline = Math.max(h * (1 + Math.min(0.36, 86 / stage.clientHeight)), (w / camera.aspect) * 1.062);
    if (k === 'all') baseline = Math.max(101, (w * 1.03) / camera.aspect, 108 + 8000 / stage.clientHeight);
    if (wire && k === 'all') baseline = Math.max(baseline, 139);
    const v = new T.Vector3().setFromSphericalCoords(baseline, (90 - el) * rad, az * rad);
    lens(v, V(t), fast);
  }
  function trigger(k) {
    endDemo();
    note(k);
    if (playing[k]) {
      delete playing[k];
      value(k, state[k]);
      draw();
      return;
    }
    const view2 = configs[k][2];
    if (!solo && mode !== 'split' && view !== view2) selectView(view2);
    let from = state[k],
      to = from >= 0.999 ? 0 : 1;
    playing[k] = {
      time: performance.now(),
      from,
      to,
      len: Math.max(110, configs[k][5] * 1000 * Math.abs(to - from)),
    };
    value(k, from);
    draw();
  }
  function endDemo() {
    if (!demo) return;
    demo = null;
    $('demo').innerHTML = svg('play') + '<span>联动演示</span>';
  }
  function zero() {
    endDemo();
    for (let k of Object.keys(playing)) delete playing[k];
    for (let k in state) value(k, 0);
  }
  function reset() {
    zero();
    wire = false;
    selectView('all', true);
    note('ice');
    $('controls').scrollTop = 0;
  }
  // Deliberately isolated mechanical demonstrations, with no tower, station, or flight shot.
  const chapters = [
    [0, 'bay', 'cargo', 1.15, 0],
    [1.9, 'hold', 'bridge', 1.55, 0],
    [3.65, 'hold', 'lift', 1.24, 0],
    [5.19, 'hold', 'lift', 1.07, 1],
    [6.66, 'cabin', 'door', 1.04, 0],
    [7.83, 'cabin', 'lock', 1.08, 0],
    [9.12, 'cabin', 'door', 1.08, 1],
    [10.31, 'bay', 'cargo', 1.32, 1],
    [12.12, 'engines', 'burn', 1, 0],
    [14.05, 'bottom', 'burn', 0.83, 1],
    [15.32, 'top', 'dock', 1.83, 0],
    [18.46, 'top', 'dock', 1.47, 1],
    [20.58, 'bottom', 'ice', 3, 0],
    [24.46, 'pod', 'brake', 1.46, 0],
    [26.8, 'bottom', 'brake', 1, 1],
    [28, 'bottom', 'ice', 2.72, 1],
    [31.35, 'cabin', 'lock', 1.11, 1],
    [32.6, 'hold', 'bridge', 1.28, 1],
    [34.4, 'all', 'ice', 0, 0],
  ];
  function toggleDemo() {
    if (!demo) {
      zero();
      demo = { elapsed: 0, last: null, index: -1, paused: false };
      selectView('bay', true);
    } else {
      demo.paused = !demo.paused;
      demo.last = null;
    }
    $('demo').innerHTML =
      svg(demo.paused ? 'play' : 'pause') + '<span>' + (demo.paused ? '继续演示' : '暂停演示') + '</span>';
    draw();
  }
  function sequence(now) {
    if (!demo || demo.paused) return;
    demo.elapsed += demo.last ? Math.max(0, Math.min(0.16, (now - demo.last) / 1000)) : 0;
    demo.last = now;
    let n = chapters.findLastIndex((r) => r[0] <= demo.elapsed);
    if (demo.index !== n) {
      if (demo.index >= 0) {
        let old = chapters[demo.index];
        value(old[2], 1 - old[4]);
      }
      demo.index = n;
      let row = chapters[n];
      if (view !== row[1] || solo) selectView(row[1]);
      note(row[2]);
    }
    const [t, cam, k, len, reverse] = chapters[n];
    if (!len) {
      zero();
      draw();
      return;
    }
    value(k, mix(reverse, 1 - reverse, Math.min(1, (demo.elapsed - t) / len)));
  }
  function hud() {
    let inv = camera.quaternion.clone().invert();
    Array.from($('axis').children).forEach((g, i) => {
      let q = new T.Vector3(i === 0 ? 1 : 0, i === 1 ? 1 : 0, i === 2 ? 1 : 0).applyQuaternion(inv);
      g.firstChild.setAttribute('x2', 38 + q.x * 24);
      g.firstChild.setAttribute('y2', 38 - q.y * 24);
      g.lastChild.setAttribute('x', 38 + q.x * 34);
      g.lastChild.setAttribute('y', 42 - q.y * 34);
    });
    $('zoom').querySelector('span').textContent = Math.round((baseline / orb.getDistance()) * 100) + '%';
  }
  function draw() {
    if (!frame) frame = requestAnimationFrame(tick);
  }
  function tick(now) {
    frame = 0;
    sequence(now);
    if (desired) {
      let f = Math.min(1, Math.max(0, (now - desired.t) / 520)),
        a = tween(f),
        d = desired;
      let p = new T.Vector3().setFromSphericalCoords(
        mix(d.u.radius, d.v.radius, a),
        mix(d.u.phi, d.v.phi, a),
        mix(d.u.theta, d.v.theta, a)
      );
      orb.target.lerpVectors(d.a, d.b, a);
      camera.position.copy(orb.target).add(p);
      orb.update();
      if (f >= 1) desired = null;
    }
    for (let k of Object.keys(playing)) {
      const a = playing[k],
        dt = Math.min(1, Math.max(0, (now - a.time) / a.len));
      if (dt >= 1) delete playing[k];
      value(k, mix(a.from, a.to, dt));
    }
    hud();
    api.lightJets();
    renderer.render(api.scene, camera);
    clearTimeout(hqTimer);
    if (Object.keys(playing).length || desired || (demo && !demo.paused)) draw();
    else
      hqTimer = setTimeout(() => {
        if (!frame && !busy) render();
      }, 140);
  }
  // Module isolation retains ancestor transforms, including the kinematics of telescopic rods.
  function clearSelection(restore = true) {
    let prev = solo;
    solo = false;
    selected = null;
    $('inspect').hidden = true;
    $('chip').hidden = false;
    $('focus').textContent = '单独查看';
    mask();
    showWires();
    if (prev && restore) selectView(view);
    else draw();
  }
  function isolate() {
    if (!selected) return;
    let m = selected.userData.module,
      idx = selected.name.slice(0, 2),
      bounds = new T.Box3();
    solo = true;
    root.updateMatrixWorld(true);
    for (let p of parts) {
      const mod = p.userData.module;
      let keep = mod === m;
      if (['pod', 'guide', 'brake', 'thrust'].includes(m)) keep = p.name.startsWith(idx);
      if (['cabin', 'door', 'seat'].includes(m)) keep = ['cabin', 'door', 'seat'].includes(mod);
      if (m === 'hold') keep = ['hold', 'crane'].includes(mod);
      if (m === 'roof') keep = ['roof', 'dock'].includes(mod);
      if (m === 'body') keep = ['body', 'cargo'].includes(mod);
      for (let child of p.children)
        if (child.isMesh) {
          child.visible = keep;
          if (keep) bounds.expandByObject(child);
        }
    }
    showWires();
    $('focus').textContent = '返回总装';
    const sphere = bounds.getBoundingSphere(new T.Sphere());
    let v = camera.position
      .clone()
      .sub(orb.target)
      .normalize()
      .multiplyScalar((sphere.radius * 6.33) / Math.min(1, camera.aspect));
    lens(v, sphere.center);
  }
  const cast = new T.Raycaster(),
    mouse = new T.Vector2();
  let start = null;
  cn.addEventListener('pointerdown', (e) => {
    start = [e.clientX, e.clientY];
  });
  function pick(e) {
    if (!start || Math.hypot(start[0] - e.clientX, start[1] - e.clientY) > 4 || solo) return;
    const b = cn.getBoundingClientRect();
    mouse.set(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2);
    cast.setFromCamera(mouse, camera);
    let nodes = [];
    root.traverseVisible((o) => {
      if (o.isMesh) nodes.push(o);
    });
    const hit = cast.intersectObjects(nodes, false)[0];
    if (!hit) {
      clearSelection();
      return;
    }
    endDemo();
    selected = hit.object.parent;
    $('chip').hidden = true;
    $('inspect').hidden = false;
    $('inspect').querySelector('strong').textContent = labels[selected.userData.module];
    $('inspect').querySelector('small').textContent = selected.name;
  }
  cn.addEventListener('click', pick);
  cn.addEventListener('dblclick', () => {
    if (!solo) isolate();
  });
  orb.addEventListener('start', () => {
    busy = true;
    desired = null;
  });
  orb.addEventListener('change', draw);
  orb.addEventListener('end', () => {
    busy = false;
    draw();
  });
  new ResizeObserver(() => {
    resize();
    if (!solo) selectView(view, true);
    draw();
  }).observe(stage);
  build();
  selectView('all', true);
  Object.assign(api, {
    value,
    state,
    selectView,
    trigger,
    reset,
    draw,
    toggleDemo,
    separation,
    current: () => ({ view, mode, solo, wire, demo }),
  });
  render();
  document.body.classList.add('ready');
}
