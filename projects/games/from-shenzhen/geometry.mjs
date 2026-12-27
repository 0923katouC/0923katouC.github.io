import * as T from '../rooftop-reunion/vendor/three.module.min.js';
export function geometry(data) {
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(data.positions,3));
  g.setAttribute('color',new T.BufferAttribute(data.colors,3,true));
  g.computeBoundingSphere();
  return g;
}
