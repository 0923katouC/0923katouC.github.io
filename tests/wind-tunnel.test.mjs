import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { Worker } from 'node:worker_threads';
import { once } from 'node:events';

const lab = new URL('../projects/pond/wind-tunnel/', import.meta.url);

test('Pond 006 is linked and the launch image has a WebP header', async () => {
  const catalogue = await readFile(new URL('../index.html', lab), 'utf8');
  const sitemap = await readFile(new URL('../../../sitemap.xml', lab), 'utf8');
  assert.ok(catalogue.includes('href="/projects/pond/wind-tunnel/"'));
  assert.ok(sitemap.includes('/projects/pond/wind-tunnel/</loc>'));
  const cover = await readFile(new URL('cover.webp', lab));
  assert.equal(cover.toString('ascii', 8, 12), 'WEBP');
});

test('The flow worker follows the imported obstacle and responds to yaw', async t => {
  // Use the same worker entry point and transferable arrays as the browser.
  const source = await readFile(new URL('solver.js', lab), 'utf8');
  const worker = new Worker(`
    const { parentPort } = require('node:worker_threads');
    const self = {};
    const postMessage = (message, buffers) => parentPort.postMessage(message, buffers);
    ${source}
    parentPort.on('message', data => self.onmessage({ data }));
  `, { eval: true });
  t.after(() => worker.terminate());
  async function send(message) {
    const next = once(worker, 'message');
    worker.postMessage({ ...message, version: 1 });
    const [result] = await next;
    assert.notEqual(result.type, 'error', result.message);
    return result;
  }

  // A rectangular block resting on the tunnel floor.
  const pos = new Float32Array([
    1, 0, -.5, 2, 0, -.5, 2, 1, -.5, 1, 1, -.5,
    1, 0, .5, 2, 0, .5, 2, 1, .5, 1, 1, .5,
  ]);
  const idx = new Uint16Array([
    0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6,
    0, 3, 7, 0, 7, 4, 1, 5, 6, 1, 6, 2,
    0, 4, 5, 0, 5, 1, 2, 6, 7, 2, 7, 3,
  ]);
  const ready = await send({
    type: 'init', meshes: [{ pos, idx }],
    shape: { sf: false, height: 1, width: 1, maxX: 2 },
  });
  assert.equal(ready.type, 'ready');
  for (const yaw of [-12, 0, 12]) {
    const { values, starts, stats } = await send({ type: 'paths', mode: 'lines', yaw });
    assert.ok(stats.solids > 0 && stats.count > 0);
    assert.equal(starts[stats.count] * 6, values.length);
    let downstream = 0;
    for (let i = 0; i < values.length; i += 6) {
      const x = values[i], y = values[i + 1], z = values[i + 2];
      assert.ok(Number.isFinite(x + y + z + values[i + 3] + values[i + 4]));
      assert.ok(!(x > 1 && x < 2 && y < 1 && Math.abs(z) < .5));
      if (x > 3) downstream++;
    }
    assert.ok(downstream > 0);
    const slope = (values[8] - values[2]) / (values[6] - values[0]);
    assert.ok(Math.abs(slope - Math.tan(yaw * Math.PI / 180)) < 1e-5);
  }
});
