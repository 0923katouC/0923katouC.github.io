// The ambient shading is optional. A texture failure should not stop the experiment.
const shading = fetch(new URL('./occlusion.bin', import.meta.url))
  .then((response) => (response.ok ? response.arrayBuffer() : null))
  .then((bytes) => bytes && new Uint8Array(bytes))
  .catch(() => null);

try {
  const [{ start }, baked] = await Promise.all([import('./main.js'), shading]);
  start(baked);
} catch (error) {
  console.error(error);
  document.getElementById('fallback').hidden = false;
  document.getElementById('reload').onclick = () => location.reload();
}
