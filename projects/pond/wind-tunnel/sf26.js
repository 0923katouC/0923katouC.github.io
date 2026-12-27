import { shade } from './fleet/lighting.js';
import { group, batch } from './geometry.js';
import { paints } from './livery.js';
import { body } from './body.js';
import { cockpit } from './cockpit.js';
import { floor, runningGear } from './running-gear.js';
import { wings } from './wings.js';

export function buildSF26(baked) {
  const car = group(null, 'SF-26 | 16 • launch study');
  const M = paints();
  floor(car, M);
  body(car, M);
  cockpit(car, M);
  const wheels = runningGear(car, M),
    pivots = wings(car, M);
  batch(car);
  if (baked) shade(car, baked);
  return { car, wheels, pivots, materials: M };
}
