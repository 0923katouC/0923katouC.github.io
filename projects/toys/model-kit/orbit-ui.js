import { T, D, v, serial } from './orbit-core.js';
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
const data = {
  Navigator: {
    title: '领航员国际空间站',
    en: 'NAVIGATOR　/　INTERNATIONAL SPACE STATION',
    diagram:
      '<circle cx="24" cy="24" r="21"/><circle cx="24" cy="24" r="18"/><circle cx="24" cy="24" r="11"/><circle cx="24" cy="24" r="7"/><path d="M9 9l30 30M9 39 39 9M24 24h23" stroke-width="1.8"/><circle cx="24" cy="24" r="2" fill="currentColor"/>',
    nav: ['main', 'front', 'side', 'rear', 'platform', 'gallery', 'mess'],
    extra: ['spine', 'core', 'farm', 'propulsion'],
    focus: { spin: 'front', dock: 'platform', table: 'platform' },
    note: ['环形站体', '设计图复原', '环体可以相对主轴转动。点击出发台查看舱门和承载台，或从环舱进入内部。'],
    annotations: {
      spin: [
        '环体转角',
        '运动示意',
        '主辐臂、环舱及背面支架同轴转动。主轴与单侧长臂保持静止，演示一周约 36 秒。',
      ],
      dock: ['运输艇出发台', '路径推定', '四处舱门先向两侧滑开，随后承载台沿导轨向环心伸出。'],
      table: ['泊位转盘', '路径推定', '圆形承载面绕自身轴线旋转。推出承载台后可看清盘面的定位标线。'],
      gallery: ['环形通道', '舱内机位', '终端、灯带、气密门框参考环形通道设定。此处重建了一个外环舱段。'],
      mess: [
        '食堂',
        '舱内机位',
        '舷窗下排列餐桌，过道两侧设固定圆凳。室内层高、连接方式及位置依据外环尺度推定。',
      ],
    },
    poses: {
      main: ['总装', -56, 12, 3015, [0, -65, -414], 21, 1.43],
      front: ['环面', 0, 0, 2650, [0, 0, 3], 21, 1.025],
      side: ['侧面', -89, 0, 2630, [0, 0, -507], 21, 1.451],
      rear: ['背面', 132, 10, 3040, [0, -43, -438], 21, 1.517],
      platform: ['出发台', 23, 60, 88, [0, -290, 1.21], 39, 1.22],
      gallery: ['环舱', 1.814, 1.53, 0, 0, 64],
      mess: ['食堂', -17.15, 1.563, 0.995, 0, 61],
      spine: ['外环桁架', -12, 25, 463, [-140, 312, 0], 26, 1.35],
      core: ['中心轴承', -44, 9, 629, [0, 0, 21], 26, 1.36],
      farm: ['贮箱段', -68, 16, 1060, [0, 0, -633], 23, 1.34],
      propulsion: ['尾部推进器', 151, 15, 598, [0, -4, -1024], 26, 1.3],
      split: ['分解查看', -65, 16, 3980, [0, -44, -536], 23, 1.57],
    },
    description:
      '<p>依据电影官方<a href="https://www.gcores.com/articles/161729" target="_blank" rel="noreferrer">《月球／空间站》美术设定</a>中的正侧视图、环形通道、食堂与出发平台详图建模。按原图保留多层同心环、四条主辐臂和单侧长臂，尾段按公开模型照片补足。</p><p>外环直径暂取 810 米，依据<a href="https://www.modellversium.de/kit/artikel.php?id=13174" target="_blank" rel="noreferrer">比例模型测量记录</a>换算。机位中的环舱和食堂是两个代表性内景。转速、开门方式与转盘行程为模型演示参数。</p>',
  },
  Counterweight: {
    title: '顶部配重站',
    en: 'COUNTERWEIGHT　/　TERMINAL B',
    diagram:
      '<path d="M4 9 8 5h32l4 4-3 3H7ZM11 12l8 21h10l8-21M19 35h10v8H19zM24 14v17M16 22 8 26M32 22l8 4M18 28l-8 5M30 28l8 5M16 9h16"/><path d="M4 24l9 5M35 29l9-5M7 32l8 5M33 37l8-5M21 45h6" stroke-width="2.8"/>',
    nav: ['main', 'side', 'top', 'arms', 'lift', 'base'],
    extra: ['well', 'wing', 'link', 'stack'],
    focus: { upper: 'arms', lower: 'arms', wings: 'top' },
    note: ['尾端配重', 'B 方案', '按公开的三角度配重图搭建。两层各有四组摆锤，底部保留独立的缆索端接座。'],
    annotations: {
      upper: ['上层摆臂', '运动推定', '上层四组摆锤同步动作。平行连杆控制姿态，推杆随铰点转动和伸缩。'],
      lower: ['下层摆臂', '运动推定', '下层有独立的短摆臂。上下层可以分别调节，24° 是模型的初始角。'],
      wings: ['阵列倾转', '运动推定', '四组板阵分别绕方台边缘的水平铰轴翻起。板阵功能和倾角范围为工程推定。'],
      base: [
        '地球侧端接座',
        '独立接口',
        '缆索连接点在下法兰中心。工程文件内已命名接口并预留安装方向，暂未连接电梯。',
      ],
    },
    poses: {
      main: ['总装', 29, 17, 2940, [0, -398, 0], 21, 0.6],
      side: ['侧面', -15, 1, 2830, [0, -383, 0], 21, 0.57],
      top: ['顶面', -32, 48, 1520, [0, -23, 0], 22, 1.11],
      arms: ['双层摆锤', 22, 6, 955, [0, -221, 37], 23, 1.12],
      lift: ['下部桁架', -44, 9, 1246, [-12, -599, 0], 22, 0.61],
      base: ['端接座', -35, -39, 368, [0, -798, 0], 21, 0.98],
      well: ['设备井', -5, 65, 764, [0, 10, 0], 22, 1.15],
      wing: ['边缘阵列', 33, 19, 651, [23, 6, 165], 23, 1.14],
      link: ['连杆铰座', 89, 8, 449, [105, -149, 86], 22, 1.34],
      stack: ['配重片列', -56, 12, 821, [-36, -598, 0], 23, 0.67],
      split: ['分解查看', 26, 14, 4350, [0, -439, 0], 22, 0.69],
    },
    description:
      '<p>依据电影官方<a href="https://www.gcores.com/articles/161691" target="_blank" rel="noreferrer">《太空电梯》美术设定</a>及 0800 的<a href="https://image.gcores.com/a2374ad209e6cc7c2608717d3f9bb41f.JPG" target="_blank" rel="noreferrer">配重 B 方案三角度图</a>建模。设定中配重位于距地表约 9 万公里的尾端。</p><p>顶板边长暂设 292 米。主塔、摆锤和下部导轨按图估算。四杆传动、推杆装配、板阵用途和活动范围为建模推定。未与电梯本体或其他空间站连接。</p>',
  },
};
export function controlsUI(api) {
  const {
    camera: c,
    orb: o,
    renderer,
    nav,
    asset,
    units,
    steps,
    inside,
    resize,
    pose,
    render,
    explode,
    studio,
    stats,
  } = api;
  const md = data[nav ? 'Navigator' : 'Counterweight'],
    canvas = renderer.domElement,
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
  const interior = (k) => ['gallery', 'mess'].includes(k);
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
      stats.triangles.toLocaleString('en-US') + ' TRI　/　' + stats.units + ' MODULES　/　3 CLIPS';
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
    if (node.name === 'N06') dir = v(0, 0, 1);
    if (['C01', 'C02', 'C03', 'C04'].includes(node.name)) dir = v(0.544, 1, 0.68).normalize();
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
      : interior(view)
        ? 'INTERIOR'
        : view === 'split'
          ? 'EXPLODED VIEW'
          : (nav ? 'NAV' : 'CW') +
            '   /   ' +
            serial(Math.max(1, [...md.nav, ...md.extra].indexOf(view) + 1));
    for (let b of all('[data-view]')) {
      let on = b.dataset.view === view;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
    }
    $('hint').hidden = view !== 'main' || !nav || c.aspect > 1.52;
  }
  function goto(k, preserve = false) {
    setting = true;
    reveal();
    view = k;
    if (!preserve) separate(k === 'split' ? 1 : 0);
    if (nav && (interior(k) || k === 'platform')) {
      delete run.spin;
      change('spin', 0);
    }
    asset.updateWorldMatrix(true, true);
    let [, az, el, d, t, fov, aspect] = md.poses[k];
    if (interior(k)) {
      let start = inside.localToWorld(v(az, el, d)),
        end = inside.localToWorld(v(az + 6, el - 0.047, d)),
        up = inside
          .localToWorld(v(az, el + 1, d))
          .sub(start)
          .normalize();
      c.fov = fov;
      c.up.copy(up);
      o.target.copy(end);
      c.position.copy(start);
    } else {
      const ratio = Math.max(1, aspect / c.aspect, 1 + Math.max(0, 720 - stage.clientHeight) * 0.000372);
      c.fov = fov;
      if (k === 'platform') c.up.set(0, 0, 1);
      else c.up.set(0, 1, 0);
      o.target.set(...t);
      c.position.setFromSphericalCoords(d * ratio, (90 - el) * D, az * D).add(o.target);
    }
    c.updateProjectionMatrix();
    o.update();
    refresh();
    note(k);
    setting = false;
    queue();
  }
  function change(k, t) {
    t = T.MathUtils.clamp(t, 0, 1);
    pose(k, t);
    values[k] = t;
    let ui = rows[k],
      val = t * ui.max + (['upper', 'lower'].includes(k) ? 24 : 0);
    ui.out.textContent = (ui.max === 16 ? val.toFixed(1) : Math.round(val)) + ui.u;
    ui.input.value = Math.round(t * 1000);
    ui.input.style.setProperty('--value', t * 100 + '%');
    ui.row.classList.toggle('active', t > 0.000001);
    const ic = run[k] ? 'pause' : t >= 0.999 && k !== 'spin' ? 'back' : 'play';
    if (ui.button.dataset.ic !== ic) {
      ui.button.dataset.ic = ic;
      ui.button.innerHTML = icon(ic);
      ui.button.title = (ic === 'pause' ? '暂停' : ic === 'back' ? '收回' : '运行') + ui.label;
    }
  }
  function locate(k) {
    if (alone) {
      const code = selected.name;
      if (
        (['dock', 'table'].includes(k) && code !== 'N06') ||
        (k === 'upper' && code !== 'C08') ||
        (k === 'lower' && code !== 'C09') ||
        (k === 'wings' && code !== 'C04') ||
        (k === 'spin' && selected.parent.name !== 'RotaryAssembly')
      )
        goto(md.focus[k]);
    }
    if (!alone && view !== 'split' && md.focus[k] !== view && !(k === 'spin' && view === 'main'))
      goto(md.focus[k]);
    if (k === 'table' && values.dock < 0.99 && !alone) {
      delete run.dock;
      change('dock', 1);
    }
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
    if (k === 'spin' && values[k] >= 0.999) change(k, 0);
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
  const timeline = nav
    ? [
        [0, 'main', 'spin', 0.15],
        [5, 'front', 'spin', 0.25],
        [8, 'platform', 'dock', 1],
        [13, 'platform', 'table', 1],
        [16, 'platform', 'table', 0],
        [18, 'platform', 'dock', 0],
        [22, 'rear', null],
        [25, 'main', null],
      ]
    : [
        [0, 'main', 'upper', 1],
        [3, 'arms', 'lower', 1],
        [6, 'arms', 'upper', 0],
        [9, 'arms', 'lower', 0],
        [12, 'top', 'wings', 1],
        [15, 'top', 'wings', 0],
        [18, 'main', null],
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
      if (q === 1) {
        if (k === 'spin') {
          it.start = now;
          it.a = 0;
          it.duration = 36000;
        } else delete run[k];
      }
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
    state: () => ({ view, dist, lit, selection: selected?.name, alone, demo }),
  });
}
