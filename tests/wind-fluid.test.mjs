import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Worker } from 'node:worker_threads';
import { once } from 'node:events';
import { Fluid, tunnelGrid } from '../projects/pond/wind-tunnel/fluid.mjs';
import { VelocityField } from '../projects/pond/wind-tunnel/field.mjs';
import { Smoke } from '../projects/pond/wind-tunnel/streaks.mjs';

const entry = new URL('../projects/pond/wind-tunnel/solver.js', import.meta.url);
const index = (g, x, y, z) =>
  Math.floor((x - g.origin) / g.h) +
  (Math.floor(y / g.h) + 1) * g.plane +
  Math.floor(z / g.h + g.nz / 2) * g.nx;
const shape = { length: 1, height: 1, width: 1, maxX: 2 };
function cube() {
  return {
    pos: new Float32Array([
      1, 0, -0.5, 2, 0, -0.5, 2, 1, -0.5, 1, 1, -0.5, 1, 0, 0.5, 2, 0, 0.5, 2, 1, 0.5, 1, 1, 0.5,
    ]),
    idx: new Uint16Array([
      0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6, 0, 3, 7, 0, 7, 4, 1, 5, 6, 1, 6, 2, 0, 4, 5, 0, 5, 1, 2, 6, 7, 2, 7,
      3,
    ]),
  };
}
function obstacle() {
  const g = tunnelGrid(true);
  for (let x = 1; x < 2; x += 0.06)
    for (let y = 0; y < 1; y += 0.06) for (let z = -0.47; z < 0.5; z += 0.06) g.solid[index(g, x, y, z)] = 1;
  return new Fluid(g);
}

test('A uniform empty tunnel stays uniform, including the moving belt; zero wind comes to rest', () => {
  const f = new Fluid(tunnelGrid(true));
  f.setInlet(216, 0);
  for (let j = 0; j < 12; j++) f.step();
  const i = index(f, 1, 0.02, 0.07);
  assert.ok(Math.abs(f.u[i] - 60) < 1e-4);
  assert.equal(f.v[i], 0);
  assert.equal(f.w[i], 0);
  assert.ok(f.residual() < 1e-6);
  f.setInlet(0, 18);
  assert.equal(f.step(), 0);
  for (const a of [f.u, f.v, f.w]) assert.ok(a.every((v) => v === 0));
});

test('Projection reduces divergence; walls are impermeable; a wake develops without a car-specific rig', () => {
  const f = obstacle();
  f.setInlet(220, 0);
  const point = index(f, 2.4, 0.45, 0);
  const early = f.u[point];
  f.u[index(f, 4, 1, 0.4)] += 45;
  const before = f.residual();
  f.project(15);
  assert.ok(f.residual() < before * 0.45);
  for (let j = 0; j < 55; j++) {
    const limit = f.h / f.peak;
    const dt = f.step();
    assert.ok(dt > 0 && dt <= limit);
  }
  assert.ok(f.u[point] < 0 && early > 0, 'A separated flow must be able to reverse');
  assert.ok(f.u[index(f, 3, 0.5, 0)] < 0.55 * f.inlet);
  assert.ok(f.u[index(f, 3, 2.13, 1.7)] > 0.85 * f.inlet);
  assert.ok(f.residual() < 0.005);
  for (let i = 0; i < f.n; i++)
    if (f.solid[i]) {
      assert.ok(f.u[i] === 0 && f.u[i - 1] === 0);
      assert.ok(f.v[i] === 0 && f.v[i - f.plane] === 0);
      assert.ok(f.w[i] === 0 && f.w[i - f.nx] === 0);
    }
});

