import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import {
  D,
  EJECT,
  SONIC,
  SUBSONIC,
  G,
  CLOUD_TOP,
  RETURN_V,
  REVERSE,
  FLIP,
  phases,
  returnPhases,
  H0,
  SHOW,
  T,
  V,
  display,
  drives,
  screen,
  state,
} from '../projects/pond/space-elevator/flight.mjs';

import { mixLevels } from '../projects/pond/space-elevator/audio.mjs';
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

test('An exact 1 km release and 60 seconds of 10 g guide acceleration include a transonic crossing', () => {
  assert.equal(state(0).v, 0);
  for (let i = 0; i <= 600; i++) {
    const t = i / 10,
      f = state(t);
    close(f.a, 10 * G);
    close(f.v, 10 * G * t);
    close(f.h, 5 * G * t * t);
    assert.ok(f.n > 10.9 && f.n < 11); // proper load includes effective gravity
  }
  assert.ok(SONIC > 3 && SONIC < EJECT && EJECT < 5);
  close(state(EJECT).h, 1000);
  close(state(SONIC).mach, 1);
  close(state(SUBSONIC, true).mach, 1);
  close(state(CLOUD_TOP).alt, 6300);
  assert.ok(state(61).a < 10 * G);
  close(state(68).a, 0);
  assert.equal(state(100).mach, null);
  assert.ok(mixLevels(SONIC + 0.012)[6] > mixLevels(SONIC - 0.01)[6] + 0.4);
});

for (const down of [false, true]) {
  const label = down ? 'Return' : 'Ascent';
  test(label + ' covers 35,786 km continuously with signed velocities and stationary endpoints', () => {
    const cruise = down ? -RETURN_V : V;
    let prev = state(0, down),
      sum = 0,
      compensation = 0;
    close(prev.h, down ? D : 0);
    for (let i = 1; i <= T * 100; i++) {
      const q = state(i / 100, down);
      if (i % 10 === 0) {
        assert.ok(q.distance >= prev.distance && q.n < 11);
        assert.ok(down ? q.v <= 0 : q.v >= 0);
        if (q.t >= 1500 && q.t <= 2700) {
          close(q.v, cruise);
          close(q.a, 0);
        }
      }
      const step = (q.v + prev.v) * 0.005 - compensation;
      const total = sum + step;
      compensation = total - sum - step;
      sum = total;
      prev = q;
    }
    close(sum, down ? -D : D, 0.001);
    close(prev.alt, H0 + (down ? 0 : D));
    assert.equal(prev.v, 0);
    assert.equal(prev.a, 0);
    close(state(down ? 120 : 4080, down).rem, 600);
    for (const [t] of down ? returnPhases : phases) {
      const a = state(t - 1e-6, down),
        b = state(t + 1e-6, down);
      assert.ok(Math.abs(b.h - a.h) < 0.03 && Math.abs(b.v - a.v) < 0.00021);
    }
  });

  test(label + ' reverses the engine cases without firing across the cabin', () => {
    for (const key of ['dock', 'capture', 'locks', 'bridge']) {
      assert.equal(drives(0, down)[key], +down);
      assert.equal(drives(T, down)[key], +!down);
    }
    close(drives(FLIP, down).flip, +down);
    close(drives((FLIP + REVERSE) / 2, down).flip, 0.5);
    close(drives(REVERSE, down).flip, +!down);
    assert.ok(drives(REVERSE + 30, down).burn > 0.9);
    for (let t = 0; t <= T; t += 0.25) {
      const z = drives(t, down);
      if (z.flip > 0 && z.flip < 1) assert.equal(z.burn, 0);
      if (z.frost > 0) assert.ok(z.ice > 0.4 && z.burn === 0);
      if (state(t, down).heat > 0.2) assert.equal(z.ice, 1);
    }
    for (const t of [0, SONIC, FLIP, 4016, 4106, 4155, T]) {
      assert.ok(mixLevels(t, down).every((x) => Number.isFinite(x) && x >= 0));
    }
  });
  test(label + ' CSV agrees with physical and playback clocks and all readouts', async () => {
    const file = new URL(
      '../projects/pond/space-elevator/curves/' + (down ? 'return' : 'flight') + '.csv',
      import.meta.url
    );
    const data = (await readFile(file, 'utf8')).trim().split(/\r?\n/).slice(1);
    assert.ok(data.length >= T + 1);
    let last = -1;
    for (const row of data) {
      const fields = row.split(',');
      const [t, s, rate, h, alt, rem, v, a, radial, east, n] = fields.map(Number);
      assert.ok(t > last);
      last = t;
      const q = state(t, down);
      close(s, display(t));
      close(rate, screen(display(t)).rate);
      assert.equal(fields.at(-1), q.phase[1]);
      for (const [key, value] of Object.entries({ h, alt, rem, v, a, radial, east, n })) close(value, q[key]);
    }
    assert.equal(last, T);
  });
}

test('Only the Earthbound car experiences the re-entry heat pulse and deploys its ice layer', () => {
  const heat = (t) => state(t, true).heat;
  assert.equal(state(4106).heat, 0);
  assert.ok(heat(4106) > 0.95 && heat(4106) > heat(4095) && heat(4106) > heat(4120));
  assert.equal(heat(4143), 0);
  assert.equal(drives(4058, true).ice, 1);
  assert.equal(drives(4080, true).frost, 1);
  assert.equal(drives(T, true).ice, 0);
});

test('Phone framing keeps the rocket, brake plumes and ablative cap above the lower controls', async () => {
  const { viewPose, applyPose } = await import('../projects/pond/space-elevator/camera.js');
  const { PerspectiveCamera, Vector3 } = await import('../projects/pond/space-elevator/three.mjs');
  // CSS viewport inside the site navigation. Cover every corner, including
  // the pair of bells nearest to the tracking camera.
  for (const [width, height] of [
    [320, 552],
    [390, 757],
    [414, 809],
  ]) {
    for (const [s, down, low, high] of [
      [6.3, false, -38, 8],
      [30, false, -55, 8],
      [51, false, -58, 8],
      [378, false, -14, 58],
      [374, true, -58, 8],
      [506, true, -22, 8],
    ]) {
      const f = state(screen(s).t, down);
      const pose = viewPose(f, 'film', width / height, undefined, height);
      const camera = new PerspectiveCamera(40, width / height, 1, 200000);
      applyPose(camera, pose);
      for (const x of [-22, 22])
        for (const y of [low, high])
          for (const z of [-15, 15]) {
            const point = pose.origin
              .clone()
              .add(new Vector3(x, y, z))
              .project(camera);
            const margin = 0.5 * (point.y + 1) * height;
            assert.ok(margin >= 210 && margin <= height - 94, width + ' px at ' + s + ' s');
            assert.ok(Math.abs(point.x) < 0.95);
          }
    }
  }
});
