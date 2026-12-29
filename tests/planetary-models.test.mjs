import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import {
  SUMMIT,
  ENGINE_X,
  PEAK_X,
  EARTH_RADIUS,
  dimensions,
  runProgram,
} from '../projects/toys/planetary-engine/scale.mjs';

const base = new URL('../projects/toys/', import.meta.url);
const text = (file) => readFile(new URL(file, base), 'utf8');
const pages = ['planetary-engine', 'elevator-cabin', 'gabon-terminal', 'navigator', 'ark', 'counterweight'];
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, `${a} vs ${b}`);

test('The toy catalogue, model selector and sitemap link to the six individual viewers', async () => {
  const toys = await text('index.html'),
    list = await text('3d-models/index.html'),
    map = await text('../../sitemap.xml');
  assert(toys.includes('href="/projects/toys/3d-models/" data-play-card'));
  assert(list.includes('class="back-link project-back" href="/projects/toys/"'));
  assert(map.includes('/projects/toys/3d-models/</loc>'));
  for (const [index, slug] of pages.entries()) {
    const path = '/projects/toys/' + slug + '/';
    assert(!toys.includes('href="' + path + '" data-play-card'));
    assert(list.includes('href="' + path + '" data-play-card'));
    assert(map.includes(path + '</loc>'));
    const source = await text(slug + '/index.html');
    assert(source.includes('data-page="' + index + '" aria-current="page"'));
    assert(source.includes('class="back-link project-back shelf-back" href="/projects/toys/3d-models/"'));
    assert(source.includes('href="/projects/pond/space-elevator/"'));
    for (let model of pages) assert(source.includes('href="/projects/toys/' + model + '/"'));
    for (const asset of ['cover.webp', 'main.js', 'view.css'])
      assert((await stat(new URL(slug + '/' + asset, base))).size > 0);
  }
});

test('Both physical variants share the Everest datum without including the exhaust', () => {
  const drive = dimensions('drive'),
    steer = dimensions('steer');
  assert.equal(SUMMIT, 8848.86);
  near(drive.height, 11000);
  near(drive.diameter, 30000);
  near(drive.gap, 2151.14);
  near(steer.height, 8614);
  near(steer.diameter, 32570);
  near(steer.emitter, 10303);
  near(steer.gap, -234.86);
  for (const d of [drive, steer]) {
    near(30000 * d.x, d.diameter);
    near(11000 * d.y, d.height);
    assert(PEAK_X - ENGINE_X > d.diameter / 2 + EARTH_RADIUS);
  }
});

test('The height grid has the surveyed summit at its centre with no taller neighbours', async () => {
  const grid = await readFile(new URL('planetary-engine/everest.bin', base));
  const info = JSON.parse(await text('planetary-engine/dem.json'));
  const count = info.samples_per_side;
  assert.equal(grid.length, count * count * 2);
  assert.equal((count - 1) * info.step_m, 2 * EARTH_RADIUS);
  assert.equal(info.summit_m, SUMMIT);
  let top = -1,
    cell = -1;
  for (let i = 0; i < count * count; i++) {
    const m = 4000 + 0.1 * grid.readUInt16LE(i * 2);
    if (m > top) {
      top = m;
      cell = i;
    }
  }
  assert.equal(cell, (count * count - 1) / 2);
  assert(Math.abs(top - SUMMIT) <= 0.05);
});

test('The mechanical demonstration returns to idle after 36 seconds', () => {
  for (let i = 0; i <= 360; i++) {
    const q = runProgram(i / 10);
    assert(q.power <= q.flaps + 1e-7);
    assert(Object.values(q).every((v) => v >= 0 && v <= 1));
  }
  for (let t of [0, 36]) assert.equal(runProgram(t).power, 0);
  assert.equal(runProgram(19).power, 1);
});
