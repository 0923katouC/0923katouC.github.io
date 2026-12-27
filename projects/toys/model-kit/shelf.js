// Shared, build-free launch surface for every exhibit.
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
function fail() {
  const backup = document.getElementById('backupView');
  if (!backup.hidden) return;
  const img = new Image();
  img.alt = document.title.split(' | ')[0] + ' · 模型预览';
  img.src = './cover.webp';
  backup.prepend(img);
  backup.hidden = false;
  document.body.classList.add('failed');
}
const check = document.createElement('canvas').getContext('webgl2');
if (!check) fail();
else {
  check.getExtension('WEBGL_lose_context')?.loseContext();
  const beforeReady = () => {
    if (!document.body.classList.contains('ready')) fail();
  };
  window.addEventListener('error', beforeReady);
  window.addEventListener('unhandledrejection', beforeReady);
  viewer.addEventListener('webglcontextlost', fail, true);
  const observer = new MutationObserver(() => {
    if (document.body.classList.contains('failed')) fail();
    if (document.body.matches('.ready,.failed')) observer.disconnect();
  });
  observer.observe(document.body, { attributes: true, attributeFilter: ['class'] });
  import(new URL('main.js', document.baseURI).href).catch((error) => {
    console.error(error);
    fail();
  });
}
