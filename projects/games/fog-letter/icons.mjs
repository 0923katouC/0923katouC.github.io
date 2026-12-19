const paths = {
  mail: 'M3 4.5h18v15H3z M3 6l9 7 9-7 M3 19l6-7m6 0 6 7',
  bookmark: 'M6 3h12v18l-6-4-6 4z M9 7h6',
  photos: 'M5 6h16v14H5z M2 16V3h15 M5 17l5-5 3 3 3-3 5 5 M15 9h.01',
  sliders:
    'M3 6h4m4 0h10M3 12h10m4 0h4M3 18h6m4 0h8 M7 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0 M13 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0 M9 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  sound: 'M3 9h4l5-5v16l-5-5H3z M16 8q4 4 0 8 M19 5q6 7 0 14',
  silent: 'M3 9h4l5-5v16l-5-5H3z M16 9l6 6m0-6-6 6',
  expand: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  small: 'M9 3v6H3m12-6v6h6m0 6h-6v6m-6 0v-6H3',
  people:
    'M14 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 21v-2a6 6 0 0 1 6-5h4a6 6 0 0 1 6 5v2M17 4a4 4 0 0 1 0 8m2 3q3 1 3 6',
  menu: 'M3 6h18M3 12h18M3 18h18',
  book: 'M12 6q-4-3-10-2v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15',
  log: 'M4 5h16M4 11h16M4 17h10',
  play: 'M6 4l14 8-14 8z',
  eye: 'M2 12Q12-3 22 12 12 27 2 12 M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
  arrow: 'M2 12h19m-7-6 7 6-7 6',
  close: 'M5 5l14 14M5 19 19 5',
  pin: 'M19 10q0 5-7 12-7-7-7-12a7 7 0 1 1 14 0 M10 10a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  check: 'M3 12l6 6L21 5',
  lock: 'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3 M12 14v3',
  music: 'M9 17V5l11-2v12M9 17a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0 M20 15a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0',
};
export const icon = (id) =>
  '<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="' +
  paths[id] +
  '"/></svg>';
