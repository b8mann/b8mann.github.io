import { part, clamp } from './ease.js';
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
    return { el, from: signs[i], to: signs[i + 1], stop: stops[i + 1], make, length, take, over, scene: null, shown: 0, near: false };
  });

  const fade = (sign, value) => {
    sign.classList.toggle('fading', value < 1);
    if (value < 1) sign.style.setProperty('--in', value.toFixed(3));
  };
  function show(t, p) {
    // Some scenes carry on behind the new sign's words, and only then hand over the background.
    const { take } = t, end = t.over ? SETTLED : take, playing = p > 0.01 && p < end;
    if (t.near && !t.scene) {
      t.scene = t.make(t.el, { W: root.clientWidth, H: innerHeight, from: t.from, to: t.to, fromH: t.from.offsetHeight, toH: t.to.offsetHeight });
    }
    t.el.hidden = !playing;
    if (playing) t.scene?.draw(p / end);
    t.to.classList.toggle('waiting', t.near && p < take);
    t.to.classList.toggle('clear', t.over && p >= take && p < end);
    t.to.classList.toggle('arriving', p >= take && p < 1);
    if (p > 0.84 && !t.settled) { t.settled = true; t.to.dispatchEvent(new Event('sign:settled')); }
    fade(t.to, p >= take && p < SETTLED ? part(p, take, SETTLED) : 1);
  }

  let frame = 0;
  function tick() {
    frame = 0;
    const H = innerHeight, tops = turns.map((t) => t.stop.getBoundingClientRect().top);
    const near = tops.map((top) => top < H * 1.4 && top > -H * 0.1);
    signs.forEach((s, i) => s.classList.toggle('live', !!(near[i - 1] || near[i])));
    let again = false;
    turns.forEach((t, i) => {
      const p = clamp(1 - tops[i] / (H * t.length));
      if (!near[i] && !t.near) return;
      t.near = near[i];
      // A wheel moves in steps; ease between them. A finger does not, so follow it exactly.
      t.shown = touch.matches || p <= 0 || p >= 1 || Math.abs(p - t.shown) > 0.35 ? p : t.shown + (p - t.shown) * 0.3;
      if (Math.abs(p - t.shown) < 0.002) t.shown = p; else again = true;
      show(t, t.shown);
    });
    if (again) ask();
  }
  const ask = () => { frame ||= requestAnimationFrame(tick); };

  const sizes = new ResizeObserver((entries) => {
    for (const { target } of entries) target.style.setProperty('--h', `${target.offsetHeight}px`);
    rebuild();
  });
  // Demos grow as they load. Until the visitor moves, stay on the sign they jumped to.
  let aim = null, width = 0, height = 0;
  for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown']) addEventListener(type, () => { aim = null; }, { passive: true, capture: true });
  const jump = () => { root.style.scrollBehavior = 'auto'; setTimeout(() => { root.style.scrollBehavior = ''; }, 100); };
  function rebuild() {
    // A phone's address bar changes the height all the time; only the scene on screen needs to know.
    width = root.clientWidth; height = innerHeight;
    for (const t of turns) { t.scene = null; t.el.replaceChildren(); }
    aim?.scrollIntoView({ behavior: 'instant' });
    ask();
  }
  signs.forEach((s) => { s.style.setProperty('--h', `${s.offsetHeight}px`); sizes.observe(s); });
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', () => { if (root.clientWidth !== width || innerHeight !== height) rebuild(); });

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
      const H = innerHeight, top = (n) => stops[n]?.getBoundingClientRect().top ?? Infinity;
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