test('All cross-sections conserve volume flux for straight and yawed flow', () => {
  const f = obstacle();
  for (const [speed, yaw] of [
    [5, -18],
    [220, 0],
    [360, 18],
  ]) {
    f.setInlet(speed, yaw);
    const inlet = (f.ny - 2) * (f.nz - 2) * f.xWind;
    for (let n = 0; n < 30; n++) {
      f.step();
      if (n % 5 !== 4) continue;
      for (let x = 1; x < f.nx - 1; x++) {
        let flux = 0;
        for (let z = 1; z < f.nz - 1; z++)
          for (let y = 1; y < f.ny - 1; y++) flux += f.u[x + y * f.plane + z * f.nx];
        assert.ok(Math.abs(flux / inlet - 1) < 1e-6);
      }
      assert.ok(f.residual() < 0.003);
    }
  }
});

test('Worker responds to yaw and speed, transfers snapshots, and integrates smoke only through air', async (t) => {
  const worker = new Worker(
    `
    const { parentPort,workerData }=require('node:worker_threads');
    globalThis.self=globalThis;
    globalThis.postMessage=(m,b)=>parentPort.postMessage(m,b);
    import(workerData).then(()=>parentPort.on('message',data=>self.onmessage({data})));
  `,
    { eval: true, workerData: entry.href }
  );
  t.after(() => worker.terminate());
  let prev;
  async function send(fields) {
    const next = once(worker, 'message');
    const buffer = prev?.field.buffer;
    worker.postMessage(
      { type: 'advance', speed: 220, version: 11, compact: true, yaw: 0, distance: 0.16, buffer, ...fields },
      buffer ? [buffer] : []
    );
    if (buffer) assert.equal(buffer.byteLength, 0);
    const [r] = await next;
    assert.equal(r.type, 'field', r.message);
    assert.equal(r.field.length, r.nx * r.ny * r.nz * 4);
    assert.ok(r.solids > 250 && r.solids < 1100);
    assert.ok(Number.isFinite(r.peak));
    prev = r;
    return new VelocityField(r);
  }
  const g = await send({ type: 'init', real: true, meshes: [cube()], shape });
  assert.ok(g.sample(1.5, 0.5, 0)[3]);
  const before = g.time;
  const grid = await send({});
  assert.ok(grid.time > before && grid.steps > g.steps);
  const trace = [];
  for (let k = 0; k < 24; k++) {
    grid.trace(0.06 + k * 0.065, 0.05, (x, y, z, X, Y, Z, v, t0, t1) => {
      assert.ok(Number.isFinite(x + y + z + v) && t1 > t0);
      assert.equal(grid.sample(x, y, z)[3], 0);
      assert.equal(grid.sample(X, Y, Z)[3], 0);
      if (x > 2.6) trace.push(x);
    });
  }
  assert.ok(trace.length > 20);
  const focus = grid.probe([1, 0.4, 0.4]);
  assert.ok(focus.height >= 0.05 && Number.isFinite(focus.error));
  const smoke = new Smoke(grid, { density: 0.4, height: 0.47, probe: null }, shape, () => 0.382, true);
  const segments = {
    count: 0,
    join() {},
    flush() {},
    put(x, y, z, X, Y, Z) {
      assert.ok(Number.isFinite(x + y + z + X + Y + Z));
      assert.equal(grid.sample(x, y, z)[3], 0);
      assert.equal(grid.sample(X, Y, Z)[3], 0);
      this.count++;
    },
  };
  smoke.advance(grid, 0.08, segments);
  assert.ok(segments.count > 600);
  for (const yaw of [-18, 18]) {
    const tilted = await send({ yaw, speed: 360 });
    const [x, , z] = tilted.sample(-3, 1.2, 0);
    assert.ok(Math.abs(z / x - Math.tan((yaw * Math.PI) / 180)) < 0.035);
    assert.ok(tilted.reset);
    assert.ok(tilted.peak >= 100);
  }
  const calm = await send({ speed: 0 });
  assert.equal(calm.steps, 0);
  assert.equal(calm.peak, 0);
  assert.equal(calm.sample(-1, 0.4, 0.4)[0], 0);
});
