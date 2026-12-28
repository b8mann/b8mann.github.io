import { hold, whenCalm } from './calm.js';
import { clamp, mix, part, random, smooth, span } from './turns/ease.js';

// The three cutouts arrive in the snow each time the sign comes back into view, and one by one when pressed. Each moves as a whole; only the snow changes.
const LONG = { walker: 1700, skier: 1750, angel: 1500, note: 1900 };
const START = { walker: 0, skier: 250, angel: 1050, note: 2500 };
const STEPS = 7, LAND = 0.3;
// Where things touch the snow, as fractions of each picture.
const FEET = [0.47, 0.93], BOOTS = [[0.32, 0.87], [0.585, 0.925]], SKIS = [0.094, 0.82], POLES = [0.8, 0.945];
const SHADE = '118 138 168';
// The path the finger takes through "tap me", in the units of its picture (public/about/tap.webp): x, y, x, y, one line per stroke.
const NOTE = [
  [22, 10, 19, 25, 18, 42, 22, 55, 31, 57, 38, 50],
  [6, 31, 19, 27, 38, 20],
  [69, 37, 61, 30, 50, 35, 45, 47, 50, 58, 60, 56, 68, 46, 71, 34, 70, 47, 74, 58, 81, 54],
  [90, 27, 92, 44, 89, 62, 90, 81],
  [92, 36, 101, 25, 112, 29, 113, 40, 105, 51, 93, 49],
  [131, 31, 134, 44, 132, 59],
  [134, 43, 141, 29, 149, 31, 150, 43, 148, 56],
  [150, 41, 158, 26, 167, 29, 168, 41, 171, 54],
  [181, 42, 191, 40, 201, 32, 196, 23, 186, 25, 179, 38, 183, 51, 193, 53, 204, 45],
];
const NOTE_W = 212, NOTE_H = 92;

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
  const words = new Image(), marks = new Image();

  const next = random(5), dots = Array.from({ length: 96 }, () => ({ a: next() * 6.28, far: 0.35 + next() * 0.65, r: 1.5 + next() ** 2.5 * 9, up: next(), late: next() * 0.12 }));
  const began = { walker: null, skier: null, angel: null, note: null };
  let box, inks, tracks, lit, shaded, frame = 0, played = false;

  function measure() {
    const W = scene.clientWidth, H = scene.clientHeight, edge = sign.getBoundingClientRect().right - scene.getBoundingClientRect().left;
    const at = (i) => ({ x: i.offsetLeft, y: i.offsetTop, w: i.offsetWidth, h: i.offsetHeight });
    box = { W, H, edge, walker: at(walker), skier: at(skier), angel: at(angel) };
    tracks = null;
    const w = clamp(W * 0.47, 130, 250), h = (w * NOTE_H) / NOTE_W;
    box.note = { x: W * 0.52, y: H * 0.985 - h, w, h };
    spot.style.cssText = `left: ${box.note.x}px; top: ${box.note.y}px; width: ${w}px; height: ${h}px`;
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
  // The sheet of marks, in its own pixels: two boot prints, three small pits and a length of ski track.
  const BOOT = [[0, 0, 120, 180], [120, 0, 120, 180]], PITS = [[240, 0, 60, 60], [240, 60, 60, 60], [240, 120, 60, 60]], TRACK = [300, 0, 300, 60];
  function stamp(g, [sx, sy, sw, sh], x, y, h, turn, alpha) {
    if (!marks.naturalWidth) return;
    const w = (h * sw) / sh;
    g.save(); g.globalAlpha = alpha; g.translate(x, y); g.rotate(turn); g.drawImage(marks, sx, sy, sw, sh, -w / 2, -h / 2, w, h); g.restore();
  }

  function walk(t, g) {
    const b = box.walker, foot = { x: b.x + b.w * FEET[0], y: b.y + b.h * FEET[1] };
    const from = { x: foot.x + box.W * 0.13, y: box.H * 0.69 };
    const path = (e) => ({ x: mix(from.x, foot.x, e) + Math.sin(e * Math.PI) * box.W * 0.035, y: mix(from.y, foot.y, e), s: mix(1.5, 1, e) });
    const e = mix(t, smooth(t), 0.35), now = path(e), stride = e * STEPS;
    for (let i = 0; i < STEPS; i++) {
      const p = path(i / STEPS), side = i % 2 ? 1 : -1, shown = clamp((stride - i - 0.35) * 5);
      if (shown) stamp(g, BOOT[i % 2], p.x + side * b.w * 0.09 * p.s, p.y, b.w * 0.24 * p.s, 0.12 * side, shown);
    }
    const moving = t < 1 ? Math.min(1, t * 8, (1 - t) * 8) : 0, bob = Math.abs(Math.sin(stride * Math.PI)) * b.h * 0.018 * moving;
    walker.style.transformOrigin = `${FEET[0] * 100}% ${FEET[1] * 100}%`;
    walker.style.transform = t < 1 ? `translate(${now.x - foot.x}px,${now.y - foot.y - bob}px) rotate(${Math.sin(stride * Math.PI) * 1.6 * moving}deg) scale(${now.s})` : '';
    walker.style.opacity = part(t, 0, 0.08);
  }

  /** One ski's track along a path, laid down column by column so that it bends without seams. */
  function track(b, path) {
    const c = document.createElement('canvas'), g = c.getContext('2d'), scale = Math.min(devicePixelRatio || 1, 1.5), high = b.w * 0.088 * scale;
    c.width = Math.round(box.edge * scale); c.height = Math.round(box.H * scale);
    const points = Array.from({ length: 41 }, (_, i) => path(i / 40)), start = points[0].x * scale, fade = [(b.x + b.w) * scale, mix(box.W, box.edge, 0.6) * scale];
    if (marks.naturalWidth) for (let x = Math.ceil(start), i = 0; x < Math.min(c.width, fade[1]); x += 2) {
      while (i < 39 && points[i + 1].x * scale < x) i++;
      const p = points[i], n = points[i + 1], y = mix(p.y, n.y, clamp((x / scale - p.x) / (n.x - p.x))) * scale;
      g.globalAlpha = Math.min(1, (x - start) / (high * 0.6)) * (1 - clamp((x - fade[0]) / (fade[1] - fade[0])));
      const across = ((x - start) * TRACK[3]) / high % (TRACK[2] - 8);
      g.drawImage(marks, TRACK[0] + across, TRACK[1], (2 * TRACK[3]) / high, TRACK[3], x, y - high / 2, 2, high);
    }
    return { c, scale, ends: (u) => path(u).x };
  }

  function ski(t, g, front) {
    const b = box.skier, q = (1 - part(t, 0, 0.56)) ** 2.2, far = box.edge - b.x + b.w * 0.3, rise = (u) => -box.H * 0.12 * u ** 1.5;
    const mid = b.x + b.w * 0.45, size = (u) => 1 - 0.3 * u;
    // Two tracks, from the edge of the page to the boots. They are drawn once and uncovered behind the skis.
    if (q < 1) {
      tracks ??= BOOTS.map(([bx, by]) => track(b, (u) => ({ x: mid + far * u + (b.x + b.w * bx - mid) * size(u), y: b.y + b.h * by + rise(u) })));
      for (const { c, scale, ends } of tracks) {
        const from = clamp(Math.round(ends(q) * scale), 0, c.width - 1);
        g.drawImage(c, from, 0, c.width - from, c.height, from / scale, 0, (c.width - from) / scale, c.height / scale);
      }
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
      for (const [i, d] of dots.slice(0, 26).entries()) {
        const x = cx + Math.cos(d.a) * b.w * (0.44 + d.far * 0.2), y = cy + Math.sin(d.a) * b.h * (0.46 + d.far * 0.22);
        if (x < box.note.x - 6 || y < box.note.y) stamp(g, PITS[i % 3], x, y, d.r * 1.5, 0, landed);
      }
    }
    let high = 1 - fall ** 2;
    if (again) high = fall < 1 ? 0.45 * 4 * fall * (1 - fall) : 0;
    if (high && t > 0) { g.fillStyle = `rgb(${SHADE} / ${0.4 * (1 - high)})`; g.beginPath(); g.ellipse(cx, cy, b.w * 0.42, b.h * 0.34, 0, 0, 7); g.fill(); }
    angel.style.transform = t < 1 ? `translateY(${-high * b.h * 0.3}px) rotate(${-9 * high}deg) scale(${1 + 0.45 * high})` : '';
    angel.style.opacity = again ? 1 : part(t, 0, 0.1);
    puff(front, cx, cy, b.w * 0.66, b.h * 0.55, part(t, LAND - 0.01, 0.98), 96, 0.6);
  }

  const strokes = NOTE.map((n) => {
    const points = [];
    for (let i = 0; i < n.length; i += 2) points.push([n[i], n[i + 1]]);
    return { points, long: points.reduce((sum, [x, y], i) => (i ? sum + Math.hypot(x - points[i - 1][0], y - points[i - 1][1]) : 0), 0) };
  });
  const total = strokes.reduce((n, s) => n + s.long, 0), traced = document.createElement('canvas');
  /** Words dug into the snow with a finger, and left there. The picture holds only the light and shade, so the snow shows through. */
  function write(t, g) {
    if (!t || !words.naturalWidth) return;
    const { x, y, w, h } = box.note;
    if (t < 1) {
      // Uncover the groove along the finger's path. Loose crumbs settle at the end.
      const m = traced.getContext('2d');
      traced.width = words.naturalWidth; traced.height = words.naturalHeight;
      m.scale(traced.width / NOTE_W, traced.height / NOTE_H);
      m.lineCap = m.lineJoin = 'round'; m.lineWidth = 17;
      let left = t * total;
      for (const s of strokes) {
        if (left <= 0) break;
        m.setLineDash([Math.min(left, s.long), 999]); m.beginPath();
        for (const [px, py] of s.points) m.lineTo(px, py);
        m.stroke(); left -= s.long;
      }
      m.globalCompositeOperation = 'source-in'; m.drawImage(words, 0, 0, NOTE_W, NOTE_H);
      g.drawImage(traced, x, y, w, h);
      g.globalAlpha = part(t, 0.85, 1);
    }
    g.drawImage(words, x, y, w, h);
    g.globalAlpha = 1;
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
    words.src = '/about/tap.webp'; marks.src = '/about/marks.webp';
    await Promise.allSettled([words, marks, walker, skier, angel].map((i) => { i.loading = 'eager'; return i.decode(); }));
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
    hold(4500);
    await prepare();
    if (!played) return;
    scene.classList.add('playing');
    measure();
    const now = performance.now();
    for (const n in began) began[n] = now + START[n];
    draw(now);
    scene.classList.remove('waiting-snow');
  }
  /** Back to untouched snow, once the sign is out of sight. */
  function leave() {
    if (!played) return;
    played = hop = false;
    cancelAnimationFrame(frame); frame = 0;
    for (const n in began) began[n] = null;
    for (const el of [walker, skier, angel, skis, poles]) el.style.opacity = el.style.transform = '';
    for (const g of inks ?? []) g.clearRect(0, 0, box.edge, box.H);
    scene.classList.remove('playing'); scene.classList.add('waiting-snow');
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
  sign.addEventListener('sign:gone', leave);
  // Reached without a turn, such as scrolling up from the end.
  new IntersectionObserver(([e], io) => {
    if (!e.isIntersecting || sign.matches('.waiting, .arriving, .covered')) return;
    io.disconnect(); arrive();
  }, { threshold: [0.3, 0.6, 0.9] }).observe(scene);
  new ResizeObserver(() => { if (played && box) { measure(); run(); } }).observe(scene);
}
