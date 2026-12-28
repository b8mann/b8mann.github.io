import { part, clamp } from './ease.js';
import { whenCalm } from '../calm.js';
import { SCENES } from './scenes.js';

// Where in a turn the new sign takes over from the scene, and where its content has settled.
const TAKE = 0.74, SETTLED = 0.94;

export function startTurns() {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const touch = matchMedia('(pointer: coarse)');
  const root = document.documentElement;
  const signs = [...document.querySelectorAll('.sign[data-sign]')];
  if (still.matches || !CSS.supports('height', '1lvh') || signs.length !== SCENES.length + 1) return;

  // Signs move while they are held, so links and arrow keys aim at a fixed stop before each one.
  const stops = signs.map((sign) => {
    const stop = document.createElement('span');
    stop.className = 'turn-stop';
    stop.dataset.sign = '';
    if (sign.id) { stop.id = sign.id; sign.removeAttribute('id'); }
    delete sign.dataset.sign;
    sign.before(stop);
    return stop;
  });
  root.classList.add('turns');

  const turns = SCENES.map(([name, make, { length = 1, take = TAKE, over = false } = {}], i) => {
    const el = document.createElement('div');
    el.className = `turn turn-${name}`;
    el.hidden = true;
    el.setAttribute('aria-hidden', 'true');
    document.body.append(el);
    stops[i + 1].style.setProperty('--length', length);
    return { el, from: signs[i], to: signs[i + 1], stop: stops[i + 1], make, length, take, over, scene: null, shown: 0, near: false, on: false, leaving: 0 };
  });

  // What arrives, in reading order: a heading, a line of text, a row of buttons, a job, a part of a demo.
  const LEAVE = 220, STAGGER = 75;
  for (const { to } of turns) {
    const pieces = [...to.querySelectorAll('.split > * > *, .route > li, .map-app > *, .about .text > *, .about .scene, .inner > *')].filter((el) => !el.matches('.route, .standing'));
    pieces.forEach((el, i) => { el.classList.add('arrives'); el.style.setProperty('--wait', `${Math.min(i, 9) * STAGGER}ms`); });
    to.classList.add('quiet');
  }
  function speak(t, on) {
    if (t.on === on) return;
    // Going back, the words fade over the scene before the sign is put away.
    if (t.on && t.near) { t.leaving = performance.now() + LEAVE; setTimeout(ask, LEAVE + 20); }
    t.on = on;
    t.to.classList.toggle('quiet', !on);
  }
  /** Scrolled back above a sign, out of sight: next time is an arrival again. */
  function unsettle(t) {
    if (!t.settled) return;
    t.settled = false;
    t.to.dispatchEvent(new Event('sign:gone'));
  }
  function show(t, p) {
    // Some scenes carry on behind the new sign's words, and only then hand over the background.
    const { take } = t, end = t.over ? SETTLED : take, playing = p > 0.01 && p < end;
    if (t.near) build(t);
    t.el.hidden = !playing;
    if (playing) t.scene?.draw(p / end);
    speak(t, p >= take);
    const leaving = p > 0 && p < take && performance.now() < t.leaving;
    t.to.classList.toggle('waiting', t.near && p < take && !leaving);
    t.to.classList.toggle('clear', leaving || (t.over && p >= take && p < end));
    t.to.classList.toggle('arriving', leaving || (p >= take && p < 1));
    if (p > 0.84 && !t.settled) { t.settled = true; t.to.dispatchEvent(new Event('sign:settled')); }
    else if (p <= 0) unsettle(t);
    // The sign before it is put away once covered, and arrives again when uncovered from below.
    if (p >= 0.99 && !t.covered) { t.covered = true; t.from.classList.add('covered'); t.from.dispatchEvent(new Event('sign:gone')); }
    else if (p < 0.3 && t.covered) {
      t.covered = false; t.from.classList.remove('covered');
      if (tops[turns.indexOf(t) - 1] - scrollY < height * 0.16) t.from.dispatchEvent(new Event('sign:settled'));
    }
  }

  function build(t) {
    if (t.scene) return;
    t.scene = t.make(t.el, { W: width, H: height, from: t.from, to: t.to, fromH: t.from.offsetHeight, toH: t.to.offsetHeight });
    t.to.dispatchEvent(new Event('sign:near'));
  }
  // Between scrolls, get the nearest scenes ready and let go of the far ones.
  function prepare() {
    const y = scrollY;
    turns.forEach((t, i) => {
      const away = Math.abs(tops[i] - y);
      if (away > height * 5 && t.scene && !t.near) { t.scene = null; t.el.replaceChildren(); }
      else if (away < height * 3) whenCalm(() => build(t));
    });
  }

  let frame = 0;
  function tick() {
    frame = 0;
    const H = height, y = scrollY, ahead = tops.map((top) => top - y);
    const near = ahead.map((top) => top < H * 1.4 && top > -H * 0.1);
    signs.forEach((s, i) => s.classList.toggle('live', !!(near[i - 1] || near[i])));
    let again = false;
    turns.forEach((t, i) => {
      const p = clamp(1 - ahead[i] / (H * t.length));
      // Far below, words wait; far above, they are already there.
      if (!near[i] && !t.near) { speak(t, ahead[i] < 0); if (ahead[i] > 0) unsettle(t); return; }
      t.near = near[i];
      // A wheel moves in steps; ease between them. A finger does not, so follow it exactly.
      t.shown = touch.matches || p <= 0 || p >= 1 || Math.abs(p - t.shown) > 0.35 ? p : t.shown + (p - t.shown) * 0.3;
      if (Math.abs(p - t.shown) < 0.002) t.shown = p; else again = true;
      show(t, t.shown);
    });
    if (again) ask(); else whenCalm(prepare);
  }
  const ask = () => { frame ||= requestAnimationFrame(tick); };

  // Read the page once, when something changes size, and not while it moves.
  const ruler = document.createElement('div');
  ruler.style.cssText = 'position:absolute;visibility:hidden;height:100lvh';
  document.body.append(ruler);
  let width = 0, height = 0, tops = [];
  function measure() {
    width = root.clientWidth; height = ruler.offsetHeight;
    tops = turns.map((t) => t.stop.getBoundingClientRect().top + scrollY);
  }
  const sizes = new ResizeObserver((entries) => {
    for (const { target } of entries) target.style.setProperty('--h', `${target.offsetHeight}px`);
    rebuild();
  });
  // Demos grow as they load. Until the visitor moves, stay on the sign they jumped to.
  let aim = null;
  for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown']) addEventListener(type, () => { aim = null; }, { passive: true, capture: true });
  const jump = () => { root.style.scrollBehavior = 'auto'; setTimeout(() => { root.style.scrollBehavior = ''; }, 100); };
  function rebuild() {
    measure();
    for (const t of turns) { t.scene = null; t.el.replaceChildren(); }
    aim?.scrollIntoView({ behavior: 'instant' });
    ask();
  }
  measure();
  signs.forEach((s) => { s.style.setProperty('--h', `${s.offsetHeight}px`); sizes.observe(s); });
  addEventListener('scroll', ask, { passive: true });
  // A phone's address bar also fires this, on every change of direction. Only a real change counts.
  addEventListener('resize', () => { if (root.clientWidth !== width || ruler.offsetHeight !== height) rebuild(); });

  // A link to a far sign goes straight there, instead of playing every turn on the way.
  addEventListener('click', (e) => {
    const link = e.target.closest?.('a[href^="#"]'), stop = link && document.getElementById(link.hash.slice(1));
    if (!stop || Math.abs(stop.getBoundingClientRect().top) < innerHeight * 1.6) return;
    jump();
    aim = stop;
  });
  addEventListener('hashchange', () => { aim = document.getElementById(location.hash.slice(1)); });
  // Tabbing into a sign that is still covered brings it into view.
  addEventListener('keydown', (e) => { if (e.key === 'Tab') jump(); });
  addEventListener('focusin', (e) => {
    const i = signs.findIndex((s) => s.contains(e.target));
    if (i < 0 || !e.target.matches(':focus-visible')) return;
    requestAnimationFrame(() => {
      const H = height, top = (n) => stops[n]?.getBoundingClientRect().top ?? Infinity;
      if (i > 0 && top(i) > H * 0.05 && top(i) < H * 1.4) scrollBy({ top: top(i), behavior: 'instant' });
      else if (turns[i] && top(i + 1) < H * turns[i].length * 0.7) scrollBy({ top: top(i + 1) - H * turns[i].length, behavior: 'instant' });
      else return;
      e.target.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    });
  });

  if (location.hash.length > 1) aim = document.getElementById(location.hash.slice(1));
  aim?.scrollIntoView({ behavior: 'instant' });
  tick();
}
