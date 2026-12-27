const icons = {
  garage: '<path d="m2.5 9 9.5-6 9.5 6v11.5h-19zM6 20V10h12v10M7 14h10M7 17h10"/>',
  prev: '<path d="m15 5-7 7 7 7" stroke-width="2"/>',
  next: '<path d="m9 5 7 7-7 7" stroke-width="2"/>',
  tick: '<path d="m5 12 4.5 4.7L19 7.4" stroke-width="2.4"/>',
  plus: '<path d="M12 4v16M4 12h16"/>',
  aim: '<circle cx="12" cy="12" r="7.7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/>',
  upload: '<path d="M12 15V3m-5 5 5-5 5 5M4 14v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
  camera:
    '<path d="M4 7h3l2-3h6l2 3h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z"/><circle cx="12" cy="13" r="4"/>',
  help: '<circle cx="12" cy="12" r="9.4"/><path d="M9 9a3 3 0 1 1 4 2.83c-1 .42-1 1.1-1 1.87M12 17h.01" stroke-width="2"/>',
  full: '<path d="M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5"/>',
  shrink: '<path d="M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5"/>',
  box: '<path d="m12 2 9 5v10l-9 5-9-5V7ZM3 7l9 5 9-5m-9 5v10"/>',
  wing: '<path d="M3 16 17 9l5-1-4.5 4L5 17c-2 .7-3-.4-2-1ZM8 19h9m-4-5v5"/>',
  flat: '<path d="m3 10 12-1 7 1-5 2-13 .5c-3 0-3-2-1-2.5ZM7 18h10m-5-5.5V18"/>',
  down: '<path d="m6 9 6 6 6-6" stroke-width="2"/>',
  more: '<g fill="currentColor" stroke="none"><circle cx="4" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="20" cy="12" r="1.8"/></g>',
  wind: '<path d="M2 6h6c5 0 5-3 10-3h4M2 12h6c5 0 5-4 10-4h4M2 18h7c5 0 5 3 10 3h3M12 14c1.8-1.2 4.1-2.2 6.2-2.2a2.5 2.5 0 0 1 0 5c-2 0-4.4-1.2-6.2-2.8Z"/>',
  smoke: '<path d="M2 7c4 0 5-5 10-2s6 2 10-1M2 13c5 0 5-5 10-2s6 2 10-1M2 19c5 0 5-5 10-2s6 2 10-1"/>',
  points:
    '<g stroke-width="2.6"><path d="M3 6h.2M10 5h.2M18 7h.2M6 12h.2M14 12h.2M21 12h.2M3 18h.2M10 19h.2M18 17h.2"/></g>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3.3"/>',
  front: '<path d="M3 17h18l-2-9a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2Zm1-6h16M4 18v2m16-2v2M6 14h2m8 0h2"/>',
  wheel:
    '<circle cx="12" cy="12" r="9.6"/><circle cx="12" cy="12" r="2.6"/><path d="M3 10 10 12m4 0 7-2M12 15v6"/>',
  clean: '<path d="M3 8V4h4M3 16v4h4M21 8V4h-4m0 16h4v-4M8 12h8"/>',
  show: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 15h18M8 15v5"/>',
  hand: '<path d="M6.5 13V5a1.5 1.5 0 0 1 3 0v6-8a1.5 1.5 0 0 1 3 0v8-7a1.5 1.5 0 0 1 3 0v8-5a1.5 1.5 0 0 1 3 0v8c0 9-9 9-12 5l-4-6a1.5 1.5 0 0 1 2.3-2Z"/>',
  scroll: '<rect x="5.3" y="2" width="13.4" height="20" rx="6.7"/><path d="M12 6v4" stroke-width="2.2"/>',
  move: '<path d="M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3m14-6 3 3-3 3"/>',
  play: '<path fill="currentColor" stroke="none" d="M6 4q0-2 2-1l13 8q1.7 1 0 2L8 21q-2 1-2-1Z"/>',
  pause:
    '<g fill="currentColor" stroke="none"><rect x="5" y="4" width="5" height="16" rx="1.2"/><rect x="14" y="4" width="5" height="16" rx="1.2"/></g>',
  reset: '<path d="M3 11a9 9 0 1 1 2.1 7.2M3 4v7h7" stroke-width="1.9"/>',
  close: '<path d="M5 5l14 14M5 19 19 5"/>',
  turn: '<path d="M20 14c4-9-18-10-18-2 0 5 10 6 15 4l-2.5-2.5M17 16l-2 3"/>',
  flip: '<path d="M10 20c9 4 10-18 2-18-5 0-6 10-4 15l2.5-2.5M8 17l-3-2"/>',
};
export const icon = (name) =>
  '<svg class="ico" aria-hidden="true" viewBox="0 0 24 24">' + icons[name] + '</svg>';
export function mountIcons() {
  for (const node of document.querySelectorAll('[data-icon]')) node.outerHTML = icon(node.dataset.icon);
}
