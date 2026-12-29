// Shared, build-free launch surface for every exhibit.
const revision = new URL(import.meta.url).search;
const viewer = document.getElementById('viewerRoot');
const menu = document.getElementById('viewerMenu');
const active = menu.value;
menu.addEventListener('change', () => {
  const link =
    menu.value === 'flight'
      ? document.querySelector('.tour')
      : document.querySelector('.shelf-tabs a[data-page="' + menu.value + '"]');
  menu.value = active;
  if (link) location.assign(link.href);
});
menu.addEventListener('keydown', (event) => event.stopPropagation());

const backup = document.getElementById('backupView');
const errorMessage = backup.querySelector('p');
const cover = new Image();
cover.alt = document.title.split(' | ')[0] + ' · 模型预览';
function showCover() {
  if (!cover.src) {
    cover.src = './cover.webp' + revision;
    backup.prepend(cover);
  }
  backup.hidden = false;
}
function fail() {
  showCover();
  errorMessage.hidden = false;
  document.body.classList.remove('preview', 'clean');
  document.body.classList.add('failed');
  document.getElementById('previewAction')?.remove();
}
function start() {
  const beforeReady = () => {
    if (!document.body.classList.contains('ready')) fail();
  };
  window.addEventListener('error', beforeReady);
  window.addEventListener('unhandledrejection', beforeReady);
  viewer.addEventListener('webglcontextlost', fail, true);
  const observer = new MutationObserver(() => {
    if (document.body.classList.contains('failed')) fail();
    if (document.body.classList.contains('ready')) {
      document.body.classList.remove('preview');
      backup.hidden = true;
    }
    if (document.body.matches('.ready,.failed')) observer.disconnect();
  });
  observer.observe(document.body, { attributes: true, attributeFilter: ['class'] });
  import(new URL('main.js' + revision, document.baseURI).href).catch((error) => {
    console.error(error);
    fail();
  });
}
// Running a million-triangle scene on a CPU can stall the whole browser.
// Keep the catalogue and the model switcher usable before requesting a frame.
function offerLightViewer() {
  viewer.dataset.render = 'compact';
  errorMessage.hidden = true;
  document.body.classList.add('preview');
  const action = document.createElement('div');
  action.id = 'previewAction';
  const title = document.createElement('strong');
  title.textContent = document.title.split(' | ')[0];
  const help = document.createElement('p');
  help.textContent = '当前设备使用软件渲染，可按需载入轻量三维视图。';
  const load = document.createElement('button');
  load.id = 'open3D';
  load.type = 'button';
  load.textContent = '进入交互模型';
  load.addEventListener(
    'click',
    () => {
      load.disabled = true;
      load.textContent = '正在装配…';
      requestAnimationFrame(() => requestAnimationFrame(start));
    },
    { once: true }
  );
  action.append(title, help, load);
  backup.append(action);
  showCover();
}
const probe = document.createElement('canvas').getContext('webgl2');
if (!probe) fail();
else {
  const info = probe.getExtension('WEBGL_debug_renderer_info');
  const device = probe.getParameter(info?.UNMASKED_RENDERER_WEBGL || probe.RENDERER);
  const software =
    /SwiftShader|llvmpipe|softpipe|Software (?:Rasterizer|Renderer)|Microsoft Basic Render/i.test(device);
  probe.getExtension('WEBGL_lose_context')?.loseContext();
  if (software) offerLightViewer();
  else start();
}
