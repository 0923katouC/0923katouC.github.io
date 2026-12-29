import { T, D, v, serial, smooth } from './core.js';
const $ = (s) => document.getElementById(s),
  all = (q) => [...document.querySelectorAll(q)];
const paths = {
  sun: 'M16.5 12a4.5 4.5 0 1 1-9 0 4.5 4.5 0 1 1 9 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19m0-14-1.5 1.5m-11 11L5 19',
  reset: 'M3 4v6h6 M3.8 9a8.9 8.9 0 1 1 .85 8.32',
  info: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v5m0-9v.8',
  expand: 'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',
  panel: 'M3 4h18v16H3zM15 4v16',
  close: 'M6 6l12 12M6 18 18 6',
  tune: 'M3 6h4m4 0h10M3 12h11m4 0h3M3 18h5m4 0h9M7 4h4v4H7zM14 10h4v4h-4zM8 16h4v4H8z',
  tree: 'M3 3h6v6H3zM14 10h6v5h-6zM14 18h6v4h-6zM6 9v11h8M6 12h8',
  plus: 'M5 12h14M12 5v14',
  minus: 'M5 12h14',
  play: 'M6 4v16l13-8Z',
  back: 'M18 4v16L5 12Z',
  pause: 'M8 5v14M16 5v14',
  layers: 'M2 7 12 2 22 7 12 12Z M2 12l10 5 10-5 M2 17l10 5 10-5',
  target: 'M8 4H4v4M16 4h4v4M4 16v4h4M20 16v4h-4 M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  eye: 'M2 12Q12-3 22 12Q12 27 2 12Z M15 12a3 3 0 1 0-6 0 3 3 0 1 0 6 0',
  off: 'M3 3l18 18 M3 12Q6 7 8 7M12 5Q18 5 22 12L19 16M3 12Q9 22 16 18',
  arrow: 'M5 19 19 5M7 5h12v12',
  cube: 'M3 7 12 2 21 7v10l-9 5-9-5Z M3 7l9 5 9-5 M12 12v10',
};
const icon = (k) =>
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path ' +
  (k === 'play' || k === 'back' ? 'fill="currentColor" ' : '') +
  'd="' +
  paths[k] +
  '"/></svg>';
