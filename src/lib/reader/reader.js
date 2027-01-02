import { TIMES } from './page.js';

// On the phone, a second of speech takes about this long to make, so it stays ahead of the voice.
const WORK = 0.4;

/** Reads the page aloud and marks the line being spoken. */
export function mountReader(root) {
  const $ = (name) => root.querySelector(`[data-${name}]`), lines = [...root.querySelectorAll('[data-line]')], picks = [...root.querySelectorAll('[data-pick]')];
  const status = $('status'), play = $('play'), made = $('made'), played = $('played'), sounds = {};
  let mode = 'own', frame = 0, now = -1, from = 0;
  const length = () => TIMES[mode].at(-1)[1];
  // Nothing is downloaded until it is asked for.
  const sound = () => (sounds[mode] ??= Object.assign(new Audio(`/reader/${mode}.mp3`), { onended: stop, onerror: () => { stop(); status.textContent = 'The recording did not load.'; } }));

  function mark(n) {
    if (n === now) return;
    lines[now]?.classList.remove('now'); lines[n]?.classList.add('now'); now = n;
  }
  function tick() {
    const t = sound().currentTime, ready = Math.min(length(), from + (t - from) / WORK + 2);
    mark(TIMES[mode].findLastIndex(([start]) => t >= start - 0.05));
    played.style.transform = `scaleX(${Math.min(1, t / length())})`;
    made.style.transform = `scaleX(${ready / length()})`;
    status.textContent = ready < length() ? 'Making the next sentences while this one plays.' : 'The rest of the page is ready.';
    frame = requestAnimationFrame(tick);
  }
  function rest() { cancelAnimationFrame(frame); frame = 0; root.classList.remove('playing'); }
  function stop() {
    rest(); mark(-1); from = 0;
    played.style.transform = made.style.transform = '';
    status.textContent = 'Tap a sentence to start there.';
    if (sounds[mode]) sounds[mode].currentTime = 0;
  }
  async function start(at) {
    const s = sound();
    if (at !== undefined) { s.currentTime = from = at; }
    root.classList.add('playing');
    try { await s.play(); } catch { rest(); return; }
    if (s === sounds[mode] && !s.paused) { cancelAnimationFrame(frame); tick(); }
  }
  const pause = () => { sounds[mode]?.pause(); rest(); };

  play.addEventListener('click', () => { if (root.classList.contains('playing')) { pause(); status.textContent = 'Paused.'; } else start(); });
  lines.forEach((el, n) => el.addEventListener('click', () => start(TIMES[mode][n][0])));
  picks.forEach((b) => b.addEventListener('click', () => {
    if (b.dataset.pick === mode) return;
    // Carry on from the same line in the other voice, so the two can be compared.
    const line = now, was = root.classList.contains('playing');
    pause(); stop();
    mode = root.dataset.mode = b.dataset.pick;
    picks.forEach((p) => p.setAttribute('aria-pressed', String(p === b)));
    if (was) start(TIMES[mode][Math.max(0, line)][0]);
  }));
  // A voice should not follow the visitor to another section.
  new IntersectionObserver(([e]) => { if (!e.isIntersecting && root.classList.contains('playing')) { pause(); status.textContent = 'Paused.'; } }).observe(root);
  root.closest('.sign')?.addEventListener('sign:gone', () => { pause(); stop(); });
}
