import { charts, getHint, inspect, recordPosition, restorePage, restoreProgress, solveLogically, toggle } from './model.mjs';

const $ = id => document.getElementById(id);
const storageKey = id => 'cmc-fog-harbor-v1/' + id;
const tr = (zh, en) => document.documentElement.lang === 'en' ? en : zh;
const pad = number => String(number).padStart(2, '0');
const column = index => String.fromCharCode(65 + index);
const coord = cell => column(cell % chart.size) + (Math.floor(cell / chart.size) + 1);

let canSave = true;
function readSaved(id) {
  try {
    return JSON.parse(localStorage.getItem(storageKey(id)));
  } catch {
    return null;
  }
}
const progress = restoreProgress({
  current: readSaved('current'),
  pages: Object.fromEntries(charts.map(item => [item.id, readSaved(item.id)])),
});
let chart;
let page;
let solution;
let tool = 'L';
let selectedCell = 0;
let notice = null;
let cells = [];

function save(boardChanged = true) {
  try {
    if (boardChanged) {
      if (readSaved(chart.id)?.cleared) page.cleared = true;
      localStorage.setItem(storageKey(chart.id), JSON.stringify(page));
    }
    localStorage.setItem(storageKey('current'), JSON.stringify(progress.current));
    canSave = true;
  } catch {
    canSave = false;
  }
}

function makeElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function buildBoard() {
  const table = $('chart');
  table.replaceChildren();
  const headings = table.createTHead().insertRow();
  const compass = makeElement('td', 'compass', '✥');
  compass.setAttribute('aria-hidden', 'true');
  headings.append(compass);
  for (let x = 0; x < chart.size; x++) {
    const heading = makeElement('th', '', column(x));
    heading.scope = 'col';
    headings.append(heading);
  }
  cells = [];
  const body = table.createTBody();
  for (let y = 0; y < chart.size; y++) {
    const row = body.insertRow();
    const heading = makeElement('th', '', y + 1);
    heading.scope = 'row';
    row.append(heading);
    for (let x = 0; x < chart.size; x++) {
      const cell = y * chart.size + x;
      const tile = chart.tiles[cell];
      const button = makeElement('button', tile === '.' ? 'tile water' : 'tile reef');
      button.type = 'button';
      button.dataset.cell = cell;
      button.tabIndex = cell === selectedCell ? 0 : -1;
      const piece = makeElement('span', 'piece', tile === '#' || tile === '.' ? '' : tile);
      piece.setAttribute('aria-hidden', 'true');
      button.append(piece);
      row.insertCell().append(button);
      cells.push(button);
    }
  }
}

function showChart(id) {
  chart = charts.find(item => item.id === id);
  page = progress.pages[id];
  progress.current = id;
  solution = solveLogically(chart);
  selectedCell = chart.water[0];
  tool = 'L';
  notice = null;
  buildBoard();
  save(false);
  render();
}

function describeCell(cell, state) {
  const tile = chart.tiles[cell];
  const where = coord(cell);
  if (tile === '#') return tr(`${where}，礁石，遮挡光束`, `${where}, reef, blocks light`);
  if (tile !== '.') {
    const count = state.counts.get(cell);
    return tr(`${where}，数字礁石。需要 ${tile} 座灯塔，已有 ${count} 座`, `${where}, reef. Needs ${tile} neighboring lights, has ${count}`);
  }
  if (state.clashes.has(cell)) return tr(`${where}，灯塔，与另一座对照`, `${where}, lighthouse facing another light`);
  if (page.position[cell] === 'L') return tr(`${where}，灯塔`, `${where}, lighthouse`);
  const light = state.lit.has(cell) ? tr('已照亮', 'lit') : tr('尚暗', 'dark');
  const mark = page.position[cell] === 'x' ? tr('，已标记', ', marked') : '';
  return tr(`${where}，水格，${light}${mark}`, `${where}, water, ${light}${mark}`);
}

function paintCell(button, cell, state) {
  const tile = chart.tiles[cell];
  button.setAttribute('aria-label', describeCell(cell, state));
  button.classList.toggle('hinted', notice?.type === 'hint' && notice.step.cell === cell);
  if (tile !== '.') {
    button.classList.toggle('matched', tile !== '#' && state.counts.get(cell) === Number(tile));
    button.classList.toggle('overfull', state.counts.get(cell) > Number(tile));
    return;
  }
  button.classList.toggle('lit', state.lit.has(cell));
  button.classList.toggle('across', state.across.has(cell));
  button.classList.toggle('down', state.down.has(cell));
  button.classList.toggle('clash', state.clashes.has(cell));
  const piece = button.firstElementChild;
  const value = page.position[cell];
  piece.className = value === 'L' ? 'piece tower' : value === 'x' ? 'piece cross' : 'piece ripple';
  piece.textContent = value === 'x' ? '×' : value === '.' ? '≈' : '';
}

