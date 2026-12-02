import test from 'node:test';
import assert from 'node:assert/strict';
import { charts, getHint, inspect, makeChart, recordPosition, restoreProgress, solveLogically, toggle } from '../projects/games/fog-harbor/model.mjs';

// Independently enumerate one light or none per horizontal stretch, rejecting
// reused vertical stretches. This verifier does not use the game's ray tracer,
// victory check, or hint rules.
function enumerateLayouts({ tiles, size }) {
  function stretches(vertical) {
    const runs = [];
    for (let line = 0; line < size; line++) {
      let run = [];
      for (let offset = 0; offset < size; offset++) {
        const cell = vertical ? offset * size + line : line * size + offset;
        if (tiles[cell] === '.') run.push(cell);
        else if (run.length) { runs.push(run); run = []; }
      }
      if (run.length) runs.push(run);
    }
    return runs;
  }
  const rows = stretches(false);
  const columns = stretches(true);
  const rowAt = [], columnAt = [];
  rows.forEach((run, r) => run.forEach(cell => { rowAt[cell] = r; }));
  columns.forEach((run, c) => run.forEach(cell => { columnAt[cell] = c; }));
  const reefs = Array.from(tiles, (tile, cell) => {
    if (!/^\d$/.test(tile)) return null;
    const neighbors = [cell - size, cell + size];
    if (cell % size > 0) neighbors.push(cell - 1);
    if (cell % size < size - 1) neighbors.push(cell + 1);
    return { number: Number(tile), water: neighbors.filter(i => tiles[i] === '.') };
  }).filter(Boolean);
  const solutions = [];
  const lamps = new Set(), usedRows = new Set(), usedColumns = new Set();
  function visit(row) {
    for (const { number, water } of reefs) {
      const present = water.filter(cell => lamps.has(cell)).length;
      const available = water.filter(cell => rowAt[cell] >= row && !usedColumns.has(columnAt[cell])).length;
      if (present > number || present + available < number) return;
    }
    if (row === rows.length) {
      if (rows.flat().every(cell => usedRows.has(rowAt[cell]) || usedColumns.has(columnAt[cell]))) {
        solutions.push(Array.from(tiles, (_, cell) => lamps.has(cell) ? 'L' : '.').join(''));
      }
      return;
    }
    visit(row + 1);
    for (const cell of rows[row]) {
      const col = columnAt[cell];
      if (usedColumns.has(col)) continue;
      usedRows.add(row);
      usedColumns.add(col);
      lamps.add(cell);
      visit(row + 1);
      lamps.delete(cell);
      usedColumns.delete(col);
      usedRows.delete(row);
    }
  }
  visit(0);
  return solutions;
}

for (const chart of charts) {
  test(chart.en + ' has exactly one legal layout and each hint reaches it', () => {
    const solutions = enumerateLayouts(chart);
    assert.equal(solutions.length, 1);
    assert.equal(solveLogically(chart), solutions[0]);
    let position = chart.empty;
    while (!inspect(chart, position).won) {
      const step = getHint(chart, position, solutions[0]);
      assert.ok(step && ['reef', 'ray'].includes(step.reason));
      assert.equal(position[step.cell], '.');
      assert.equal(solutions[0][step.cell], 'L');
      position = toggle(chart, position, step.cell, 'L');
    }
    assert.equal(position, solutions[0]);
    assert.equal(getHint(chart, position, solutions[0]), null);
  });
}

test('reefs cut sightlines, crossing beams are valid, and facing lights clash', () => {
  const chart = makeChart(['.#.', '...', '...']);
  let position = toggle(chart, chart.empty, 0, 'L');
  position = toggle(chart, position, 5, 'L');
  position = toggle(chart, position, 3, 'x');
  const state = inspect(chart, position);
  assert.deepEqual([...state.lit].sort(), [0, 2, 3, 4, 5, 6, 8]);
  assert.equal(state.clashes.size, 0);
  assert.ok(state.across.has(3) && state.down.has(3));
  position = toggle(chart, position, 2, 'L');
  assert.deepEqual([...inspect(chart, position).clashes].sort(), [2, 5]);
  assert.equal(toggle(chart, position, 1, 'L'), position);
});

test('a fully lit chart still requires the exact number next to each reef', () => {
  for (const [number, lamps] of [['1', [1, 2]], ['2', [3]]]) {
    const chart = makeChart([number + '.', '..']);
    const position = lamps.reduce((p, i) => toggle(chart, p, i, 'L'), chart.empty);
    const state = inspect(chart, position);
    assert.equal(state.lit.size, chart.water.length);
    assert.equal(state.clashes.size, 0);
    assert.equal(state.won, false);
    assert.equal(state.unmet[0].cell, 0);
  }
});

test('hints identify misplaced lights and pencil marks without changing the board', () => {
  const chart = charts[0], solution = solveLogically(chart);
  const good = chart.water.find(i => solution[i] === 'L');
  const bad = chart.water.find(i => solution[i] !== 'L');
  assert.deepEqual(getHint(chart, toggle(chart, chart.empty, good, 'x'), solution), { cell: good, reason: 'unmark' });
  assert.deepEqual(getHint(chart, toggle(chart, chart.empty, bad, 'L'), solution), { cell: bad, reason: 'remove' });
});

test('each chart restores its own layout, undo and completion; damaged saves recover locally', () => {
  const [first, second] = charts;
  const progress = restoreProgress(null);
  const page = progress.pages[first.id];
  recordPosition(first, page, solveLogically(first));
  recordPosition(first, page, first.empty);
  progress.current = second.id;
  progress.pages[second.id].position = 'broken';
  const restored = restoreProgress(JSON.parse(JSON.stringify(progress)));
  assert.equal(restored.current, second.id);
  assert.equal(restored.pages[first.id].cleared, true);
  assert.equal(restored.pages[first.id].position, first.empty);
  assert.equal(restored.pages[first.id].history.pop(), solveLogically(first));
  assert.equal(restored.pages[second.id].position, second.empty);
  assert.equal(restoreProgress({ current: 'missing' }).current, first.id);
});
