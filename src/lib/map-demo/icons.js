// Small line icons, drawn on an 18×18 grid in the current text colour.
// These strings are fixed markup written here, never user input.

const PATHS = {
  cup: '<path d="M3 6h9v4a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4z" fill="currentColor"/><path d="M12 7h1.5a2 2 0 0 1 0 4H12" fill="none" stroke="currentColor" stroke-width="1.6"/>',
  glass: '<path d="M3 3h12l-6 7z" fill="currentColor"/><path d="M9 10v5M6 15h6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
  fork: '<path d="M5 2v6a2 2 0 0 0 4 0V2M7 2v14M13 2c-2 1-2 6 0 7v7" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
  leaf: '<path d="M15 3C8 3 4 6 4 11c0 2 1 3 2 4 6 0 9-4 9-12z" fill="currentColor"/>',
  sun: '<circle cx="9" cy="9" r="3.4" fill="currentColor"/><path d="M9 1.5v2.2M9 14.3v2.2M1.5 9h2.2M14.3 9h2.2M3.7 3.7l1.5 1.5M12.8 12.8l1.5 1.5M3.7 14.3l1.5-1.5M12.8 5.2l1.5-1.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  star: '<path d="M9 1.8l2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5L1.8 7.100l5-.7z" fill="currentColor"/>',
  heart: '<path d="M9 15.5S2.5 11.600 2.5 6.900A3.400 3.400 0 0 1 9 5.400a3.400 3.400 0 0 1 6.500 1.500C15.500 11.600 9 15.500 9 15.500z" fill="currentColor"/>',
  cake: '<path d="M3 9h12v6H3z" fill="currentColor"/><path d="M9 3v4M5.500 9V7.500h7V9" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  pin: '<circle cx="9" cy="9" r="3.6" fill="currentColor"/>',
  all: '<circle cx="9" cy="9" r="6" fill="none" stroke="currentColor" stroke-width="1.7"/>',
  tick: '<path d="M4 9.500l3.300 3.300L14 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
  arrow: '<path d="M5 13L13 5M7 5h6v6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  clock: '<circle cx="9" cy="9" r="6.6" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M9 5v4.200l2.800 1.800" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>',
  globe: '<circle cx="9" cy="9" r="6.6" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M2.600 9h12.800M9 2.400c-2.200 2.400-2.200 10.800 0 13.200M9 2.400c2.200 2.400 2.200 10.800 0 13.200" fill="none" stroke="currentColor" stroke-width="1.3"/>',
  chevron: '<path d="M6 4l5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
};

export function iconMarkup(name, size = 16) {
  const body = PATHS[name] || PATHS.pin;
  return `<svg viewBox="0 0 18 18" width="${Number(size)}" height="${Number(size)}" aria-hidden="true">${body}</svg>`;
}

/** An <svg> element for the named icon. */
export function icon(name, size = 16) {
  const span = document.createElement('span');
  span.innerHTML = iconMarkup(name, size);
  return span.firstChild;
}
