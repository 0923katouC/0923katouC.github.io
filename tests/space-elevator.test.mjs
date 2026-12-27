import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import {
  D,
  H0,
  SHOW,
  T,
  V,
  display,
  drives,
  screen,
  state,
} from '../projects/pond/space-elevator/flight.mjs';

const close = (a, b, error = 1e-6) => assert.ok(Math.abs(a - b) < error, `${a} vs ${b}`);

test('The two playback clocks agree on every frame and time ramp', () => {
  for (const [s, t, rate] of [
    [0, 0, 1],
    [180, 180, 1],
    [240, 690, 16],
    [420, 3570, 16],
    [480, 4080, 1],
    [600, 4200, 1],
  ]) {
    assert.deepEqual(screen(s), { t, rate });
  }
  for (let i = 0; i <= SHOW * 30; i++) {
    const s = i / 30,
      { t, rate } = screen(s);
    close(display(t), s);
    assert.ok(rate >= 1 && rate <= 16);
  }
});

test('The 35,786 km ascent includes a short launch, 20 minutes of cruise and a stopped arrival', () => {
  assert.equal(state(0).v, 0);
  close(state(2).n, 10, 0.001);
  close(state(4).v, 176.605, 0.001);
  close(state(180).alt, 100057.469, 0.001);
  close(V, 13681.023, 0.001);
  let previous = state(0),
    nearPeak = 0,
    integral = 0;
  for (let j = 1; j <= T * 10; j++) {
    const q = state(j / 10);
    assert.ok(q.v >= 0 && q.h >= previous.h && q.n <= 10);
    if (q.n > 9) nearPeak++;
    if (q.t >= 1500 && q.t <= 2700) {
      close(q.v, V);
      close(q.a, 0);
    }
    integral += (q.v + previous.v) / 20;
    previous = q;
  }
  assert.ok(nearPeak > 0 && nearPeak < 10);
  close(integral, D, 0.01);
  close(state(4080).rem, 600);
  assert.equal(previous.alt, H0 + 35786000);
  assert.equal(previous.v, 0);
  for (const key of ['dock', 'capture', 'locks', 'bridge']) {
    assert.equal(drives(0)[key], 0);
    assert.equal(drives(T)[key], 1);
  }
});

test('The public flight CSV uses the same physical and presentation time as the player', async () => {
  const file = new URL('../projects/pond/space-elevator/curves/flight.csv', import.meta.url);
  const data = (await readFile(file, 'utf8')).trim().split(/\r?\n/).slice(1);
  assert.ok(data.length >= T + 1);
  for (const row of data) {
    const [t, s, rate, h, alt, rem, v, a, radial, east, n] = row.split(',').map(Number);
    const q = state(t);
    close(s, display(t));
    close(rate, screen(display(t)).rate);
    for (const [key, value] of Object.entries({ h, alt, rem, v, a, radial, east, n })) close(value, q[key]);
  }
});
