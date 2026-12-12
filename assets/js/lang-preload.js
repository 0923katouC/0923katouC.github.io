(() => {
  if (window.performance?.getEntriesByType?.('navigation')[0]?.type === 'back_forward') {
    document.documentElement.classList.add('motion-settled');
  }
  if (document.documentElement.dataset.langReady) return;
  try {
    if (localStorage.getItem('site-lang') === 'en') {
      document.documentElement.dataset.lang = 'en';
      document.documentElement.lang = 'en';
    }
  } catch {
    // Storage access may be restricted; main.js handles fallback safely.
  }
})();
