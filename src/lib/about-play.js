import { hold, whenCalm } from './calm.js';
import { clamp, mix, part, random, smooth, span } from './turns/ease.js';

// The three cutouts arrive in the snow once, and again when pressed. Each moves as a whole; only the snow changes.
const LONG = { walker: 1700, skier: 1750, angel: 1500, note: 1200 };
const START = { walker: 0, skier: 250, angel: 1050, note: 2500 };
const STEPS = 7, LAND = 0.3;
// Where things touch the snow, as fractions of each picture.
const FEET = [0.47, 0.93], BOOTS = [[0.32, 0.87], [0.585, 0.925]], SKIS = [0.094, 0.82], POLES = [0.8, 0.945];
const SHADE = '118 138 168';
// "tap me", as a finger would trace it: one line per stroke, 128 wide, the baseline at 0.
const NOTE = ['M6-32C5-20 4-8 7-2 9 1 13 0 15-3', 'M-2-21 14-23', 'M36-17C30-23 20-18 20-9 20 0 30 1 35-8L36-18C35-10 35-3 40-1', 'M47-19C48-8 47 6 46 14', 'M47-12C51-21 63-21 63-11 63-1 52 2 47-4',
  'M80-19C81-12 81-6 80 0', 'M81-11C84-21 92-21 92-12L92 0', 'M92-11C95-21 104-21 104-12 104-6 104-2 107-1', 'M114-10C122-9 130-12 128-17 125-22 114-19 114-9 114 1 124 2 130-4'];