const md = {
  title: '方舟国际空间站',
  en: 'ARK ISS　/　ORBITAL SHIPYARD　·　2044',
  diagram:
    '<ellipse cx="24" cy="21" rx="22" ry="7"/><ellipse cx="24" cy="21" rx="17" ry="4.9"/><path d="M16 19V7l3-1v12M32 19V7l-3-1v12M24 24V2M22 26v13l2 6 2-6V26M17 26v8l-2 2V26M31 26v8l2 2V26M16 10h16M12 17l5-6M36 17l-5-6M17 6V2M31 6V2"/><path d="M6 22Q24 29 42 22"/>',
  nav: ['main', 'body', 'yard', 'plan', 'under', 'port'],
  extra: ['crown', 'arrays', 'cart', 'engine'],
  focus: { capture: 'capture', locks: 'port', bridge: 'bridge', transit: 'cart' },
  note: [
    '在轨建造状态',
    '方舟 · 2044',
    '中部铜色环盘与轴向舱列构成站体。点“方舟本体”或“建造船坞”可以分别查看。',
  ],
  annotations: {
    body: ['方舟本体', '8 个模块', '隐藏船坞。露出四条径向主梁、分瓣阵列和下方的舱列与罐组。'],
    yard: ['建造船坞', '9 个模块', '显示三塔、作业层、舷外装配架及九个空接驳位。上下仅保留站侧接口。'],
    port: ['接驳泊位', '空泊位', '点选上方任意编号检查接驳框。每个泊位均预留磁吸、锁靴和廊桥位置。'],
    plan: [
      '沿缆轴俯视',
      '结构参考',
      '以船坞三塔为定位基准。径向设备架和两片一组的翼板交替排列，环轨保留施工缺口。',
    ],
    split: ['轴向分解', '检视模式', '各层沿轴向移开，接驳框向外展开。此处的分解距离只用于检视。'],
    under: ['地球侧', '结构参考', '从下方观察锥形承力桁架、三座下部塔架、设备罐和尾段。'],
    capture: ['电磁捕获', '空载演示', '双带同步下放，八个吸附圆盘与 SEV 轿厢顶盖下的连接点对应。'],
    locks: ['侧向卡扣', '机构推定', '四个角部锁靴成对内收，保留轿厢宽度。滑动传动和行程按装配空间推定。'],
    bridge: ['转运廊桥', '机构推定', '矩形密封套向轿厢方向伸出。为观察结构，泊位保持空载。'],
    transit: ['环轨作业车', '机构推定', '镜头沿外轨跟随作业车。两组轮距对应两条同心轨，往返范围为 62°。'],
    crown: ['上部缆塔', '接口预留', '三座折肩缆塔和高位环桥。上端只保留导向座，无外部电梯或配重。'],
    arrays: ['舷外装配架', '结构参考', '近看施工缺口两侧的桁梁、分段设备匣和成对板阵。'],
    engine: ['尾段特写', '按图推定', '末端采用锥形过渡结构、三向伸展支臂和两圈喷管。喷管数量为建模选择。'],
  },
  poses: {
    main: ['总装', -9, 19, 8350, [0, -546, 0], 21, 0.995],
    body: ['方舟本体', -33, 25, 8100, [0, -533, 0], 21, 0.83],
    yard: ['建造船坞', -17, 18, 6810, [0, -207, 0], 21, 1.2],
    plan: ['环面', -12, 81, 7440, [0, 0, 0], 21, 1.055],
    under: ['地球侧', 24, -28, 8530, [0, -610, 0], 22, 1.024],
    port: ['接驳位', 12, 11.1, 187, [0, 7, 1], 27, 1.27],
    capture: ['磁吸梁', -19, -21, 79, [0, 16.6, 0], 28, 1.16],
    bridge: ['廊桥', -12, 5, 58, [0, 3, -18.6], 30, 1.21],
    cart: ['环轨车', 23, 21, 512, [0, 43, 929], 27, 1.17],
    arrays: ['舷外架', -24, 28, 1418, [-279, 0, 896], 29, 1.18],
    engine: ['尾段', 17, -19, 1790, [0, -1576, 0], 25, 1.08],
    crown: ['上部三塔', -22, 14, 2548, [0, 421, 0], 23, 1.18],
    split: ['分解', -26, 11, 13000, [0, -720, 0], 22, 0.884],
  },
  description:
    '<p>《流浪地球 2》中的方舟在太空电梯同步轨道段建造。<a href="https://www.gcores.com/articles/161691" target="_blank" rel="noreferrer">官方美术设定</a>把约 3.6 万公里处的船坞与 9 万公里处的配重分开标示。</p><p>根据<a href="https://www.bilibili.com/opus/797384752056238098" target="_blank" rel="noreferrer">MOREVFX 视效解析</a>给出的量级，本模型取主环直径约 1.64 公里、轴向约 2.5 公里。建造船坞和舷外设施另计。</p><p>在建形态参考电影画面、船坞侧视图和接驳详图。站体与工装的分界、传动和动作路径属于重建推定。没有拼入地面站、轿厢、长缆或顶部配重。</p>',
};