function hintText(step) {
  const target = coord(step.cell);
  if (step.reason === 'remove') {
    return tr(`${target} 的灯塔会让海图无解。再点一次收起它。`, `The light at ${target} blocks a solution. Tap it again to remove it.`);
  }
  if (step.reason === 'unmark') {
    return tr(`${target} 需要一座灯塔。先点去这里的 ×。`, `A light belongs at ${target}. Tap to clear its × first.`);
  }
  const source = coord(step.source);
  if (step.reason === 'reef') {
    return tr(`${source} 的数字是 ${step.required}。它身边能放灯的空位刚好够用，先在 ${target} 放一座。`,
      `Reef ${source} needs ${step.required} neighboring lights. Every remaining spot is needed, including ${target}.`);
  }
  if (step.source === step.cell) {
    return tr(`${target} 沿横竖两向都等不到别处的光，只能在这里放灯。`, `No other available square can light ${target}. Place a lighthouse here.`);
  }
  return tr(`要照亮 ${source}，唯一能放灯的位置是 ${target}。`, `The only available square that can light ${source} is ${target}.`);
}

function signalText(state) {
  if (state.won) return tr('港灯齐明。这张海图已经完成。', 'Every harbor light is in place. Chart complete.');
  if (notice?.type === 'hint') return hintText(notice.step);
  if (notice?.type === 'reef') return describeCell(notice.cell, state);
  if (state.clashes.size) return tr('红色叹号标出了互相照射的灯塔。收起其中一座，再找位置。', 'Lights marked with a red ! face each other. Remove one and try a new position.');
  const excess = state.unmet.find(reef => state.counts.get(reef.cell) > reef.required);
  if (excess) return tr(`${coord(excess.cell)} 旁边的灯塔太多了，数字要求恰好 ${excess.required} 座。`, `Too many lights beside ${coord(excess.cell)}. It needs exactly ${excess.required}.`);
  if (state.lit.size === chart.water.length) {
    const first = state.unmet[0];
    return tr(`海面已亮。${coord(first.cell)} 旁还需凑足 ${first.required} 座灯塔。`, `All water is lit. Reef ${coord(first.cell)} still needs exactly ${first.required} lights beside it.`);
  }
  if (notice?.type === 'restart') return tr('已重开本图。点「撤销」可取回刚才的布局。', 'Chart restarted. Undo brings back your previous layout.');
  if (tool === 'x') return tr('用 × 标出要留空的水格。光束可以穿过标记。', 'Mark water to leave empty with ×. Light passes through marks.');
  if (!state.lit.size && chart === charts[0]) return tr('从左上角的 2 入手。它紧邻两格水域，两格都需要灯塔。', 'Start at the 2 in the top left. Both water squares touching it need lights.');
  const remaining = chart.water.length - state.lit.size;
  return tr(`还有 ${remaining} 格水域在雾中。`, `Water squares still in fog: ${remaining}.`);
}

function nextChart() {
  const current = charts.indexOf(chart);
  for (let offset = 1; offset < charts.length; offset++) {
    const candidate = charts[(current + offset) % charts.length];
    if (!progress.pages[candidate.id].cleared) return candidate;
  }
  return null;
}

function render() {
  const state = inspect(chart, page.position);
  const index = pad(charts.indexOf(chart) + 1);
  $('chart-index').textContent = tr(`海图  ${index} / ${pad(charts.length)}`, `Chart  ${index} / ${pad(charts.length)}`);
  $('chart-title').textContent = tr(chart.zh, chart.en);
  cells.forEach((button, cell) => paintCell(button, cell, state));
  $('lit-count').textContent = `${state.lit.size} / ${chart.water.length}`;
  $('light-meter').max = chart.water.length;
  $('light-meter').value = state.lit.size;
  $('lamp-tool').setAttribute('aria-pressed', String(tool === 'L'));
  $('mark-tool').setAttribute('aria-pressed', String(tool === 'x'));
  $('undo').disabled = !page.history.length;
  $('restart').disabled = page.position === chart.empty;
  $('hint').disabled = state.won;
  const signal = $('signal');
  const message = signalText(state);
  if (signal.textContent !== message) signal.textContent = message;
  signal.classList.toggle('success', state.won);
  $('after-win').hidden = !state.won;
  $('next').textContent = nextChart() ? tr('下一张海图 →', 'Next chart →') : tr('查看海图册 →', 'View atlas →');
  $('save-note').textContent = canSave ? tr('进度已保存在此浏览器。', 'Saved in this browser.') : tr('浏览器存储不可用，本次仍可继续玩。', 'Storage is unavailable. You can keep playing in this tab.');
  $('close-atlas').setAttribute('aria-label', tr('关闭海图册', 'Close atlas'));
  if ($('atlas').open) fillAtlas();
}