export function playAbout(sign) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const scene = sign.querySelector('.scene'), [walker, skier, angel] = ['walker', 'skier', 'angel'].map((n) => scene.querySelector(`.${n}`));
  const layer = (name) => { const c = document.createElement('canvas'); c.className = name; c.setAttribute('aria-hidden', 'true'); return c; };
  const under = layer('marks'), over = layer('puffs');
  // The skis and poles stand apart from the skier in the picture, so they can land on their own.
  const piece = (left, right) => {
    const c = skier.cloneNode();
    c.alt = ''; c.setAttribute('aria-hidden', 'true'); c.style.clipPath = `inset(0 ${right}% 0 ${left}%)`; c.classList.add('piece');
    skier.after(c);
    return c;
  };
  const skis = piece(0, 77.8), poles = piece(76.4, 0);
  skier.style.clipPath = 'inset(0 23.6% 0 22.2%)';
  scene.prepend(under);
  scene.append(over);
  scene.classList.add('waiting-snow');
  // The words are drawn in the snow; this only makes them answer a tap too.
  const spot = document.createElement('span');
  spot.className = 'spot'; spot.setAttribute('aria-hidden', 'true');
  scene.append(spot);

  const next = random(5), dots = Array.from({ length: 96 }, () => ({ a: next() * 6.28, far: 0.35 + next() * 0.65, r: 1.5 + next() ** 2.5 * 9, up: next(), late: next() * 0.12 }));
  const began = { walker: null, skier: null, angel: null, note: null };
  let box, inks, lit, shaded, frame = 0, played = false;

  function measure() {
    const W = scene.clientWidth, H = scene.clientHeight, edge = sign.getBoundingClientRect().right - scene.getBoundingClientRect().left;
    const at = (i) => ({ x: i.offsetLeft, y: i.offsetTop, w: i.offsetWidth, h: i.offsetHeight });
    box = { W, H, edge, walker: at(walker), skier: at(skier), angel: at(angel) };
    const scale = Math.min(devicePixelRatio || 1, 1.5);
    inks = [under, over].map((c) => {
      c.width = Math.round(edge * scale); c.height = Math.round(H * scale); c.style.width = `${edge}px`; c.style.height = `${H}px`;
      const g = c.getContext('2d'); g.scale(scale, scale);
      return g;
    });
  }

  // Loose snow has no hard edge: a shadow and a white clump, each fading out.
  const soft = [`rgb(${SHADE} / 0.6)`, '#fff'].map((colour) => {
    const c = document.createElement('canvas'), g = c.getContext('2d'), fade = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    c.width = c.height = 64;
    fade.addColorStop(0, colour); fade.addColorStop(0.45, colour); fade.addColorStop(1, 'rgb(255 255 255 / 0)');
    g.fillStyle = fade; g.fillRect(0, 0, 64, 64);
    return c;
  });
  /** A burst of snow. t runs 0 to 1. */
  function puff(g, x, y, wide, high, t, count = 40, from = 0) {
    if (t <= 0 || t >= 1) return;
    for (const d of dots.slice(0, count)) {
      const k = part(t, d.late, 1);
      if (!k) continue;
      const out = 1 - (1 - k) ** 3, reach = mix(from, d.far, out), px = x + Math.cos(d.a) * wide * reach, py = y + Math.sin(d.a) * wide * 0.4 * reach - high * d.up * 4 * k * (1 - k);
      const r = d.r * (0.6 + out * 0.9) * clamp(wide / 130, 0.5, 1.3);
      g.globalAlpha = (1 - k) ** 1.2;
      const w = r * 3;
      g.drawImage(soft[0], px - w / 2 + r * 0.25, py - w / 2 + r * 0.35, w, w);
      g.drawImage(soft[1], px - w / 2, py - w / 2, w, w);
    }
    g.globalAlpha = 1;
  }
  /** Pressed snow: shaded where it is deep, lit along the lower rim. */
  function press(g, x, y, rx, ry, turn, alpha) {
    g.fillStyle = `rgb(255 255 255 / ${alpha})`; g.beginPath(); g.ellipse(x + 0.6, y + ry * 0.35, rx * 1.12, ry * 1.12, turn, 0, 7); g.fill();
    g.fillStyle = `rgb(${SHADE} / ${alpha * 0.75})`; g.beginPath(); g.ellipse(x, y, rx, ry, turn, 0, 7); g.fill();
  }

  function walk(t, g) {
    const b = box.walker, foot = { x: b.x + b.w * FEET[0], y: b.y + b.h * FEET[1] };
    const from = { x: foot.x + box.W * 0.13, y: box.H * 0.69 };
    const path = (e) => ({ x: mix(from.x, foot.x, e) + Math.sin(e * Math.PI) * box.W * 0.035, y: mix(from.y, foot.y, e), s: mix(1.5, 1, e) });
    const e = mix(t, smooth(t), 0.35), now = path(e), stride = e * STEPS;
    for (let i = 0; i < STEPS; i++) {
      const p = path(i / STEPS), side = i % 2 ? 1 : -1, shown = clamp((stride - i - 0.35) * 5);
      if (shown) press(g, p.x + side * b.w * 0.09 * p.s, p.y, b.w * 0.042 * p.s, b.w * 0.062 * p.s, 0.12 * side, 0.8 * shown);
    }
    const moving = t < 1 ? Math.min(1, t * 8, (1 - t) * 8) : 0, bob = Math.abs(Math.sin(stride * Math.PI)) * b.h * 0.018 * moving;
    walker.style.transformOrigin = `${FEET[0] * 100}% ${FEET[1] * 100}%`;
    walker.style.transform = t < 1 ? `translate(${now.x - foot.x}px,${now.y - foot.y - bob}px) rotate(${Math.sin(stride * Math.PI) * 1.6 * moving}deg) scale(${now.s})` : '';
    walker.style.opacity = part(t, 0, 0.08);
  }

  function ski(t, g, front) {
    const b = box.skier, q = (1 - part(t, 0, 0.56)) ** 2.2, far = box.edge - b.x + b.w * 0.3, rise = (u) => -box.H * 0.12 * u ** 1.5;
    const mid = b.x + b.w * 0.45, size = (u) => 1 - 0.3 * u;
    // Two tracks, from the edge of the page to the boots.
    for (const [bx, by] of BOOTS) {
      const line = (dy) => {
        g.beginPath();
        for (let i = 0; i <= 24; i++) {
          const u = mix(q, 1, i / 24), x = mid + far * u + (b.x + b.w * bx - mid) * size(u), y = b.y + b.h * by + rise(u) + dy;
          g[i ? 'lineTo' : 'moveTo'](x, y);
        }
        g.stroke();
      };
      if (q >= 1) continue;
      g.lineCap = 'round'; g.lineWidth = Math.max(3, b.w * 0.022);
      const ink = (rgb, alpha) => { const f = g.createLinearGradient(b.x + b.w, 0, box.W + (box.edge - box.W) * 0.6, 0); f.addColorStop(0, `rgb(${rgb} / ${alpha})`); f.addColorStop(1, `rgb(${rgb} / 0)`); return f; };
      // They fade before the sign's border.
      g.strokeStyle = ink('255 255 255', 0.95); line(g.lineWidth * 0.6);
      g.strokeStyle = ink(SHADE, 0.5); line(0);
    }
    skier.style.transformOrigin = '45% 90%';
    skier.style.transform = t < 1 ? `translate(${far * q}px,${rise(q)}px) rotate(${-7 * Math.sin(Math.PI * clamp(1 - q)) * q ** 0.4}deg) scale(${size(q)})` : '';
    skier.style.opacity = t > 0 ? 1 : 0;
    puff(front, b.x + b.w * 0.36, b.y + b.h * 0.9, b.w * 0.34, b.h * 0.05, part(t, 0.4, 0.86), 30);
    for (const [el, at, start, lean] of [[skis, SKIS, 0.52, -7], [poles, POLES, 0.64, 6]]) {
      const fall = part(t, start, start + 0.13), after = part(t, start + 0.13, start + 0.36);
      el.style.transformOrigin = `${at[0] * 100}% ${at[1] * 100}%`;
      // They stick, and shiver for a moment.
      el.style.transform = t < 1 ? `translateY(${-(1 - fall ** 2) * b.h * 0.28}px) rotate(${lean * (1 - fall) + (after ? Math.sin(after * 22) * 2.2 * (1 - after) ** 2 : 0)}deg)` : '';
      el.style.opacity = part(fall, 0, 0.35);
      puff(front, b.x + b.w * at[0], b.y + b.h * at[1], b.w * 0.13, b.h * 0.03, part(t, start + 0.12, start + 0.36), 14);
    }
  }

  function drop(t, g, front, again) {
    const b = box.angel, cx = b.x + b.w * 0.5, cy = b.y + b.h * 0.52, fall = part(t, 0, LAND);
    const landed = again ? 1 : span(t, LAND - 0.02, LAND + 0.05);
    if (landed) {
      // The dent has their outline: lit below, shaded all round, softened by drawing it a few times.
      for (const [ink, spread, dy, alpha] of [[lit, 0.022, 0.05, 0.35], [shaded, 0.016, 0, 0.14]]) for (let i = 0; i < 10; i++) {
        const a = i * 0.628;
        g.globalAlpha = alpha * landed;
        g.drawImage(ink, b.x + Math.cos(a) * b.w * spread, b.y + (Math.sin(a) * spread + dy * 0.5) * b.w, b.w, b.h);
      }
      g.globalAlpha = 1;
      // Clods left around the dent.
      for (const d of dots.slice(0, 26)) press(g, cx + Math.cos(d.a) * b.w * (0.44 + d.far * 0.2), cy + Math.sin(d.a) * b.h * (0.46 + d.far * 0.22), d.r * 0.34, d.r * 0.26, 0, 0.75 * landed);
    }
    let high = 1 - fall ** 2;
    if (again) high = fall < 1 ? 0.45 * 4 * fall * (1 - fall) : 0;
    if (high && t > 0) { g.fillStyle = `rgb(${SHADE} / ${0.4 * (1 - high)})`; g.beginPath(); g.ellipse(cx, cy, b.w * 0.42, b.h * 0.34, 0, 0, 7); g.fill(); }
    angel.style.transform = t < 1 ? `translateY(${-high * b.h * 0.3}px) rotate(${-9 * high}deg) scale(${1 + 0.45 * high})` : '';
    angel.style.opacity = again ? 1 : part(t, 0, 0.1);
    puff(front, cx, cy, b.w * 0.66, b.h * 0.55, part(t, LAND - 0.01, 0.98), 96, 0.6);
  }

  const strokes = NOTE.map((d) => {
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    line.setAttribute('d', d);
    return { path: new Path2D(d), long: line.getTotalLength() };
  });
  const total = strokes.reduce((n, s) => n + s.long, 0), whole = new Path2D(NOTE.join(''));
  /** Words traced in the snow, and left there. */
  function write(t, g) {
    if (!t) return;
    const size = clamp(box.W / 430, 0.74, 1.25);
    g.save();
    g.translate(box.W * 0.54, box.H * 0.945); g.rotate(-0.07); g.scale(size, size * 0.86);
    g.lineCap = g.lineJoin = 'round';
    // Snow pushed up along the lower edge, the groove, then the deep side of it.
    for (const [colour, wide, dy] of [['rgb(255 255 255 / 0.95)', 6.4, 1.7], [`rgb(${SHADE} / 0.62)`, 4.6, 0], ['rgb(74 94 128 / 0.5)', 2.2, -0.9]]) {
      g.save(); g.translate(0, dy); g.strokeStyle = colour; g.lineWidth = wide;
      if (t >= 1) g.stroke(whole);
      else {
        let left = t * total;
        for (const s of strokes) { if (left <= 0) break; g.setLineDash([Math.min(left, s.long), 999]); g.stroke(s.path); left -= s.long; }
      }
      g.restore();
    }
    g.restore();
  }

  let hop = false;
  function draw(now) {
    frame = 0;
    const at = (n) => (began[n] === null ? 0 : clamp((now - began[n]) / LONG[n])), t = { walker: at('walker'), skier: at('skier'), angel: at('angel'), note: at('note') };
    const [back, front] = inks;
    for (const g of inks) g.clearRect(0, 0, box.edge, box.H);
    write(t.note, back); walk(t.walker, back); ski(t.skier, back, front); drop(t.angel, back, front, hop);
    if (Object.keys(t).some((n) => began[n] !== null && t[n] < 1)) frame = requestAnimationFrame(draw);
    else scene.classList.remove('playing');
  }
  const run = () => { frame ||= requestAnimationFrame(draw); };

  // Pictures are decoded and the dent is cut out ahead of time.
  let made = null;
  const prepare = () => (made ??= make());
  async function make() {
    await Promise.allSettled([walker, skier, angel].map((i) => { i.loading = 'eager'; return i.decode(); }));
    [lit, shaded] = ['#fff', `rgb(${SHADE})`].map((colour) => {
      const c = document.createElement('canvas'), g = c.getContext('2d');
      c.width = angel.naturalWidth / 2; c.height = angel.naturalHeight / 2;
      g.drawImage(angel, 0, 0, c.width, c.height);
      g.globalCompositeOperation = 'source-in'; g.fillStyle = colour; g.fillRect(0, 0, c.width, c.height);
      return c;
    });
  }
  async function arrive() {
    if (played) return;
    played = true;
    hold(3800);
    await prepare();
    scene.classList.add('playing');
    measure();
    const now = performance.now();
    for (const n in began) began[n] = now + START[n];
    draw(now);
    scene.classList.remove('waiting-snow');
  }
  const onPress = (el, name) => el.addEventListener('click', () => {
    if (!played || performance.now() < began[name] + LONG[name]) return;
    hop ||= name === 'angel';
    began[name] = performance.now();
    hold(LONG[name] + 100);
    scene.classList.add('playing');
    run();
  });
  onPress(walker, 'walker'); onPress(skier, 'skier'); onPress(skis, 'skier'); onPress(poles, 'skier'); onPress(angel, 'angel'); onPress(spot, 'angel');

  sign.addEventListener('sign:near', () => whenCalm(prepare));
  sign.addEventListener('sign:settled', arrive);
  // Reached without a turn, such as scrolling up from the end.
  new IntersectionObserver(([e], io) => {
    if (!e.isIntersecting || sign.matches('.waiting, .arriving')) return;
    io.disconnect(); arrive();
  }, { threshold: [0.3, 0.6, 0.9] }).observe(scene);
  new ResizeObserver(() => { if (played && box) { measure(); run(); } }).observe(scene);
}
