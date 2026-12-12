(() => {
  'use strict';
  const page = document.querySelector('body.ui-page');
  if (!page || document.documentElement.classList.contains('motion-settled')) return;

  // CSS owns the first paint. Only cards still below the fold need a later
  // entrance, so a deferred script can arrive at any point without a flash.
  const selector = 'main :is(.entry-panel,.section-card,.topic-card,.play-card,.experiment-card,.archive-block,.placeholder-block,.gate-card,.portal-card,.academic-overview,.pub)';
  const cards = [...page.querySelectorAll(selector)];
  if (!cards.length) return;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const pending = new Set(cards);
  let observer;
  const settlePage = () => {
    observer?.disconnect();
    pending.clear();
    page.classList.add('motion-settled');
  };
  const navigation = window.performance?.getEntriesByType?.('navigation')[0];
  if (motion.matches || navigation?.type === 'back_forward') {
    settlePage();
    return;
  }

  const settleCard = card => {
    observer?.unobserve(card);
    pending.delete(card);
    card.classList.add('motion-settled');
    card.classList.remove('motion-waiting');
  };
  const settleTarget = event => {
    const card = event.target.closest?.(selector);
    if (card) settleCard(card);
  };
  page.addEventListener('focusin', settleTarget);
  page.addEventListener('pointerdown', settleTarget, { passive:true });

  // Observe in a batch rather than measuring each card on the critical path.
  // Ignore queued callbacks after focus, pagehide or a preference change.
  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const card = entry.target;
        if (!pending.has(card)) continue;
        if (card.matches(':focus-within,:active') || entry.boundingClientRect.bottom <= 0) {
          settleCard(card);
        } else if (!entry.isIntersecting) {
          card.classList.add('motion-waiting');
        } else {
          observer.unobserve(card);
          pending.delete(card);
          card.classList.replace('motion-waiting', 'motion-scrolled');
        }
      }
    }, { rootMargin:'0px 0px 64px 0px' });
    for (const card of cards) observer.observe(card);
  }

  // When leaving a visible tab, finish only the animations it was showing.
  // Keep the observer alive for unread cards. An initially hidden tab can
  // instead start its first paint when it is shown.
  if (document.hidden) page.classList.add('motion-paused');
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      page.classList.remove('motion-paused');
    } else {
      page.classList.add('motion-paused');
      for (const card of cards) {
        if (!observer || !pending.has(card)) settleCard(card);
      }
    }
  });
  motion.addEventListener('change', settlePage);
  window.addEventListener('pagehide', settlePage);
})();
