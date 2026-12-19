import {
  cast,
  story,
  clues,
  searchItems,
  puzzles,
  pictures,
  tracks,
  startState,
  endingId,
  endingName,
} from './story.mjs?v=3';
import {
  current,
  choose,
  inspect,
  evidence,
  next,
  solve,
  restore,
  canAdvance,
  checkpoint,
  skipCommon,
} from './model.mjs?v=3';
import { icon } from './icons.mjs?v=3';
import * as sound from './sound.mjs?v=3';

const $ = (id) => document.getElementById(id);
const stage = $('stage'),
  sheet = $('sheet'),
  modal = $('modal'),
  contents = $('contents');
const button = (action, text, value = '', style = '') =>
  '<button class="' + style + '" data-do="' + action + '" data-value="' + value + '">' + text + '</button>';
const artURL = (id) => './art/' + id + '.webp?v=3';
const tag = (t) => '<p class="tag">' + t + '</p>';
const actions = (...items) => '<div class="actions">' + items.join('') + '</div>';
const forward = (text = '继续') => button('next', text + icon('arrow'), '', 'solid');
const back = () => button('close', '返回');
const small = matchMedia('(prefers-reduced-motion: reduce)');
const key = 'cmc-fog-letter-v1';
const limit = (v, max, d) => (Number.isInteger(v) ? Math.min(max, Math.max(0, v)) : d);
const endings = Object.keys(cast).flatMap((id) => [id + 'End', id + 'Friend']);
let cached = {},
  persistent = true;
try {
  cached = JSON.parse(localStorage.getItem(key)) || {};
} catch {
  persistent = false;
}
let state = restore(cached.save);
const allowed = (v, keys) => new Set(Array.isArray(v) ? v.filter((id) => keys.includes(id)) : []);
const album = allowed(cached.album, Object.keys(pictures)),
  cleared = allowed(cached.cleared, endings);
album.add('cover');
album.add('portrait');
// Old completed routes reused daytime art for this scene.
for (const id of Object.keys(cast)) {
  if (cleared.has(id + 'End') || cleared.has(id + 'Friend') || album.has(id + 'End')) album.add(id + 'Date');
}
let reached = !!cached.reached || cleared.size > 0;
const prefs = {
  bgm: limit(cached.prefs?.bgm, 100, 48),
  fx: limit(cached.prefs?.fx, 100, 58),
  speed: limit(cached.prefs?.speed, 2, small.matches ? 2 : 1),
  mute: cached.prefs?.mute === true,
};
function save() {
  try {
    localStorage.setItem(
      key,
      JSON.stringify({ save: state, album: [...album], cleared: [...cleared], reached, prefs }),
    );
    persistent = true;
  } catch {
    if (persistent) notify('存储不可用，进度仅保留到本页关闭。');
    persistent = false;
  }
}
let toastTimer;
function notify(message) {
  $('notice').textContent = message;
  $('notice').hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($('notice').hidden = true), 2500);
}
let tested = new Set();
let title = true,
  auto = false,
  autoTimer,
  typing,
  finishText,
  localInput = [],
  error = '',
  hint = false;
let visibleArt = null,
  imageSeq = 0,
  selected = null,
  musicStarted = false,
  modalType = '',
  showingImage = false;
