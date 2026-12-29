// Load the production assembly only when the comparison is requested.
import { install as coast } from '../planetary-engine/site.js?v=20261230pe1';
export function install(scene) {
  return coast(scene).station;
}
