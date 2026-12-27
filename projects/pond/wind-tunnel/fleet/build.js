import { batch, group } from '../geometry.js';
import { shade } from './lighting.js';
import { blueprint } from './sections.js';
import { colours } from './graphics.js';
import { wheels } from './wheels.js';
import { tub } from './monocoque.js';
import { driverCell } from './driver-cell.js';
import { engineCover } from './cowl.js';
import { sidepods } from './pontoons.js';
import { forewing, rearwing } from './airfoils.js';
import { underside } from './floor.js';
export function assemble(carInfo, baked) {
  const d = blueprint(carInfo),
    M = colours(d);
  const car = group(null, d.name + ' | No. ' + d.number + ' · ' + d.year);
  tub(car, M, d);
  sidepods(car, M, d);
  engineCover(car, M, d);
  driverCell(car, M, d);
  const rotating = wheels(car, M, d);
  underside(car, M, d);
  forewing(car, M, d);
  const pivots = rearwing(car, M, d);
  batch(car);
  if (baked) shade(car, baked);
  return { car, pivots, wheels: rotating, materials: M, info: carInfo };
}
