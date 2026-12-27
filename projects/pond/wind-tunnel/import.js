import * as T from './three.mjs';
import { GLTFLoader } from './three-addons.min.js';
import { OBJLoader } from './three-addons.min.js';
import { STLLoader } from './three-addons.min.js';
import { group, material } from './geometry.js';

// Accept self-contained files exclusively. The source is never sent to a remote service.
function validateGLB(buf) {
  const d = new DataView(buf);
  if (buf.byteLength < 24 || d.getUint32(0, true) !== 0x46546c67 || d.getUint32(4, true) !== 2)
    throw Error('需要有效的 glTF 2.0 二进制文件。');
  if (d.getUint32(8, true) > buf.byteLength || d.getUint32(16, true) !== 0x4e4f534a)
    throw Error('GLB 文件不完整。');
  let n = d.getUint32(12, true);
  if (n > buf.byteLength - 20) throw Error('GLB 的描述区不完整。');
  const json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, n)));
  for (let item of [...(json.buffers || []), ...(json.images || [])]) {
    if (item.uri && !/^data:/i.test(item.uri))
      throw Error('这个 GLB 引用了外部文件，请先将贴图和网格打包进 GLB。');
  }
  for (let ext of json.extensionsRequired || []) {
    if (/draco|meshopt|basisu/i.test(ext))
      throw Error('此 GLB 需要额外解码器，请导出未压缩的网格和 PNG 或 JPEG 贴图。');
  }
  if (json.meshes?.some((m) => m.primitives.some((p) => p.extensions?.KHR_draco_mesh_compression)))
    throw Error('暂不支持 Draco 压缩。');
}
export async function fromFile(file) {
  const ext = file.name.toLowerCase().split('.').pop();
  if (!['glb', 'obj', 'stl'].includes(ext)) throw Error('请选择单个 GLB、OBJ 或 STL 模型。');
  if (file.size > 180 * 1024 * 1024) throw Error('文件较大，请将模型精简到 180 MB 以内。');
  if (file.size < 4) throw Error('这个文件没有有效模型。');
  const b = await file.arrayBuffer();
  let model;
  let mat = material('Test article | satin aluminium', 0xb9cbd9, 0.38, 0.34, { side: T.DoubleSide });
  if (ext === 'glb') {
    validateGLB(b);
    const manager = new T.LoadingManager();
    manager.setURLModifier((url) => {
      if (!/^(data:|blob:)/.test(url)) throw Error('只支持内嵌模型资源。');
      return url;
    });
    const data = await new GLTFLoader(manager).parseAsync(b, '');
    model = data.scene;
    // Preserve mesh materials, but keep the experiment's camera and illumination.
    let remove = [];
    model.traverse((o) => {
      if (o.isLight || o.isCamera || o.isLine || o.isPoints) remove.push(o);
    });
    remove.forEach((o) => o.removeFromParent());
    mat.dispose();
  } else if (ext === 'obj') {
    model = new OBJLoader().parse(new TextDecoder().decode(b));
    model.traverse((o) => {
      if (o.isLine || o.isPoints) o.visible = false;
      if (o.isMesh) {
        for (let x of [].concat(o.material)) x?.dispose();
        o.material = mat;
      }
    });
  } else {
    if (
      b.byteLength >= 84 &&
      new DataView(b).getUint32(80, true) > 2200000 &&
      !/^\s*solid/i.test(new TextDecoder().decode(b.slice(0, 100)))
    )
      throw Error('请把 STL 精简至 220 万个三角面以内。');
    const g = new STLLoader().parse(b);
    g.computeVertexNormals();
    model = new T.Mesh(g, mat);
  }
  const root = group(null, 'Imported geometry'),
    pivot = group(root, 'Orientation');
  pivot.add(model);
  let faces = 0,
    draws = 0;
  root.traverseVisible((o) => {
    if (o.isMesh) {
      const g = o.geometry;
      if (!g.getAttribute('position')) return;
      if (!g.getAttribute('normal')) g.computeVertexNormals();
      o.castShadow = o.receiveShadow = true;
      const cnt = (g.index?.count ?? g.attributes.position.count) * (o.isInstancedMesh ? o.count : 1);
      faces += cnt / 3;
      draws++;
    }
  });
  if (faces < 1 || faces > 2200000 || draws > 12000) {
    disposeModel(root);
    throw Error(
      faces > 0 ? '网格过于密集，请先合并部件并精简到 220 万个三角面以内。' : '文件里没有三角网格。'
    );
  }
  let original = new T.Box3().setFromObject(root, true).getSize(new T.Vector3());
  if (original.z > original.x * 1.08) pivot.rotation.y = -Math.PI / 2;
  return {
    root,
    pivot,
    initial: pivot.quaternion.clone(),
    faces,
    name: file.name.slice(0, -ext.length - 1) || '模型',
    ext,
  };
}
export function orient(loaded, axis) {
  const { root, pivot } = loaded;
  if (axis === 'reset') pivot.quaternion.copy(loaded.initial);
  if (axis === 'y' || axis === 'x')
    pivot.rotateOnWorldAxis(axis === 'y' ? new T.Vector3(0, 1, 0) : new T.Vector3(1, 0, 0), Math.PI * 0.5);
  root.scale.setScalar(1);
  root.position.set(0, 0, 0);
  root.updateMatrixWorld(true);
  const bb = new T.Box3().setFromObject(root, true),
    size = bb.getSize(new T.Vector3()),
    centre = bb.getCenter(new T.Vector3());
  if (
    !Number.isFinite(size.x + size.y + size.z) ||
    !Number.isFinite(centre.x + centre.y + centre.z) ||
    size.length() <= 1e-12
  )
    throw Error('模型的坐标或尺寸无效。');
  const s = 1 / Math.max(size.x / 5.29, size.y / 1.91, size.z / 2.82);
  root.scale.setScalar(s);
  root.position.set(1.45 - s * centre.x, 0.002 - bb.min.y * s, -s * centre.z);
  root.updateMatrixWorld(true);
  return {
    length: size.x * s,
    width: size.z * s,
    height: size.y * s,
    maxX: 1.45 + size.x * s * 0.5,
  };
}
export function disposeModel(root) {
  const entries = new Set();
  root.traverse((o) => {
    if (o.geometry) entries.add(o.geometry);
    for (let m of [].concat(o.material || [])) {
      entries.add(m);
      for (let a of Object.values(m)) if (a?.isTexture) entries.add(a);
    }
  });
  const images = new Set();
  for (let item of entries) {
    if (item.isTexture && item.image?.close) images.add(item.image);
    item.dispose();
  }
  for (const image of images) image.close();
}
