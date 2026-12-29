// The flight frame points out of bay 02. Ferry, camera and weather must
// agree on this bearing even when the flight camera rebases at orbital height.
import { GABON } from '../../../toys/planetary-engine/scale.mjs?v=20261230pe1';
export const front = (-61 * Math.PI) / 180;
export const east = GABON.east * Math.cos(front) - GABON.south * Math.sin(front);
export const south = GABON.east * Math.sin(front) + GABON.south * Math.cos(front);
export const power = GABON.power;