function audioProblem() {
  notify('声音载入失败。可在设置中重试，所有谜题都配有文字。');
}
function syncSound() {
  sound.configure(prefs, audioProblem);
  $('mute').innerHTML = icon(prefs.mute ? 'silent' : 'sound');
  $('mute').title = prefs.mute ? '开启声音' : '关闭声音';
  $('mute').setAttribute('aria-label', $('mute').title);
  stage.classList.toggle('quiet', prefs.mute || !musicStarted || !prefs.bgm);
}
function music(name) {
  $('track-name').textContent = tracks[name];
  sound.tune(name);
}
function listen() {
  if (!prefs.mute) {
    musicStarted = true;
    sound.unlock();
    syncSound();
  }
}
function updateFull() {
  const full = !!document.fullscreenElement || stage.classList.contains('immersive');
  $('full').title = full ? '退出全屏' : '全屏';
  $('full').setAttribute('aria-label', $('full').title);
  $('full').innerHTML = icon(full ? 'small' : 'expand');
}
async function fullScreen() {
  if (document.fullscreenElement) await document.exitFullscreen();
  else if (stage.classList.contains('immersive') || !stage.requestFullscreen)
    stage.classList.toggle('immersive');
  else
    try {
      await stage.requestFullscreen();
    } catch {
      stage.classList.add('immersive');
    }
  updateFull();
}
document.addEventListener('fullscreenchange', updateFull);
// Warm only the next scene, or the possible scenes at a branch. Do not
// unlock album entries on speculative loads. Limit decoded image memory.
const upcoming = new Map();
let pendingArt = null;
function prepareImage(id) {
  if (navigator.connection?.saveData || upcoming.has(id) || id === pendingArt || id === visibleArt) return;
  const img = new Image();
  img.fetchPriority = 'low';
  img.src = artURL(id);
  upcoming.set(id, img);
  if (upcoming.size > 4) upcoming.delete(upcoming.keys().next().value);
  img.decode().catch(() => {
    if (upcoming.get(id) === img) upcoming.delete(id);
  });
}
function lookAhead(s, n) {
  if (n.kind === 'route') {
    for (const id of Object.keys(cast)) prepareImage(id + 'Moon');
    return;
  }
  const following = story(s).slice(s.at + 1);
  const nextScene = following.find((page) => page.art !== n.art);
  if (nextScene) prepareImage(nextScene.art);
  if (nextScene?.kind === 'route') {
    for (const id of Object.keys(cast)) prepareImage(id + 'Full');
  }
  if (s.trust && (n.id === 'love' || following.at(-1)?.id === 'love') && !nextScene) {
    prepareImage(s.route + 'End');
    prepareImage('pier');
  }
}
async function background(id) {
  if (pendingArt === id) return;
  const seq = ++imageSeq;
  pendingArt = null;
  stage.classList.remove('changing');
  if (visibleArt === id) return;
  pendingArt = id;
  const img = upcoming.get(id) || new Image();
  upcoming.delete(id);
  img.fetchPriority = 'high';
  img.alt = pictures[id];
  if (!img.src) img.src = artURL(id);
  if (!img.complete) stage.classList.add('changing');
  try {
    await img.decode();
    if (seq !== imageSeq) return;
    const old = $('art');
    old?.removeAttribute('id');
    img.id = 'art';
    img.dataset.art = id;
    $('backdrop').append(img);
    visibleArt = id;
    const slow = stage.classList.contains('changing');
    if (small.matches || slow || !img.animate) {
      old?.remove();
      return;
    }
    const motion = img.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, easing: 'ease-out' });
    motion.onfinish = () => old?.remove();
  } catch {
    if (seq === imageSeq) notify('插画暂时无法载入，请检查网络。');
  } finally {
    if (seq === imageSeq) {
      pendingArt = null;
      stage.classList.remove('changing');
    }
  }
}
function titlePage() {
  title = true;
  clearTyping();
  toggleAuto(false);
  close();
  stage.className = 'title-scene' + (stage.classList.contains('immersive') ? ' immersive' : '');
  $('people').hidden = $('title-screen').hidden = $('music-bar').hidden = false;
  for (const id of ['reading', 'location', 'notes', 'pause', 'sheet', 'unhide']) $(id).hidden = true;
  $('continue').disabled = !state;
  $('continue').title = state ? current(state).chapter : '尚无存档';
  $('continue').classList.toggle('primary', !!state);
  $('start').classList.toggle('primary', !state);
  ++imageSeq;
  pendingArt = null;
  prepareImage(current(state || startState()).art);
  music('tide');
  syncSound();
  stage.focus({ preventScroll: true });
}
function clearTyping() {
  clearTimeout(typing);
  finishText = null;
  clearTimeout(autoTimer);
}
function planAuto() {
  clearTimeout(autoTimer);
  if (
    !title &&
    auto &&
    !modal.open &&
    current(state).kind === 'line' &&
    !$('reading').hidden &&
    !document.hidden &&
    !finishText
  ) {
    autoTimer = setTimeout(advance, Math.max(2150, 1050 + current(state).text.length * 92));
  }
}
function toggleAuto(on) {
  auto = on;
  $('auto').setAttribute('aria-pressed', String(on));
  planAuto();
}
function type(line) {
  const dest = $('sentence');
  dest.setAttribute('aria-label', line);
  const delay = [58, 28, 0][prefs.speed];
  if (!delay) {
    dest.textContent = line;
    planAuto();
    return;
  }
  const chars = [...line];
  let i = 0;
  finishText = () => {
    clearTimeout(typing);
    finishText = null;
    dest.textContent = line;
    planAuto();
  };
  function tick() {
    if (i >= chars.length) {
      finishText();
      return;
    }
    dest.textContent = chars.slice(0, ++i).join('');
    typing = setTimeout(tick, delay * ('，。？！…'.includes(chars[i - 1]) ? 3 : 1));
  }
  tick();
}
function advance() {
  if (title || modal.open) return;
  if (finishText) {
    finishText();
    return;
  }
  if (canAdvance(state)) go(next(state));
}
function go(s) {
  if (!s) return;
  if (state && current(state).art !== current(s).art) $('notice').hidden = true;
  clearTyping();
  state = s;
  title = false;
  close();
  const n = current(s);
  $('people').hidden = $('title-screen').hidden = $('music-bar').hidden = true;
  stage.classList.remove('title-scene', 'clean');
  $('unhide').hidden = true;
  stage.dataset.view = n.kind;
  $('location').hidden = $('pause').hidden = $('notes').hidden = false;
  $('location').innerHTML = '<b>' + n.chapter + '</b><span>' + n.place + '</span>';
  sheet.hidden = n.kind === 'line';
  $('reading').hidden = !sheet.hidden;
  sheet.className = n.kind;
  sheet.innerHTML = '';
  selected = null;
  tested.clear();
  sheet.scrollTop = 0;
  localInput = n.id === 'lock' ? [0, 0, 0] : [];
  hint = false;
  error = '';
  album.add(n.art);
  if (n.kind === 'route') reached = true;
  if (n.kind === 'end') cleared.add(endingId(s));
  save();
  background(n.art);
  lookAhead(s, n);
  music(n.music);
  stage.focus({ preventScroll: true });
  if (n.kind === 'line') {
    $('skip').hidden = !cleared.size || skipCommon(state) === state;
    const name = n.who || '旁白';
    $('speaker').textContent = name;
    $('speaker').classList.toggle('narrator', !n.who);
    type(n.text);
    if (n.clue) notify('手记已更新 · ' + clues[n.clue][0]);
    if (n.fx) sound.effect(n.fx);
  } else {
    toggleAuto(false);
    draw();
  }
}
function draw() {
  const n = current(state);
  const panel = (body, cls = '') => '<div class="paper ' + cls + '">' + body + '</div>';
  if (n.kind === 'ticket') {
    sheet.innerHTML = panel(
      tag('雾港轮渡　·　单程客票') +
        '<div class="ticket-date">07 / 18 <span>06:00</span></div>' +
        '<div class="letter">爸，今天我二十五岁了。<br>六点，换我来接你。<br><span>季川</span></div>' +
        '<div class="postmark">雾港<br>早班</div>' +
        actions(forward('收好船票')),
      'stub',
    );
  }
  if (n.kind === 'search') {
    const spots = searchItems
      .map((id, i) =>
        button(
          'inspect',
          state.found.includes(id) ? icon('check') : '<span>' + (i + 1) + '</span>',
          id,
          'spot ' + id + (state.found.includes(id) ? ' found' : ''),
        ),
      )
      .join('');
    const count = state.found.length;
    sheet.innerHTML =
      '<div class="desk"><img src="./art/booth.webp" alt="从左往右依次为压票机、船票和铜铃">' +
      spots +
      '</div>' +
      '<section class="report" aria-live="polite">' +
      tag('现场调查　' + count + ' / 3') +
      (selected
        ? '<h2>' + clues[selected][0] + '</h2><p>' + clues[selected][1] + '</p>'
        : '<h2>检查售票亭</h2><p>点选桌上的三处标记，查看留下的痕迹。</p>') +
      (count === 3 ? forward('离开票亭') : '') +
      '</section>';
    sheet
      .querySelectorAll('.spot')
      .forEach((b, i) => b.setAttribute('aria-label', '调查' + clues[searchItems[i]][0]));
  }
  if (n.kind === 'route') {
    sheet.innerHTML =
      '<div class="paths">' +
      tag('第三章　/　同行的人') +
      '<h2>今晚，和谁一起查下去？</h2><div class="cards">' +
      Object.entries(cast)
        .map(([k, p]) =>
          button(
            'route',
            '<img src="' +
              artURL(k + 'Full') +
              '" alt=""><span><small>' +
              p.role +
              '　/　' +
              p.place +
              '</small><strong>' +
              p.name +
              '</strong><em>' +
              p.line +
              '</em></span>',
            k,
          ),
        )
        .join('') +
      '</div></div>';
  }
  if (n.kind === 'choice') {
    sheet.innerHTML =
      '<div class="decide"><h2>' +
      n.question +
      '</h2>' +
      n.options.map((o, i) => button('choose', o + icon('arrow'), i)).join('') +
      '</div>';
  }
  if (n.kind === 'puzzle') {
    sheet.innerHTML = panel(renderPuzzle(n.id), 'work');
    for (const b of sheet.querySelectorAll('.digits button')) {
      const word = b.parentElement.querySelector('small').textContent;
      b.setAttribute('aria-label', word + (b.dataset.do === 'up' ? '加一' : '减一'));
    }
  }
  if (n.kind === 'end') {
    const p = cast[state.route];
    sheet.innerHTML = panel(
      tag(p.name + '　/　' + (state.love ? '恋人结局' : '友人结局')) +
        '<h2>' +
        endingName(state) +
        '</h2>' +
        '<p>已收录 ' +
        cleared.size +
        ' / 6 个结局</p>' +
        (state.trust ? '' : '<p>再试一次，也许可以对她坦率些。</p>') +
        actions(
          button('retry', '重选对话', state.trust ? 'love' : 'trust'),
          button('retry', '回到分线', 'route', 'solid'),
        ) +
        actions(button('gallery', '回忆手册'), button('home', '返回标题')),
      'final',
    );
  }
}
function renderPuzzle(id) {
  const q = puzzles[id];
  const top =
    tag(
      id === 'lock'
        ? '铜锁　/　密码'
        : id === 'order'
          ? '推理　/　最后十秒'
          : '调查　/　' +
            { light: '灯号', sound: '录音', switchboard: '试灯台', lin: '纸片', shen: '磁带', xu: '镜像' }[
              id
            ],
    ) +
    '<h2>' +
    q.title +
    '</h2>';
  if (state.solved)
    return (
      top +
      '<div class="solved">' +
      icon('check') +
      '推理完成</div><p>' +
      q.solved +
      '</p>' +
      actions(forward())
    );
  let html = top + '<p>' + q.prompt + '</p>';
  if (id === 'sound') html += button('playHorn', icon('sound') + '试听两声汽笛　·　间隔 2 秒', '', 'listen');
  if (id === 'light')
    html +=
      '<div class="flashes" role="img" aria-label="亮格依次为三格、一格、一格、三格"><i></i><i></i><i></i><i></i></div><p class="chart">2 号　短长长短　 /　 4 号　长长短短　 /　 6 号　长短短长</p>';
  if (id === 'switchboard') {
    html +=
      '<div class="switches">' +
      ['甲＋乙', '乙＋丙', '甲＋丙']
        .map((v, i) =>
          button(
            'testPair',
            v +
              '<small>' +
              (tested.has(i) ? ['汽笛 · 出票', '放映 · 出票', '放映 · 汽笛'][i] : '点按试灯') +
              '</small>',
            i,
            tested.has(i) ? 'on' : '',
          ),
        )
        .join('') +
      '</div>';
  }
  if (id === 'lock') {
    html +=
      '<div class="digits">' +
      ['针数', '笛数', '灯号']
        .map(
          (w, i) =>
            '<div><small>' +
            w +
            '</small>' +
            button('up', '＋', i) +
            '<b>' +
            localInput[i] +
            '</b>' +
            button('down', '−', i) +
            '</div>',
        )
        .join('') +
      '</div>';
  } else {
    if (q.repeat)
      html +=
        '<div class="signal">' +
        q.correct.map((_, i) => '<b>' + (q.options[localInput[i]] || '○') + '</b>').join('') +
        '</div>';
    html +=
      '<div class="pick ' +
      id +
      '">' +
      q.options
        .map((text, i) => {
          const rank = q.repeat ? -1 : localInput.indexOf(i);
          const symbol = q.repeat ? '' : '<i>' + (rank === -1 ? '' : rank + 1) + '</i>';
          return button(
            'pick',
            symbol + text + (q.detail ? '<time>' + q.detail[i] + '</time>' : ''),
            i,
            rank < 0 ? '' : 'picked',
          );
        })
        .join('') +
      '</div>';
  }
  html += '<div class="feedback" role="status">' + (error || (hint ? q.hint : '')) + '</div>';
  return (
    html +
    actions(
      button('hint', hint ? '收起提示' : '提示'),
      button('undo', id === 'lock' ? '复位' : '撤一步'),
      button('submit', id === 'lock' ? '开锁' : '确认答案', '', 'solid'),
    )
  );
}
function show(kind, heading, html, wide = false) {
  toggleAuto(false);
  finishText?.();
  modalType = kind;
  modal.classList.toggle('wide', wide);
  $('modal-title').textContent = heading;
  contents.innerHTML = html;
  contents.scrollTop = 0;
  if (!modal.open) modal.showModal();
  modal.querySelector('header button').focus({ preventScroll: true });
}
function close() {
  if (modal.open) modal.close();
}
function notes() {
  const known = evidence(state);
  show(
    'notes',
    '调查手记',
    known.length
      ? known
          .map(
            (id, i) =>
              '<article><h3>0' + (i + 1) + '　' + clues[id][0] + '</h3><p>' + clues[id][1] + '</p></article>',
          )
          .join('')
      : '<p>检查售票亭后，线索会自动记在这里。</p>',
  );
}
function historyLog() {
  const log = story(state)
    .slice(0, state.at + 1)
    .flatMap((n) => {
      if (n.kind === 'line')
        return ['<article><h3>' + (n.who || '旁白') + '</h3><p>' + n.text + '</p></article>'];
      if (n.kind === 'choice' && state[n.id] !== null)
        return ['<article><h3>我的选择</h3><p>' + n.options[state[n.id] ? 0 : 1] + '</p></article>'];
      if (n.kind === 'ticket')
        return ['<article><h3>票背</h3><p>爸，今天我二十五岁了。六点，换我来接你。</p></article>'];
      return [];
    });
  show('log', '对话回看', log.join(''));
  contents.scrollTop = contents.scrollHeight;
}
// These six portraits are always available. They do not reveal plot CGs or alter the save.
let character = 'lin';
let outfit = 'Full';
const labels = { Full: '学院装', Daily: '日常装' };
function profiles() {
  return Object.entries(cast)
    .map(
      ([id, p]) =>
        '<button data-do="profile" data-value="' +
        id +
        '" aria-pressed="' +
        (character === id) +
        '">' +
        '<i class="cameo"><img src="' +
        artURL(id + 'Full') +
        '" alt=""></i><span>' +
        p.name +
        '</span></button>',
    )
    .join('');
}
function profile(id, mode = outfit) {
  if (Object.hasOwn(cast, id)) character = id;
  if (Object.hasOwn(labels, mode)) outfit = mode;
  const p = cast[character],
    look = p.outfits[outfit];
  const tabs = Object.entries(labels)
    .map(
      ([key, label]) =>
        '<button data-do="dress" data-value="' +
        key +
        '" aria-pressed="' +
        (key === outfit) +
        '">' +
        label +
        '</button>',
    )
    .join('');
  show(
    'profile',
    '人物图鉴',
    '<div class="profile" data-person="' +
      character +
      '">' +
      '<div class="roster" role="group" aria-label="选择人物">' +
      profiles() +
      '</div>' +
      '<button data-do="enlarge" class="costume" aria-label="放大' +
      p.name +
      '的' +
      labels[outfit] +
      '立绘">' +
      '<img src="' +
      artURL(character + outfit) +
      '" alt="' +
      look.alt +
      '">' +
      icon('expand') +
      '</button>' +
      '<div class="looks" role="group" aria-label="选择服装">' +
      tabs +
      '</div>' +
      '<div class="profile-copy">' +
      tag(p.role + '　·　' + p.age + ' 岁') +
      '<h3>' +
      p.name +
      '</h3><blockquote>「' +
      look.quote +
      '」</blockquote><p>' +
      look.note +
      '</p>' +
      button('gallery', '回忆手册' + icon('arrow'), '', 'return-gallery') +
      '</div>' +
      '</div>',
    true,
  );
  prepareImage(character + (outfit === 'Full' ? 'Daily' : 'Full'));
}
function enlarge() {
  const person = cast[character];
  show(
    'enlarge',
    person.name + '　·　' + labels[outfit],
    button(
      'profile',
      '<img class="original" src="' +
        artURL(character + outfit) +
        '" alt="' +
        person.outfits[outfit].alt +
        '">',
      character,
      'costume-large',
    ),
    true,
  );
}

