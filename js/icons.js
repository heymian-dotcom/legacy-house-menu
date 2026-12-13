const paths = {
  expand: 'M9 3H3v6m12-6h6v6M3 15v6h6m6 0h6v-6',
  shrink: 'M3 9h6V3m6 0v6h6M3 15h6v6m6 0v-6h6',
  left: 'm15 6-6 6 6 6',
  camera: 'M2 7H7L9 4H15L17 7H22V20H2Z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  menu: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5Q17 3 12 6v14 M5 9l3 .2M5 13l3 .2M16 9.2l3-.2M16 13.2l3-.2',
  bookmark: 'M6 21V5q0-2 2-2h8q2 0 2 2v16l-6-4z',
  people:
    'M14 21v-2a6 5 0 0 0-12 0v2 M8 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M16 4a3.5 3.5 0 0 1 0 7 M17 14q5 1 5 6',
  globe: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20',
  down: 'm6 9 6 6 6-6',
  up: 'm6 15 6-6 6 6',
  right: 'm9 6 6 6-6 6',
  plus: 'M5 12h14M12 5v14',
  minus: 'M5 12h14',
  close: 'M6 6l12 12M6 18 18 6',
  check: 'm4 12 5 5L20 6',
  search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0Zm-2 5.5 5 5',
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  list: 'M8 5h13M8 12h13M8 19h13M3 5h.7M3 12h.7M3 19h.7',
  chef: 'M6 16V13a4.5 4.5 0 0 1 0-9l2 .3a4.6 4.6 0 0 1 8 0l2-.3a4.5 4.5 0 1 1 0 9v7q0 1-1 1H7q-1 0-1-1v-4h12 M10 13l-.6-3M14 13l.6-3',
  cloche: 'M2 18h20M4 18a8 8 0 0 1 16 0M12 10V8m0 0a2 2 0 1 0-.01 0 M4 21h16M8 15l1-1',
  wallet:
    'M20 10V8q0-2-2-2H5a2 2 0 0 1 0-4h12 M3 4v14q0 2 2 2h13q2 0 2-2v-2m1-6h-5a3 3 0 0 0 0 6h5z M16.5 13h.1',
  settings:
    'M3 7h4M13 7h8M3 17h8M17 17h4M13 7a3 3 0 1 1-6 0 3 3 0 1 1 6 0M17 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  edit: 'M5 15 17 3q1-1 2 0l2 2q1 1 0 2L9 19l-6 2zM15 5l4 4M13 21h8',
  delete: 'M3 6h18M9 6V3h6v3 M5 6l1 14q0 1 2 1h8q2 0 2-1l1-14m-9 4v7m4-7v7',
  share: 'M12 16V3M7 8l5-5 5 5M5 11H3v8q0 2 2 2h14q2 0 2-2v-8h-2',
  copy: 'M9 9h12v12H9zM15 5V3H3v12h2',
  download: 'M12 3v12m-5-5 5 5 5-5M3 16v5h18v-5',
  print: 'M6 8V3h12v5M6 17H2V8h20v9h-4m-12-3h12v7H6zM18 11h.1',
  note: 'M12 3H5Q3 3 3 5v14q0 2 2 2h14q2 0 2-2v-7M18 2l4 4-10 10-5 1 1-5z',
  time: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M12 6v6l4 2',
  tea: 'M2 10h15v4a7 7 0 0 1-7 7H9a7 7 0 0 1-7-7zM17 11h2a3 3 0 0 1-2 6M6 6q2-1 0-4M11 6q2-1 0-4',
};
function icon(name, size = 18) {
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="${paths[name]}"/></svg>`;
}
