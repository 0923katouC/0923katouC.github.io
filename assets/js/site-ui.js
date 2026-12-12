(() => {
  const page = document.querySelector('body.ui-page');
  const header = page?.querySelector('.site-header');
  if (!header) return;

  if (page.classList.contains('project-shell')) {
    document.documentElement.style.backgroundColor = getComputedStyle(page).backgroundColor;
  }

  // Fixed navigation reserves exactly its own height, including a wrapped row
  // or a change in text size. Scrolling never resizes the bar or the content.
  let height = 0;
  const measureHeader = () => {
    const next = header.getBoundingClientRect().height;
    if (Math.abs(next - height) < 0.5) return;
    height = next;
    page.style.setProperty('--ui-header-space', height.toFixed(2) + 'px');
  };
  if ('ResizeObserver' in window) {
    new ResizeObserver(measureHeader).observe(header);
  } else {
    window.addEventListener('resize', measureHeader);
    document.fonts?.ready.then(measureHeader);
  }
  window.addEventListener('pageshow', measureHeader);
  measureHeader();
})();
