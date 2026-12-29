// Assemble the same PE–01 for the inspection table and the two coastal views.
import { T, drive, layers, pose, cars, radial } from './base.js?v=20261230pe1';
import { foundation } from './foundation.js?v=20261230pe1';
import { trusses, feed } from './truss.js?v=20261230pe1';
import { chamber, nozzleAssembly } from './reactor.js?v=20261230pe1';
import { plant } from './industry.js?v=20261230pe1';

// Pack only identical geometry *within* one inspection layer. Keep the
// kinematic parents: picking, section isolation and exploded views still work.
// In the common case only the ore trains need fresh matrices each frame.
function instanceSectors() {
  const moving = new Set(cars.map(({ o }) => o)),
    spread = new Set(radial.map(({ a }) => a));
  const update = [];
  for (const [index, layer] of layers.entries()) {
    const sets = new Map();
    layer.traverse((o) => {
      if (!o.isMesh) return;
      const id = o.geometry.uuid + o.material.uuid;
      if (!sets.has(id)) sets.set(id, []);
      sets.get(id).push(o);
    });
    for (const list of sets.values()) {
      if (list.length < 2) continue;
      const source = list[0],
        inst = new T.InstancedMesh(source.geometry, source.material, list.length);
      inst.name = source.name;
      inst.castShadow = source.castShadow;
      inst.receiveShadow = source.receiveShadow;
      inst.userData = source.userData;
      layer.add(inst);
      let key = index === 8 ? 'flaps' : null;
      const chains = list.map((obj) => {
        const path = [];
        for (let o = obj; o !== layer; o = o.parent) {
          if (moving.has(o)) key = 'motion';
          else if (!key && spread.has(o)) key = 'split';
          path.push(o);
        }
        obj.removeFromParent();
        return path;
      });
      const m = new T.Matrix4();
      function pack() {
        for (const [i, path] of chains.entries()) {
          m.identity();
          for (const part of path) {
            part.updateMatrix();
            m.premultiply(part.matrix);
          }
          inst.setMatrixAt(i, m);
        }
        inst.instanceMatrix.needsUpdate = true;
        inst.computeBoundingSphere();
        inst.computeBoundingBox();
      }
      if (!key) pack();
      else {
        inst.instanceMatrix.setUsage(T.DynamicDrawUsage);
        update.push({ key, pack });
      }
    }
  }
  let last = {};
  return (q) => {
    for (const { key, pack } of update) if (last[key] !== q[key] || last.split !== q.split) pack();
    last = { split: q.split, motion: q.motion, flaps: q.flaps };
  };
}
let update;
export function build() {
  if (!update) {
    foundation();
    trusses();
    feed();
    chamber();
    nozzleAssembly();
    plant();
    update = instanceSectors();
  }
  return drive;
}
export function operate(q) {
  pose(q);
  update(q);
}
