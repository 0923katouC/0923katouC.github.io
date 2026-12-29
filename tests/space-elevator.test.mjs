import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { plumeFlow } from '../projects/pond/space-elevator/plume-flow.mjs';
import {
  D,
  EJECT,
  coatingAt,
  MAX_THRUST,
  BOOST_END,
  HANDOFF,
  JERK,
  ROCKET,
  ACCEL,
  HOLD,
  DEPART,
  RETURN_IGNITION,
  RETURN_FULL,
  RETURN_CUTOFF,
  RETURN_HANDOFF,
  PULSES,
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
import {
  buildCoating,
  coolant,
  penetration,
  W,
  H,
  FIRST,
  LAST,
} from '../projects/pond/space-elevator/coolant.mjs';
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

test('A linear acceleration ramp clears 1 km below Mach 1, then crosses at 2 km', () => {
  assert.equal(state(0).a, 0);
  assert.equal(state(0).v, 0);
  for (let i = 0; i <= 480; i++) {
    const t = i * 0.1,
      f = state(t);
    close(f.a, JERK * t);
    close(f.v, 0.5 * JERK * t * t);
    close(f.h, (JERK * t * t * t) / 6);
    close(f.a / ACCEL, t / MAX_THRUST);
  }
  close(state(EJECT).h, 1000);
  assert.ok(state(EJECT).mach < 1 && EJECT < SONIC);
  close(state(SONIC).h, 2000);
  close(state(SONIC).mach, 1);
  assert.ok(state(SONIC - 0.001).mach < 1 && state(SONIC + 0.001).mach > 1);
  close(state(SUBSONIC, true).mach, 1);
  close(state(CLOUD_TOP).alt, 6300);
  close(state(ROCKET).h, 15000);
  assert.ok(ROCKET < MAX_THRUST);
  assert.ok(mixLevels(SONIC + 0.012)[6] > mixLevels(SONIC - 0.01)[6] + 0.4);
});

test('Station hardware is clear before three separate, velocity-changing burns', () => {
  for (let t = 0; t < DEPART; t += 0.01) {
    const f = state(t, true);
    close(f.v, 0);
    close(f.a, 0);
    close(f.distance, 0);
    close(f.power, 0);
  }
  const gear = drives(DEPART, true);
  for (const key of ['capture', 'bridge', 'locks', 'dock']) close(gear[key], 0);
  close(gear.flip, 1);
  for (let t = DEPART; t <= RETURN_HANDOFF; t += 0.125) close(drives(t, true).extension, 4.45);
  close(drives(RETURN_HANDOFF + 4, true).extension, 0);
  assert.equal(PULSES.length, 3);
  let speed = 0;
  for (const [start, end, g] of PULSES) {
    const peak = state(0.5 * (start + end), true);
    close(state(start, true).v, -speed);
    close(peak.a, -g * G);
    close(peak.power, g / 10);
    close(peak.jetLength, 54 * Math.sqrt(g / 10));
    speed += (g * G * (end - start)) / 2;
    close(state(end, true).v, -speed);
    close(state(end + 0.06, true).v, -speed);
    close(state(end + 0.06, true).power, 0);
    assert.ok(state(end + 0.06, true).distance > state(end, true).distance);
  }
  close(state(RETURN_IGNITION, true).v, -speed);
  assert.ok(RETURN_FULL < 7);
  assert.ok(state(10, true).distance >= 1000);
});

test('Rated jet power is held for 60 s on both legs; power and length follow the thrust allocation', () => {
  assert.equal(HOLD, 60);
  for (const [down, start, end, off] of [
    [false, MAX_THRUST, BOOST_END, HANDOFF],
    [true, RETURN_FULL, RETURN_CUTOFF, RETURN_HANDOFF],
  ]) {
    close(end - start, 60);
    for (let j = 0; j <= 600; j++) {
      const f = state(start + j / 10, down);
      close(f.a, down ? -ACCEL : ACCEL);
      close(f.power, 1);
      close(f.jetLength, 54);
    }
    assert.ok(state(start - 0.01, down).power < 1 && state(end + 0.01, down).power < 1);
    close(state((end + off) / 2, down).power, 0.5);
    close(state((end + off) / 2, down).jetLength, 54 / Math.sqrt(2));
    close(state(off, down).power, 0);
    for (const t of [0, 2, 4.1, 16, 30, 39, 72, 124, 1540, 2860, 3300, 3891, 4106, 4156, 4199]) {
      const f = state(t, down);
      close(f.power, Math.abs(f.jetAccel) / (10 * G));
      close(f.jetLength, (40 + 14 * f.rocket) * Math.sqrt(f.power));
      assert.equal(f.jetLength === 0, f.power === 0);
      assert.ok(Math.abs(f.jetAccel) <= Math.abs(f.a) + 1e-9);
    }
    assert.ok(state(3390, down).jetLength > state(2840, down).jetLength);
    assert.ok(state(3390, down).jetLength > state(3900, down).jetLength);
  }
  close(state(8).power, 0);
  close(state(4106, true).power, 0);
  assert.ok(state(16).jetLength < state(30).jetLength && state(30).jetLength < state(40).jetLength);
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
    if (!down) close(state(4080).rem, 600);
    else close(state(4080, true).v, -3200);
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
    assert.ok(drives(REVERSE + 30, down).power > 0);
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
      assert.equal(fields[11], q.phase[1]);
      const z = drives(t, down, q);
      close(+fields[12], 100 * q.power);
      close(+fields[13], q.jetLength);
      close(+fields[14], 100 * z.spray);
      close(+fields[15], 100 * z.evaporated);
      close(+fields[16], z.pressure);
      close(+fields[17], z.stock.liquid);
      close(+fields[18], z.stock.ice);
      for (const [key, value] of Object.entries({ h, alt, rem, v, a, radial, east, n })) close(value, q[key]);
    }
    assert.equal(last, T);
  });
}

