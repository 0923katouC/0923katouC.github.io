import { prepare } from './resources.js?v=20261230pe1';

const viewport = document.getElementById('viewport');
const splash = document.getElementById('loading');
const status = document.getElementById('loadingStatus');
const bar = document.querySelector('.meter i');
function progress(text, part) {
  status.textContent = text;
  bar.style.width = 100 * part + '%';
}
function unavailable(text) {
  viewport.dataset.ready = 'failed';
  document.body.classList.remove('immersive', 'idle', 'vanish');
  splash.hidden = false;
  splash.style.opacity = '1';
  splash.style.pointerEvents = 'auto';
  status.textContent = text;
  document.querySelector('.meter').hidden = true;
  document.getElementById('retry').hidden = false;
}
async function start() {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2');
  if (!gl) {
    unavailable('当前浏览器未开启 WebGL 2。可直接观看速览或查看飞行曲线。');
    return;
  }
  const small =
    gl.getParameter(gl.MAX_TEXTURE_SIZE) < 8192 ||
    matchMedia('(max-width: 820px), (pointer: coarse)').matches ||
    navigator.deviceMemory <= 4 ||
    !!navigator.connection?.saveData;
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  viewport.dataset.maps = small ? 'compact' : 'full';
  progress('准备飞行', 0.06);
  const [app] = await Promise.all([import('./main.js?v=20261230pe1'), prepare(small, progress)]);
  await app.boot(progress, unavailable);
}
start().catch((error) => {
  console.error(error);
  unavailable('三维场景载入失败。请检查网络和图形加速，或直接观看速览。');
});