function fillAtlas() {
  const cleared = charts.filter(item => progress.pages[item.id].cleared).length;
  $('atlas-count').textContent = tr(`已点亮 ${cleared} / ${charts.length} 张海图`, `${cleared} of ${charts.length} charts complete`);
  const list = $('chart-list');
  list.replaceChildren();
  for (const [index, item] of charts.entries()) {
    const button = makeElement('button', 'atlas-entry');
    button.type = 'button';
    button.dataset.chart = item.id;
    if (item === chart) button.setAttribute('aria-current', 'true');
    const number = makeElement('span', 'folio', pad(index + 1));
    const name = makeElement('strong', '', tr(item.zh, item.en));
    const size = makeElement('small', '', `${item.size} × ${item.size}`);
    button.append(number, name, size);
    if (progress.pages[item.id].cleared) {
      const check = makeElement('span', 'check', '✓');
      check.setAttribute('role', 'img');
      check.setAttribute('aria-label', tr('已完成', 'Completed'));
      button.append(check);
    }
    list.append(button);
  }
}

function openAtlas() {
  fillAtlas();
  $('atlas').showModal();
}

function edit(cell) {
  if (chart.tiles[cell] !== '.') {
    notice = { type: 'reef', cell };
  } else {
    notice = null;
    recordPosition(chart, page, toggle(chart, page.position, cell, tool));
    save();
  }
  render();
}

$('chart').addEventListener('click', event => {
  const button = event.target.closest('[data-cell]');
  if (button) edit(Number(button.dataset.cell));
});
$('chart').addEventListener('focusin', event => {
  if (!event.target.matches('[data-cell]')) return;
  cells[selectedCell].tabIndex = -1;
  selectedCell = Number(event.target.dataset.cell);
  cells[selectedCell].tabIndex = 0;
});
$('chart').addEventListener('keydown', event => {
  if (!event.target.matches('[data-cell]')) return;
  const offsets = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
  const offset = offsets[event.key];
  if (!offset) return;
  event.preventDefault();
  const row = Math.floor(selectedCell / chart.size) + offset[0];
  const col = selectedCell % chart.size + offset[1];
  if (row >= 0 && row < chart.size && col >= 0 && col < chart.size) cells[row * chart.size + col].focus();
});
for (const [id, value] of [['lamp-tool', 'L'], ['mark-tool', 'x']]) {
  $(id).addEventListener('click', () => { tool = value; notice = null; render(); });
}
$('hint').addEventListener('click', () => {
  const step = getHint(chart, page.position, solution);
  if (!step) return;
  notice = { type: 'hint', step };
  tool = step.reason === 'unmark' ? 'x' : 'L';
  render();
});
$('undo').addEventListener('click', () => {
  if (!page.history.length) return;
  page.position = page.history.pop();
  notice = null;
  save();
  render();
});
$('restart').addEventListener('click', () => {
  recordPosition(chart, page, chart.empty);
  notice = { type: 'restart' };
  save();
  render();
});
$('open-atlas').addEventListener('click', openAtlas);
$('chart-list').addEventListener('click', event => {
  const button = event.target.closest('[data-chart]');
  if (!button) return;
  $('atlas').close();
  showChart(button.dataset.chart);
  $('chart-title').focus();
});
$('next').addEventListener('click', () => {
  const next = nextChart();
  if (next) {
    showChart(next.id);
    $('chart-title').focus();
  } else {
    openAtlas();
  }
});
showChart(progress.current);
window.addEventListener('storage', event => {
  const changed = charts.find(item => storageKey(item.id) === event.key);
  if (!changed) return;
  progress.pages[changed.id] = restorePage(changed, readSaved(changed.id));
  if (changed === chart) {
    page = progress.pages[changed.id];
    notice = null;
  }
  render();
});
new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