test('The shield is supplied material, with no ice or vapour when the supply is disabled', () => {
  const sample = (t) => state(t, true);
  const empty = buildCoating(sample, 0);
  const live = buildCoating(sample);
  for (const row of empty.stats) assert.equal(row.liquid + row.ice + row.vapor + row.shed, 0);
  const pixels = new Uint8Array(4 * W * H);
  empty.at(4106, pixels);
  assert.ok(pixels.every((v) => v === 0));
  assert.equal(coatingAt(FIRST).ice, 0);
  assert.ok(coatingAt(4059).liquid > 0 && coatingAt(4059).ice > 0);
  assert.ok(coatingAt(4079).ice > coatingAt(4060).ice);
  assert.ok(coatingAt(4106).ice < coatingAt(4080).ice);
  assert.equal(coatingAt(LAST).ice, 0);
  for (const row of live.stats) {
    assert.ok(row.balance < 1e-6);
    assert.ok(row.ice >= 0 && row.liquid >= 0 && row.vapor >= 0 && row.shed >= 0);
  }
  // Seek backwards and forwards and compare the full spatially resolved state.
  const peak = new Uint8Array(pixels.length);
  live.at(4106.34, peak);
  coatingAt(4060, pixels);
  coatingAt(4128, pixels);
  coatingAt(4106.34, pixels);
  assert.deepEqual(peak, pixels);
  for (const channel of [0, 1, 2, 3]) assert.ok(pixels.some((v, i) => i % 4 === channel && v > 0));
});

test('Higher speed and denser counterflow compress the layer and turn spray back toward the cabin', () => {
  const f = state(4106, true),
    z = coolant(f);
  const fast = coolant({ ...f, v: f.v * 2 });
  close(fast.pressure, 4 * z.pressure);
  assert.ok(fast.reach < z.reach && fast.stress > z.stress);
  const thin = coolant({ ...f, alt: f.alt + 30000 });
  assert.ok(thin.pressure < z.pressure && thin.reach > z.reach);
  assert.ok(penetration(0.002, 1400, 0.001) < penetration(0.002, 1400, 0.003));
  for (const rho of [0, Number.MIN_VALUE, 1e-317, 1e-115]) close(penetration(rho, 9000), 2.35);
  for (const down of [false, true])
    for (let t = 0; t <= T; t++) {
      const { reach, pressure, stress } = coolant(state(t, down));
      assert.ok(Number.isFinite(reach + pressure + stress) && reach >= 0 && reach <= 2.35 + 1e-10);
    }
  const before = drives(4080, true),
    during = drives(4106, true),
    after = drives(4120, true);
  assert.ok(before.reach > 2 && during.reach < 0.25 && after.reach < 0.05);
  assert.ok(during.pressure > before.pressure && after.pressure > during.pressure);
  assert.ok(during.stock.vapor > before.stock.vapor && during.stock.vapor > after.stock.vapor);
});

test('The deployed grids keep supplying the shield through peak heating', () => {
  assert.equal(state(4106).heat, 0);
  assert.ok(state(4106, true).heat > 0.95);
  assert.equal(drives(4058, true).ice, 1);
  for (let t = 4057; t < 4127; t += 0.125) {
    const z = drives(t, true);
    assert.ok(z.spray > 0.3 && z.stock.ice > 0 && z.stock.liquid > 0);
    assert.ok(z.evaporated >= 0 && z.evaporated <= 1);
    close(z.stock.vapor, (z.stock.vapor + z.stock.shed) * z.evaporated);
  }
  assert.ok(drives(4106, true).vapor > 0.88);
  assert.ok(drives(4106, true).spray > drives(4074, true).spray);
  assert.equal(drives(4106, false).spray, 0);
  assert.equal(drives(4134, true).spray, 0);
  assert.equal(drives(T, true).ice, 0);
});

