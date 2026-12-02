// A dot is water. Every other square is a reef that stops light.
const atlas = [
  ['harbor-mouth', '港口初灯', 'Harbor Mouth', ['2.2.', '....', '10#.', '....']],
  ['crescent-bay', '弯月湾', 'Crescent Bay', ['1...', '....', '.2..', '1..0']],
  ['tidal-pier', '潮汐码头', 'Tidal Pier', ['..2.1', '....1', '.#...', '.#.1.', '..#..']],
  ['twin-sails', '双帆浅滩', 'Twin Sail Shoal', ['...10', '..3..', '.3.2.', '.....', '.#...']],
  ['saltwind', '盐风群岛', 'Saltwind Isles', ['......', '...#..', '0.#..1', '#.#..1', '..11..', '#.1...']],
  ['bell-channel', '沉钟水道', 'Bell Channel', ['0.....', '..11..', '.3...#', '......', '#.2...', '#...##']],
  ['echo-cape', '回声岬', 'Echo Cape', ['...#...', '..3..#0', '1..2.#1', '1.1..2.', '.......', '...#..2', '#...1..']],
  ['far-strait', '远灯海峡', 'Far Lantern Strait', ['....#..', '.2#.2..', '.#....1', '.#..2..', '.111..2', '...#...', '#......']],
];

const directions = [[0, -1], [0, 1], [-1, 0], [1, 0]];

export function makeChart(rows) {
  const size = rows.length;
  const tiles = rows.join('');
  const water = [];
  const reefs = [];
  const sight = [];
  for (let cell = 0; cell < tiles.length; cell++) {
    const row = Math.floor(cell / size);
    const column = cell % size;
    const rays = directions.map(([dy, dx]) => {
      const ray = [];
      let y = row + dy;
      let x = column + dx;
      while (y >= 0 && x >= 0 && y < size && x < size && rows[y][x] === '.') {
        ray.push(y * size + x);
        y += dy;
        x += dx;
      }
      return ray;
    });
    if (tiles[cell] === '.') {
      water.push(cell);
      sight[cell] = { across: [...rays[0], ...rays[1]], down: [...rays[2], ...rays[3]], all: [cell, ...rays.flat()] };
    } else if (tiles[cell] !== '#') {
      reefs.push({ cell, required: Number(tiles[cell]), adjacent: rays.filter(ray => ray.length).map(ray => ray[0]) });
    }
  }
  return { size, tiles, water, reefs, sight, empty: '.'.repeat(tiles.length) };
}

export const charts = atlas.map(([id, zh, en, rows]) => ({ id, zh, en, ...makeChart(rows) }));

export function toggle(chart, position, cell, tool) {
  if (chart.tiles[cell] !== '.' || !['L', 'x'].includes(tool)) return position;
  const value = position[cell] === tool ? '.' : tool;
  return position.slice(0, cell) + value + position.slice(cell + 1);
}

export function inspect(chart, position) {
  const lit = new Set();
  const across = new Set();
  const down = new Set();
  const clashes = new Set();
  for (const cell of chart.water) {
    if (position[cell] !== 'L') continue;
    const ray = chart.sight[cell];
    for (const target of ray.all) {
      lit.add(target);
      if (target !== cell && position[target] === 'L') {
        clashes.add(cell);
        clashes.add(target);
      }
    }
    for (const target of ray.across) across.add(target);
    for (const target of ray.down) down.add(target);
  }
  const counts = new Map(chart.reefs.map(({ cell, adjacent }) => [cell, adjacent.filter(i => position[i] === 'L').length]));
  const unmet = chart.reefs.filter(({ cell, required }) => counts.get(cell) !== required);
  return { lit, across, down, clashes, counts, unmet, won: lit.size === chart.water.length && !clashes.size && !unmet.length };
}

// Every returned placement follows directly from the numbered reefs or the
// need to light a dark square. A lit square already sees a lighthouse.
function forcedLight(chart, position, state) {
  const possible = new Set(chart.water.filter(cell => !state.lit.has(cell) && position[cell] !== 'x'));
  for (const { cell, required, adjacent } of chart.reefs) {
    if (state.counts.get(cell) === required) {
      for (const neighbor of adjacent) possible.delete(neighbor);
    }
  }
  for (const { cell, required, adjacent } of state.unmet) {
    const choices = adjacent.filter(i => possible.has(i));
    if (choices.length && choices.length + state.counts.get(cell) === required) {
      return { cell: choices[0], reason: 'reef', source: cell, required };
    }
  }
  for (const cell of chart.water) {
    if (state.lit.has(cell)) continue;
    const choices = chart.sight[cell].all.filter(i => possible.has(i));
    if (choices.length === 1) return { cell: choices[0], reason: 'ray', source: cell };
  }
  return null;
}

export function solveLogically(chart) {
  let position = chart.empty;
  let state = inspect(chart, position);
  while (!state.won) {
    const step = forcedLight(chart, position, state);
    if (!step) return null;
    position = toggle(chart, position, step.cell, 'L');
    state = inspect(chart, position);
  }
  return position;
}

export function getHint(chart, position, solution) {
  for (const cell of chart.water) {
    if (position[cell] === 'L' && solution[cell] !== 'L') return { cell, reason: 'remove' };
    if (position[cell] === 'x' && solution[cell] === 'L') return { cell, reason: 'unmark' };
  }
  return forcedLight(chart, position, inspect(chart, position));
}

const historyLimit = 64;

export function restorePage(chart, saved) {
  const valid = value => typeof value === 'string' && value.length === chart.tiles.length &&
    [...value].every((mark, i) => mark === '.' || (chart.tiles[i] === '.' && (mark === 'x' || mark === 'L')));
  const intact = valid(saved?.position);
  const position = intact ? saved.position : chart.empty;
  const history = intact && Array.isArray(saved.history) ? saved.history.slice(-historyLimit).filter(valid) : [];
  return { position, history, cleared: saved?.cleared === true || inspect(chart, position).won };
}

export function restoreProgress(raw) {
  const pages = {};
  for (const chart of charts) {
    pages[chart.id] = restorePage(chart, raw?.pages?.[chart.id]);
  }
  const current = charts.find(chart => chart.id === raw?.current) || charts[0];
  return { current: current.id, pages };
}

export function recordPosition(chart, page, next) {
  if (page.position === next) return;
  page.history.push(page.position);
  if (page.history.length > historyLimit) page.history.shift();
  page.position = next;
  if (inspect(chart, next).won) page.cleared = true;
}
