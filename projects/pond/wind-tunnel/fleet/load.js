import { catalogue, lookup } from './catalogue.js';
export function carFromURL() {
  return lookup(new URL(location.href).searchParams.get('car')) || catalogue[0];
}
export function linkCar(car) {
  const url = new URL(location.href);
  if (car === catalogue[0]) url.searchParams.delete('car');
  else url.searchParams.set('car', car.id);
  if (url.href !== location.href) history.replaceState(null, '', url);
}
export async function loadRaceCar(info, stillSelected = () => true) {
  const standard = info.id === 'sf26';
  const ao = new URL(standard ? '../occlusion.bin' : './ao/' + info.id + '.bin', import.meta.url);
  // The only per-car payload is vertex shading. Geometry and paint are generated locally.
  const visibility = fetch(ao)
    .then((response) => (response.ok ? response.arrayBuffer() : null))
    .then((buf) => buf && new Uint8Array(buf))
    .catch(() => null);
  const [module, bytes] = await Promise.all([
    standard ? import('../sf26.js') : import('./build.js'),
    visibility,
  ]);
  // If the user has changed cars again, do not allocate a superseded mesh.
  if (!stillSelected()) return null;
  const model = standard ? module.buildSF26(bytes) : module.assemble(info, bytes);
  model.info = info;
  return model;
}
