// Optional comparison at the same metre scale as the terminal. Keep the film's
// local test installation separate and load the production booster only on request.
import { T, drive, pose } from '../planetary-engine/base.js';
import { ENGINE_X, dimensions } from '../planetary-engine/scale.mjs';
import { foundation } from '../planetary-engine/foundation.js';
import { trusses, feed } from '../planetary-engine/truss.js';
import { chamber, nozzleAssembly } from '../planetary-engine/reactor.js';
import { flame } from '../planetary-engine/light.js';

export function install(scene) {
  const holder = new T.Group();
  holder.name = 'Gabon-scale comparison';
  const mechanical = { power: 0.43, flaps: 0.49, split: 0, spin: 0, time: 0, motion: 7, type: 'drive' };
  foundation();
  trusses();
  feed();
  chamber();
  nozzleAssembly();
  pose(mechanical);
  holder.position.set(17650 - ENGINE_X, 0, -8960);
  holder.add(drive);
  const light = flame(holder);
  light(mechanical, dimensions('drive'), true);
  for (const e of holder.children) if (e !== drive) e.userData.noAO = true;
  scene.add(holder);
  return holder;
}
