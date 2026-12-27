import * as T from '../three.mjs';

// Short-range ambient visibility baked on this specific vertex ordering, at the
// reference wing position. Skip it if the mesh has subsequently been remodelled.
export function shade(car, baked) {
  let meshList = [],
    count = 0;
  car.traverse((o) => {
    if (o.isMesh) {
      meshList.push(o);
      count += o.geometry.attributes.position.count;
    }
  });
  const visibility = new Uint8Array(count);
  let k = 0,
    value = 128;
  for (const x of baked) {
    if (x < 128) {
      value = Math.round((x * 255) / 127);
      visibility[k++] = value;
    } else {
      let end = k + x - 127;
      visibility.fill(value, k, end);
      k = end;
    }
  }
  if (k !== count) return;
  k = 0;
  for (const o of meshList) {
    const n = o.geometry.attributes.position.count,
      a = new Uint8Array(n * 3);
    for (let i = 0; i < n; i++) {
      const q = visibility[k++];
      a[3 * i] = a[3 * i + 1] = a[3 * i + 2] = q;
    }
    o.geometry.setAttribute('color', new T.BufferAttribute(a, 3, true));
    o.material.vertexColors = true;
    o.material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <aomap_fragment>',
        `
        #include <aomap_fragment>
        #ifdef USE_COLOR
          reflectedLight.indirectSpecular*=mix(.06,1.,vColor.r);
          #ifdef USE_CLEARCOAT
            clearcoatSpecularIndirect*=vColor.r;
          #endif
        #endif
      `
      );
    };
  }
}