export function controlsUI(api) {
  const {
    camera: c,
    orb: o,
    renderer,
    asset,
    units,
    steps,
    resize,
    pose,
    render,
    explode,
    studio,
    stats,
  } = api;
  const canvas = renderer.domElement,
    stage = canvas.parentNode;
  const bank = [...units].sort((a, b) => a.name.localeCompare(b.name)),
    rows = {},
    values = {},
    run = {};
  let view = 'main',
    selected = null,
    alone = false,
    dist = 0,
    lit = false,
    raf = 0,
    timeout = 0,
    drag = false,
    setting = false,
    demo = null;
  let activeBay = 1;
  const isDock = (k) => ['port', 'capture', 'bridge'].includes(k);
  const vehicleAngle = () => Math.floor(activeBay / 3) * 120 + ((activeBay % 3) - 1) * 24;
  const trolleyAngle = () => -31 + 62 * smooth(values.transit || 0);
  function follow(delta) {
    const a = new T.Vector3(0, 1, 0);
    o.target.applyAxisAngle(a, delta);
    c.position.applyAxisAngle(a, delta);
    o.update();
  }
  function berth(i) {
    stopDemo();
    activeBay = i;
    goto(isDock(view) ? view : 'port');
  }
  function text(entry) {
    $('note').querySelector('strong').textContent = entry[0];
    $('note').querySelector('span').textContent = entry[1];
    $('note').querySelector('p').textContent = entry[2];
  }
  function note(k) {
    text(md.annotations[k] || md.note);
  }
  function setTab(b) {
    $('tabMotion').classList.toggle('on', !b);
    $('tabParts').classList.toggle('on', b);
    $('drive').hidden = b;
    $('parts').hidden = !b;
  }
  function build() {
    document.title = md.title + ' | CMC 3D 模型';
    $('logo').innerHTML = md.diagram;
    for (let i = 0; i < 9; i++) {
      const b = document.createElement('button');
      b.dataset.bay = i;
      b.textContent = serial(i + 1);
      b.title = '查看 ' + serial(i + 1) + ' 号泊位';
      b.onclick = () => berth(i);
      $('stations').append(b);
    }
    $('groups').innerHTML =
      '<button data-view="body">仅看站体</button><button data-view="yard">仅看船坞</button>';
    $('count').textContent = units.length + ' 个模块';
    $('title').textContent = md.title;
    $('sub').textContent = md.en;
    for (let el of all('[data-icon]')) el.insertAdjacentHTML('afterbegin', icon(el.dataset.icon));
    for (let k of md.nav)
      document
        .querySelector('nav')
        .insertAdjacentHTML('beforeend', '<button data-view="' + k + '">' + md.poses[k][0] + '</button>');
    for (let k of md.extra)
      document
        .querySelector('.viewbuttons')
        .insertAdjacentHTML(
          'beforeend',
          '<button data-view="' + k + '">' + md.poses[k][0] + icon('arrow') + '</button>'
        );
    for (let b of all('[data-view]'))
      b.onclick = () => {
        stopDemo();
        goto(b.dataset.view);
      };
    $('about').onclick = () => {
      $('details').showModal();
    };
    $('close').onclick = () => $('details').close();
    $('details').onclick = (e) => {
      const r = $('details').getBoundingClientRect();
      if (
        e.target === $('details') &&
        (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      )
        $('details').close();
    };
    $('references').innerHTML =
      md.description +
      '<p>点击模块可选取，双击可单独查看。按 Esc 返回，R 复位。数字键 1 至 ' +
      md.nav.length +
      ' 对应下方机位。</p>';
    $('stats').textContent =
      stats.triangles.toLocaleString('en-US') + ' TRI　/　' + stats.units + ' MODULES　/　4 CLIPS';
    $('reset').onclick = reset;
    $('studio').onclick = () => {
      lit = !lit;
      studio(lit);
      $('app').classList.toggle('bright', lit);
      $('studio').querySelector('span').textContent = lit ? '深空背景' : '浅色背景';
      queue();
    };
    $('switch').onclick = () => {
      $('app').classList.toggle('closed');
      $('switch').classList.toggle('on');
    };
    $('fullscreen').onclick = () =>
      document.fullscreenElement
        ? document.exitFullscreen()
        : document.documentElement.requestFullscreen().catch(() => {});
    if (!document.documentElement.requestFullscreen) $('fullscreen').hidden = true;
    $('tabMotion').onclick = () => setTab(false);
    $('tabParts').onclick = () => setTab(true);
    $('start').onclick = toggleDemo;
    $('restore').onclick = () => goto('main');
    $('deselect').onclick = () => {
      if (alone) goto('main');
      else clear();
    };
    $('isolate').onclick = () => (alone ? goto('main') : solo(selected));
    for (let node of bank) {
      let row = document.createElement('div');
      row.className = 'part';
      row.id = node.name;
      row.innerHTML =
        '<button class="big"><span class="num">' +
        node.name +
        '</span>' +
        node.userData.label +
        '</button><button class="small" title="显示或隐藏">' +
        icon('eye') +
        '</button><button class="small" title="单独查看">' +
        icon('cube') +
        '</button>';
      $('list').append(row);
      const [selectB, hide, only] = row.children;
      selectB.onclick = () => {
        if (!node.visible || alone) {
          solo(node);
          return;
        }
        select(node);
      };
      hide.onclick = () => {
        stopDemo();
        if (alone) goto('main');
        node.visible = !node.visible;
        listState();
        queue();
      };
      only.onclick = () => solo(node);
    }
    for (let [key, label, u, max, duration] of steps) {
      const row = document.createElement('section');
      row.id = 'control-' + key;
      row.innerHTML =
        '<button class="name" title="定位 ' +
        label +
        '">' +
        icon('target') +
        label +
        '</button><output></output><input id="' +
        key +
        '" type="range" min="0" max="1000" value="0" aria-label="' +
        label +
        '"><button class="player" title="操作 ' +
        label +
        '" aria-label="操作 ' +
        label +
        '">' +
        icon('play') +
        '</button>';
      $('rows').append(row);
      let ui = {
        row,
        input: $(key),
        name: row.querySelector('.name'),
        label,
        button: row.querySelector('.player'),
        out: row.querySelector('output'),
        max,
        u,
        duration,
      };
      rows[key] = ui;
      ui.name.onclick = () => {
        stopDemo();
        goto(md.focus[key]);
        note(key);
      };
      ui.button.onclick = () => play(key);
      ui.input.oninput = () => {
        stopDemo();
        delete run[key];
        locate(key);
        change(key, +ui.input.value / 1000);
        queue();
      };
      change(key, 0);
    }
    $('separate').oninput = () => {
      stopDemo();
      if (view !== 'split') goto('split', true);
      separate(+$('separate').value / 100);
      queue();
    };
    $('spread').onclick = () => {
      stopDemo();
      goto(dist > 0 ? 'main' : 'split');
    };
    for (let id of ['plus', 'minus'])
      $(id).onclick = () => {
        c.position
          .sub(o.target)
          .multiplyScalar(id === 'minus' ? 1.25 : 0.8)
          .add(o.target);
        o.update();
        queue();
      };
    for (let i = 0; i < 3; i++)
      $('axis').insertAdjacentHTML(
        'beforeend',
        '<g><line x1="38" y1="38" stroke="' +
          ['#e78d67', '#6ccbb5', '#71ace7'][i] +
          '"/><text>' +
          ['X', 'Y', 'Z'][i] +
          '</text></g>'
      );
    window.addEventListener('keydown', (e) => {
      if ($('details').open || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      if (e.code === 'KeyR') reset();
      if (e.code === 'Escape') {
        stopDemo();
        goto('main');
      }
      let n = +e.key;
      if (n > 0 && n <= md.nav.length) {
        stopDemo();
        goto(md.nav[n - 1]);
      }
    });
  }
  function separate(q) {
    dist = q;
    explode(q);
    $('separate').value = Math.round(q * 100);
    let pct = $('separate').value + '%';
    $('separate').style.setProperty('--value', pct);
    $('split').querySelector('output').textContent = pct;
    $('spread').classList.toggle('on', q > 0);
    $('spread').innerHTML = icon('layers') + (q > 0 ? '重新装配' : '分解查看');
  }
  function listState() {
    for (let node of bank) {
      const row = $(node.name);
      row.classList.toggle('active', node === selected);
      row.classList.toggle('off', !node.visible);
      row.children[1].innerHTML = icon(node.visible ? 'eye' : 'off');
    }
  }
  function select(node) {
    stopDemo();
    selected = node;
    $('focus').hidden = false;
    $('focus').querySelector('span').textContent = node.userData.label;
    $('isolate').textContent = alone ? '返回总装' : '单独查看';
    text([node.userData.label, node.name, node.userData.notes]);
    listState();
  }
  function clear() {
    selected = null;
    alone = false;
    $('focus').hidden = true;
    listState();
    note('main');
  }
  function reveal() {
    for (let n of bank) n.visible = true;
    clear();
  }
  function solo(node) {
    if (!node) return;
    stopDemo();
    separate(0);
    for (let n of bank) n.visible = n === node;
    alone = true;
    select(node);
    asset.updateWorldMatrix(true, true);
    const bb = new T.Box3().setFromObject(node, true),
      s = bb.getBoundingSphere(new T.Sphere());
    let dir = c.position.clone().sub(o.target).normalize();
    if (node.name.startsWith('D')) dir = v(0.36, 0.41, 1).normalize();
    if (['A02', 'A03', 'A04', 'A05'].includes(node.name)) dir = v(-0.18, 1, 0.62).normalize();
    c.fov = 24;
    c.up.set(0, 1, 0);
    o.target.copy(s.center);
    c.position.copy(o.target).addScaledVector(dir, Math.max(19, (s.radius * 5.9) / Math.min(c.aspect, 1)));
    o.update();
    view = 'solo';
    refresh();
    queue();
  }
  function refresh() {
    let name = alone ? '独立模块' : md.poses[view][0];
    $('legend').querySelector('strong').textContent = name;
    $('legend').querySelector('div').textContent = alone
      ? selected.name
      : isDock(view)
        ? 'BAY   /   ' + serial(activeBay + 1)
        : view === 'split'
          ? 'EXPLODED VIEW'
          : 'ARK   /   ' + serial(1 + [...md.nav, ...md.extra].indexOf(view));
    $('stations').hidden = !isDock(view);
    all('[data-bay]').forEach((el) => el.classList.toggle('on', Number(el.dataset.bay) === activeBay));
    for (let b of all('[data-view]')) {
      let on = b.dataset.view === view;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
    }
    $('hint').hidden = view !== 'main' || stage.clientHeight < 994;
  }
  function goto(k, preserve = false) {
    setting = true;
    reveal();
    view = k;
    if (!preserve) separate(k === 'split' ? 1 : 0);
    if (k === 'body' || k === 'yard') {
      for (let node of bank) node.visible = node.name.startsWith(k === 'body' ? 'A' : 'D');
      listState();
    }
    asset.updateWorldMatrix(true, true);
    const [, az, el, d, t, fov, aspect] = md.poses[k];
    const ratio = Math.max(1, aspect / c.aspect, 1 + Math.max(0, 720 - stage.clientHeight) * 0.000383);
    c.fov = fov;
    c.up.set(0, 1, 0);
    o.target.set(...t);
    let yaw = 0;
    if (isDock(k)) {
      yaw = vehicleAngle() * D;
      o.target.add(v(0, -630, 232));
      o.target.applyAxisAngle(v(0, 1, 0), yaw);
    } else if (k === 'cart') {
      yaw = trolleyAngle() * D;
      o.target.applyAxisAngle(v(0, 1, 0), yaw);
    }
    c.position.setFromSphericalCoords(d * ratio, (90 - el) * D, az * D + yaw).add(o.target);
    c.updateProjectionMatrix();
    o.update();
    c.updateMatrixWorld(true);
    refresh();
    note(k);
    setting = false;
    queue();
  }
  function change(k, t) {
    t = T.MathUtils.clamp(t, 0, 1);
    if (k === 'transit' && view === 'cart') follow((smooth(t) - smooth(values[k] || 0)) * 62 * D);
    pose(k, t);
    values[k] = t;
    let ui = rows[k],
      val = t * ui.max;
    ui.out.textContent = (k === 'transit' ? val.toFixed(1) : Math.round(val)) + ui.u;
    ui.input.value = Math.round(t * 1000);
    ui.input.style.setProperty('--value', t * 100 + '%');
    ui.row.classList.toggle('active', t > 0.000001);
    const ic = run[k] ? 'pause' : t >= 0.999 ? 'back' : 'play';
    if (ui.button.dataset.ic !== ic) {
      ui.button.dataset.ic = ic;
      ui.button.innerHTML = icon(ic);
      ui.button.title = (ic === 'pause' ? '暂停' : ic === 'back' ? '收回' : '运行') + ui.label;
    }
  }
  function locate(k) {
    if (alone || (view !== 'split' && view !== md.focus[k])) goto(md.focus[k]);
    note(k);
  }
  function play(k) {
    stopDemo();
    if (run[k]) {
      delete run[k];
      change(k, values[k]);
      queue();
      return;
    }
    locate(k);

    let a = values[k],
      b = a >= 0.999 ? 0 : 1;
    run[k] = {
      a,
      b,
      start: performance.now(),
      duration: Math.max(155, Math.abs(b - a) * rows[k].duration * 1000),
    };
    change(k, a);
    queue();
  }
  const timeline = [
    [0, 'main', null],
    [2.2, 'plan', null],
    [4.1, 'capture', 'capture', 1],
    [7.1, 'port', 'locks', 1],
    [9.7, 'bridge', 'bridge', 1],
    [12.3, 'bridge', 'bridge', 0],
    [14.2, 'port', 'locks', 0],
    [16, 'capture', 'capture', 0],
    [17.7, 'cart', 'transit', 1],
    [22.2, 'body', null],
    [24.5, 'main', null],
  ];
  function stopDemo() {
    demo = null;
    $('start').innerHTML = icon('play') + '联动演示';
  }
  function toggleDemo() {
    if (demo) {
      demo.paused = !demo.paused;
      demo.last = null;
    } else {
      reset();
      demo = { i: -1, elapsed: 0, paused: false, last: null };
    }
    $('start').innerHTML = icon(demo.paused ? 'play' : 'pause') + (demo.paused ? '继续演示' : '暂停演示');
    queue();
  }
  function animate(now) {
    if (!demo || demo.paused) return;
    if (demo.last) demo.elapsed += Math.max(0, Math.min(0.18, (now - demo.last) / 1000));
    demo.last = now;
    const i = timeline.findLastIndex((a) => a[0] <= demo.elapsed),
      [begin, cam, key, to] = timeline[i];
    if (i !== demo.i) {
      if (i > 0) {
        const [, , k, t] = timeline[i - 1];
        if (k) change(k, t);
      }
      demo.i = i;
      if (cam !== view) goto(cam);
      if (i === timeline.length - 1) {
        change('transit', 0);
        stopDemo();
        return;
      }
      if (key) {
        demo.from = values[key];
        note(key);
      }
    }
    if (key) {
      const q = Math.min(1, (demo.elapsed - begin) / (timeline[i + 1][0] - begin));
      change(key, demo.from + (to - demo.from) * q);
    }
  }
  function reset() {
    activeBay = 1;
    stopDemo();
    for (let k of Object.keys(run)) delete run[k];
    for (let k of Object.keys(rows)) change(k, 0);
    goto('main');
    setTab(false);
  }
  function queue() {
    if (!raf) raf = requestAnimationFrame(tick);
  }
  function tick(now) {
    raf = 0;
    animate(now);
    for (let k of Object.keys(run)) {
      const it = run[k],
        q = T.MathUtils.clamp((now - it.start) / it.duration, 0, 1);
      if (q === 1) delete run[k];
      change(k, it.a + (it.b - it.a) * q);
    }
    const inv = c.quaternion.clone().invert();
    Array.from($('axis').children).forEach((g, i) => {
      const w = v(i === 0 ? 1 : 0, i === 1 ? 1 : 0, i === 2 ? 1 : 0).applyQuaternion(inv);
      g.firstChild.setAttribute('x2', 38 + w.x * 23);
      g.firstChild.setAttribute('y2', 38 - w.y * 23);
      g.lastChild.setAttribute('x', 38 + w.x * 34);
      g.lastChild.setAttribute('y', 41 - w.y * 34);
    });
    clearTimeout(timeout);
    const moving = !!Object.keys(run).length || (demo && !demo.paused);
    if (moving && Math.floor(now / 95) !== api.lastShadow) {
      renderer.shadowMap.needsUpdate = true;
      api.lastShadow = Math.floor(now / 95);
    }
    render(false);
    if (moving) queue();
    else
      timeout = setTimeout(() => {
        if (!drag && !raf) render(true);
      }, 126);
  }
  const ray = new T.Raycaster();
  let start;
  canvas.addEventListener('pointerdown', (e) => (start = [e.clientX, e.clientY]));
  canvas.addEventListener('click', (e) => {
    if (!start || alone || Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 4) return;
    const b = canvas.getBoundingClientRect(),
      list = [];
    asset.traverseVisible((o) => {
      if (o.isMesh) list.push(o);
    });
    ray.setFromCamera(
      new T.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, 1 - (2 * (e.clientY - b.top)) / b.height),
      c
    );
    let a = ray.intersectObjects(list, false)[0]?.object;
    while (a && !a.userData.code) a = a.parent;
    if (a) select(a);
    else clear();
  });
  canvas.addEventListener('dblclick', () => {
    if (!alone) solo(selected);
  });
  o.addEventListener('start', () => (drag = true));
  o.addEventListener('change', () => {
    if (!setting) queue();
  });
  o.addEventListener('end', () => {
    drag = false;
    queue();
  });
  new ResizeObserver(() => {
    resize();
    if (alone) solo(selected);
    else goto(view, true);
  }).observe(stage);
  build();
  reset();
  render(true);
  Object.assign(api, {
    goto,
    change,
    values,
    solo,
    reset,
    queue,
    berth,
    state: () => ({ activeBay, view, dist, lit, selection: selected?.name, alone, demo }),
  });
}