function gallery() {
  const rows = Object.entries(cast)
    .map(([id, p]) => {
      const love = cleared.has(id + 'End'),
        friend = cleared.has(id + 'Friend');
      return (
        '<div class="ending-row"><strong>' +
        p.name +
        '</strong><span>' +
        (friend ? p.friend : '友人 · 未读') +
        '</span><span>' +
        (love ? p.love : '恋人 · 未读') +
        '</span></div>'
      );
    })
    .join('');
  const images = Object.entries(pictures)
    .map(([id, name]) =>
      album.has(id)
        ? button('view', '<img src="' + artURL(id) + '" alt="" loading="lazy"><span>' + name + '</span>', id)
        : '<div>' + icon('lock') + '<span>未解锁</span></div>',
    )
    .join('');
  show(
    'gallery',
    '回忆手册',
    tag('人物图鉴') +
      '<div class="roster gallery-cast">' +
      profiles() +
      '</div>' +
      tag('结局　' + cleared.size + ' / 6') +
      rows +
      (reached ? actions(button('replay', '回到分线', '', 'solid')) : '') +
      tag('插画　' + album.size + ' / ' + Object.keys(pictures).length) +
      '<div class="album">' +
      images +
      '</div>',
    true,
  );
}
function view(id) {
  if (!album.has(id)) return;
  showingImage = true;
  show(
    'view',
    pictures[id],
    button(
      'gallery',
      '<img class="original" src="' + artURL(id) + '" alt="' + pictures[id] + '">',
      '',
      'lightbox',
    ) + actions(button('gallery', '回到手册')),
    true,
  );
}
function settings() {
  const slider = (label, id) =>
    '<label>' +
    label +
    '<input type="range" min="0" max="100" value="' +
    prefs[id] +
    '" data-pref="' +
    id +
    '"><output>' +
    prefs[id] +
    '</output></label>';
  show(
    'settings',
    '游戏设置',
    slider('配乐音量', 'bgm') +
      slider('音效音量', 'fx') +
      '<div class="speeds">文字速度' +
      ['舒缓', '标准', '即时']
        .map((w, i) => button('speed', w, i, prefs.speed === i ? 'solid' : ''))
        .join('') +
      '</div>' +
      '<div class="speeds">游戏声音' +
      button('toggleAudio', prefs.mute ? '开启声音' : '静音') +
      button('test', '试听铃声') +
      '</div>' +
      '<p class="help">点击画面或按空格键、回车键继续。按 H 隐藏对话，按 Esc 打开菜单。解谜时可以随时查看手记。</p>' +
      '<p class="help">' +
      (persistent ? '自动存档保存在当前浏览器中。' : '当前无法保存到本机，关页前请留意进度。') +
      '</p>' +
      actions(button('credits', '制作与曲目'), back()),
  );
}
function credits() {
  show(
    'credits',
    '制作与曲目',
    '<p>《雾港来信》是一部原创中文恋爱推理视觉小说。为 CMC 的游戏角创作，故事与人物均属虚构。</p>' +
      '<p>剧本、程序、配乐与音效　/　Codex<br>插画　/　OpenAI ImageGen<br>字体　/　Ma Shan Zheng、Noto Serif SC</p>' +
      '<div class="playlist">' +
      Object.entries(tracks)
        .map(([k, t], i) => button('track', icon('play') + '0' + (i + 1) + '　' + t, k))
        .join('') +
      '</div>' +
      actions(button('settings', '返回设置'), back()),
  );
}
function menu() {
  const n = current(state);
  show(
    'menu',
    '雾港来信',
    tag(n.chapter) +
      '<p>' +
      n.place +
      '</p>' +
      '<div class="menu-list">' +
      button('close', '继续阅读', '', 'solid') +
      button('notes', '调查手记') +
      button('log', '对话回看') +
      button('gallery', '回忆手册') +
      button('settings', '游戏设置') +
      button('home', '返回标题') +
      '</div><p class="help">' +
      (persistent ? '进度已自动保存' : '暂时只能在本页保留进度') +
      '</p>',
  );
}
function confirmStart(which) {
  show(
    'confirm',
    which === 'new' ? '重新开始故事？' : '回到同行选择？',
    '<p>当前阅读进度会被替换。已收集的插画和结局都会保留。</p>' +
      actions(button('close', '取消'), button('reset', '确定', which, 'solid')),
  );
}
function editInput(action, v) {
  const n = current(state),
    q = puzzles[n.id];
  if (!q || state.solved) return;
  error = '';
  if (action === 'testPair') tested.add(v);
  if (action === 'pick') {
    if (!q.repeat && localInput.includes(v)) localInput = localInput.filter((k) => k !== v);
    else if (localInput.length < q.correct.length) localInput.push(v);
    else error = '已填满。可以撤回最后一步。';
  }
  if (action === 'hint') hint = !hint;
  if (action === 'undo') q === puzzles.lock ? localInput.fill(0) : localInput.pop();
  if (action === 'up' || action === 'down') localInput[v] = (localInput[v] + (action === 'up' ? 1 : 9)) % 10;
  if (action === 'submit') {
    if (localInput.length < q.correct.length)
      error = '还差 ' + (q.correct.length - localInput.length) + ' 步。';
    else {
      const result = solve(state, localInput);
      if (result.solved) {
        sound.effect('stamp');
        go(result);
        return;
      }
      error = '还没对上。' + q.hint;
      if (n.id !== 'lock') localInput = [];
    }
  }
  const pos = sheet.scrollTop;
  draw();
  sheet.scrollTop = pos;
  sheet
    .querySelector('[data-do="' + action + '"][data-value="' + (Number.isNaN(v) ? '' : v) + '"]')
    ?.focus({ preventScroll: true });
}
function mute() {
  prefs.mute = !prefs.mute;
  syncSound();
  listen();
  save();
}
function doAction(action, value) {
  switch (action) {
    case 'start':
      if (state) confirmStart('new');
      else go(startState());
      break;
    case 'reset':
      go(value === 'new' ? startState() : checkpoint('route'));
      break;
    case 'continue':
      if (state) go(state);
      break;
    case 'home':
      titlePage();
      break;
    case 'next':
      advance();
      break;
    case 'skip':
      if (cleared.size) go(skipCommon(state));
      break;
    case 'route':
      go(choose(state, value));
      break;
    case 'choose':
      go(choose(state, value === '0'));
      break;
    case 'retry':
      go(checkpoint(value, state.route));
      break;
    case 'replay':
      confirmStart('route');
      break;
    case 'menu':
      menu();
      break;
    case 'profile':
      profile(value);
      break;
    case 'dress':
      profile(character, value);
      break;
    case 'enlarge':
      enlarge();
      break;
    case 'gallery':
      gallery();
      break;
    case 'view':
      view(value);
      break;
    case 'log':
      historyLog();
      break;
    case 'notes':
      notes();
      break;
    case 'settings':
      settings();
      break;
    case 'credits':
      credits();
      break;
    case 'close':
      close();
      break;
    case 'speed':
      prefs.speed = Number(value);
      save();
      settings();
      break;
    case 'mute':
      mute();
      break;
    case 'toggleAudio':
      mute();
      settings();
      break;
    case 'full':
      fullScreen();
      break;
    case 'track':
      if (prefs.mute) mute();
      music(value);
      break;
    case 'test':
      if (prefs.mute) {
        mute();
        settings();
      }
      sound.effect('bell');
      break;
    case 'music':
      if (prefs.mute || !prefs.bgm) {
        prefs.bgm = prefs.bgm || 48;
        prefs.mute = false;
        listen();
        save();
      } else credits();
      break;
    case 'auto':
      toggleAuto(!auto);
      break;
    case 'hide':
      toggleAuto(false);
      finishText?.();
      stage.classList.add('clean');
      $('unhide').hidden = false;
      break;
    case 'unhide':
      stage.classList.remove('clean');
      $('unhide').hidden = true;
      break;
    case 'inspect':
      selected = value;
      state = inspect(state, value);
      save();
      draw();
      sheet.querySelector('.spot.' + value)?.focus({ preventScroll: true });
      if (value === 'bell') sound.effect('bell');
      break;
    case 'playHorn':
      if (prefs.mute || !prefs.fx) notify('两声汽笛相隔两秒，各带一次碰杯声。');
      else sound.effect('horn');
      break;
    default:
      editInput(action, Number.parseInt(value, 10));
  }
}
stage.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-do]');
  if (!b || b.disabled) return;
  const action = b.dataset.do;
  const firstPlay = action === 'music' && !musicStarted;
  if (action === 'start' && !state) music(current(startState()).music);
  if (action === 'continue' && state) music(current(state).music);
  if (action !== 'mute' && action !== 'toggleAudio') listen();
  if (firstPlay && !prefs.mute && prefs.bgm) return;
  doAction(action, b.dataset.value);
});
modal.addEventListener('click', (e) => {
  if (e.target !== modal) return;
  const r = modal.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close();
});
modal.addEventListener('close', () => {
  if (!modal.open) {
    music(title ? 'tide' : current(state).music);
    modalType = '';
    showingImage = false;
    stage.focus({ preventScroll: true });
  }
});
modal.addEventListener('input', (e) => {
  const input = e.target,
    id = input.dataset.pref;
  if (!['fx', 'bgm'].includes(id)) return;
  prefs[id] = Number(input.value);
  input.nextElementSibling.textContent = input.value;
  syncSound();
  save();
});
document.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
  if (modal.open) {
    if (modalType === 'enlarge' && e.key === 'Escape') {
      e.preventDefault();
      profile(character);
    } else if (modalType === 'profile' && ['ArrowRight', 'ArrowLeft'].includes(e.key)) {
      e.preventDefault();
      const ids = Object.keys(cast);
      const step = e.key === 'ArrowRight' ? 1 : -1;
      profile(ids[(ids.indexOf(character) + step + ids.length) % ids.length]);
    } else if (e.key === 'Escape' && showingImage && modalType === 'view') {
      e.preventDefault();
      gallery();
    }
    return;
  }
  if (e.key === 'Escape') {
    if (!$('unhide').hidden) doAction('unhide');
    else if (stage.classList.contains('immersive')) fullScreen();
    else if (!title) menu();
    return;
  }
  if (title) return;
  if (e.key.toLowerCase() === 'h' && !$('reading').hidden) doAction($('unhide').hidden ? 'hide' : 'unhide');
  if (e.target.closest('a,button,input')) return;
  if ([' ', 'Enter', 'ArrowRight'].includes(e.key)) {
    e.preventDefault();
    listen();
    if (!$('unhide').hidden) doAction('unhide');
    else advance();
  }
});
document.addEventListener('visibilitychange', planAuto);
document.querySelectorAll('[data-icon]').forEach((i) => (i.outerHTML = icon(i.dataset.icon)));
for (let i = 0; i < 22; i++) {
  const mote = document.createElement('i');
  mote.style.left = ((i * 37) % 100) + '%';
  mote.style.top = ((i * 23) % 100) + '%';
  mote.style.animationDelay = -i * 2.37 + 's';
  mote.style.animationDuration = 9 + (i % 7) + 's';
  $('particles').append(mote);
}
updateFull();
titlePage();
if (!persistent) notify('存档不可用，进度只会保留到本页关闭。');
