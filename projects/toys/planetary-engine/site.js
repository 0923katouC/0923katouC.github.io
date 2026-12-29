import { T } from './base.js?v=20261230pe1';
import { build, operate } from './build.js?v=20261230pe1';
import { ENGINE_X, GABON, dimensions } from './scale.mjs?v=20261230pe1';
import { flame } from './light.js?v=20261230pe1';

// The model includes a survey-table offset. Cancel it once, at the parent,
// so its emitter, field coils and the nearby lift all share the same datum.
export function install(parent) {
  const station = new T.Group();
  station.name = 'PE–01 · Gabon';
  station.position.set(GABON.east - ENGINE_X, 0, GABON.south);
  const drive = build();
  station.add(drive);
  const plasma = flame(station);
  for (const part of station.children) if (part !== drive) part.userData.noAO = true;
  parent.add(station);
  const size = dimensions('drive');
  const q = { power: GABON.power, flaps: 0.5, split: 0, spin: 0, time: 0, motion: 7, type: 'drive' };
  station.userData.power = q.power;
  function tick(seconds, visibility = 1) {
    q.time = seconds;
    q.motion = 7 + seconds;
    q.spin = seconds * q.power * 0.32;
    operate(q);
    plasma(q, size, true, visibility);
  }
  tick(0);
  return { station, drive, tick };
}
