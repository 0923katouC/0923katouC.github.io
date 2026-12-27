import { BufferGeometry, BufferAttribute } from './three.mjs';

// All panels in a batch share a material and indexed, non-interleaved attributes.
// Offset each panel's indices by its first vertex, retaining the authored UV seams.
export function mergeGeometries(parts) {
  const geometry = new BufferGeometry();
  const vertexCount = parts.reduce((n, mesh) => n + mesh.attributes.position.count, 0);
  const indexCount = parts.reduce((n, mesh) => n + mesh.index.count, 0);
  const indices = new (vertexCount >= 65535 ? Uint32Array : Uint16Array)(indexCount);
  for (const [key, attr] of Object.entries(parts[0].attributes)) {
    const data = new attr.array.constructor(vertexCount * attr.itemSize);
    let offset = 0;
    for (const part of parts) {
      const { array } = part.attributes[key];
      data.set(array, offset);
      offset += array.length;
    }
    geometry.setAttribute(key, new BufferAttribute(data, attr.itemSize, attr.normalized));
  }
  let base = 0,
    offset = 0;
  for (const { index, attributes } of parts) {
    for (const n of index.array) indices[offset++] = base + n;
    base += attributes.position.count;
  }
  geometry.setIndex(new BufferAttribute(indices, 1));
  return geometry;
}