test('Plasma travel integrates the current relative airspeed across variable frame rates', () => {
  const sample = (t, previous, dt) => {
    const f = state(t, true);
    f.flow = plumeFlow(f, previous, dt);
    return f;
  };
  const first = sample(4106);
  for (const fps of [24, 30, 60, 120]) {
    let prev = first;
    for (let i = 1; i <= fps; i++) {
      const f = sample(4106 + i / fps, prev, 1 / fps);
      assert.ok(f.flow.metres > prev.flow.metres);
      close(f.flow.metres - prev.flow.metres, prev.h - f.h, 1e-6);
      prev = f;
    }
    close(prev.flow.metres, -state(4107, true).h);
    close(prev.flow.seconds, 4107);
  }
  const slower = sample(4115);
  const advance = (f) => sample(f.t + 1 / 60, f, 1 / 60).flow.metres - f.flow.metres;
  assert.ok(advance(first) > advance(slower) * 1.4);
});

test('Pause, speed changes and seeking do not reverse or jump the visible plume', () => {
  const start = state(4106, true);
  start.flow = plumeFlow(start);
  const frame = state(4106 + 16 / 60, true);
  frame.flow = plumeFlow(frame, start, 1 / 60);
  close(frame.flow.seconds - start.flow.seconds, 1 / 60);
  close(frame.flow.metres - start.flow.metres, (start.h - frame.h) / 16);
  assert.deepEqual(plumeFlow(frame, frame, 0), frame.flow);
  const next = state(frame.t + 1 / 60, true);
  const slow = plumeFlow(next, frame, 1 / 60);
  close(slow.metres - frame.flow.metres, frame.h - next.h);
  assert.deepEqual(plumeFlow(start, frame, 1 / 60), start.flow);
  const up = state(47, false);
  assert.deepEqual(plumeFlow(up, frame, 1 / 60), plumeFlow(up));
});

test('Phone framing keeps the rocket, brake plumes and wetted shield above the lower controls', async () => {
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
      [16, false, -30, 8],
      [39, false, -55, 8],
      [51, false, -59, 8],
      [70, false, -59, 8],
      [104, false, -59, 8],
      [401, false, -14, 25],
      [402, true, -23, 8],
      [6.2, true, -14, 58],
      [26, true, -14, 58],
      [506, true, -22, 8],
    ]) {
      const f = state(screen(s).t, down);
      const pose = viewPose(f, 'film', width / height, undefined, height);
      const camera = new PerspectiveCamera(40, width / height, 1, 200000);
      applyPose(camera, pose);
      const span = down && s < RETURN_HANDOFF ? 26 : 22;
      for (const x of [-span, span])
        for (const y of [low, high])
          for (const z of [-(span - 7), span - 7]) {
            const point = pose.origin
              .clone()
              .add(new Vector3(x, y, z))
              .project(camera);
            const margin = 0.5 * (point.y + 1) * height;
            assert.ok(margin >= 210 && margin <= height - 94, width + ' px at ' + s + ' s, margin ' + margin);
            assert.ok(Math.abs(point.x) < 0.95);
          }
    }
  }
});

test('PE–01 and its nozzle stay in frame across the coastal pass on either trip', async () => {
  const { viewPose, applyPose, views } = await import('../projects/pond/space-elevator/camera.js');
  const { east, south, front, power } = await import('../projects/pond/space-elevator/earth/origin.mjs');
  const { GABON, SIZE, TYPES } = await import('../projects/toys/planetary-engine/scale.mjs');
  const { PerspectiveCamera, Vector3 } = await import('../projects/pond/space-elevator/three.mjs');
  const physical = new Vector3(GABON.east, 0, GABON.south).applyAxisAngle(new Vector3(0, 1, 0), -front);
  close(physical.x, east);
  close(physical.z, south);
  assert.equal(power, 0.5);
  assert.equal(new Set(views.map(([, , , key]) => key)).size, views.length);
  for (const [width, height] of [
    [320, 552],
    [390, 757],
    [820, 760],
    [1060, 795],
    [1360, 770],
    [1900, 962],
  ]) {
    const camera = new PerspectiveCamera(40, width / height, 1, 240000);
    for (const [s, down, id] of [
      [34, false, 'film'],
      [543, true, 'film'],
      [120, false, 'planet'],
      [245, true, 'nozzle'],
    ]) {
      const pose = viewPose(state(screen(s).t, down), id, width / height, undefined, height);
      applyPose(camera, pose);
      const world = (x, y, z) => new Vector3(x, y - pose.anchor, z).project(camera);
      const tip = world(east, SIZE, south);
      assert.ok(Math.abs(tip.x) < 0.72 && Math.abs(tip.y) < 0.72 && tip.z < 1 && tip.z > -1);
      if (id === 'planet') assert.ok(Math.abs(world(0, 0, 0).x) < 0.9);
      const foot = id === 'planet';
      const r = foot ? TYPES.drive.diameter / 2 : 3400;
      for (let j = 0; j < 64; j++) {
        const a = (j * Math.PI) / 32;
        const p = world(east + r * Math.sin(a), foot ? 0 : SIZE, south + r * Math.cos(a));
        assert.ok(Math.abs(p.x) < 0.995 && Math.abs(p.y) < 0.8, [id, width, s, p.x, p.y].join(' '));
      }
    }
  }
});
