import { clamp, mix, mixColour, part, random, growCrossword, smooth, span } from './ease.js';
import { whenCalm } from '../calm.js';
import contours from './contours.json';

// Each scene covers the screen by the time p reaches 1, ending on exactly what the next sign's background shows.
const rem = () => parseFloat(getComputedStyle(document.documentElement).fontSize);
const add = (el, name, tag = 'div') => { const c = document.createElement(tag); c.className = name; el.append(c); return c; };
const photo = (src) => { const i = new Image(); i.src = src; return i; };
const ready = (img) => img.complete && img.naturalWidth > 0;

/** The background of a sign, in the place it has on screen. */
function ground(el, sign, height, top = 0) {
  // A window the size of the screen onto the sign's full background, so the browser keeps only what shows.
  const view = add(el, 'view'), g = add(view, 'ground'), s = getComputedStyle(sign);
  for (const k of ['backgroundColor', 'backgroundImage', 'backgroundPosition', 'backgroundSize', 'backgroundRepeat']) g.style[k] = s[k];
  g.style.height = `${height}px`;
  g.style.top = `${top}px`;
  return view;
}
function canvas(el, W, H) {
  const c = add(el, 'ink', 'canvas'), scale = Math.min(devicePixelRatio || 1, 1.5);
  c.width = Math.round(W * scale); c.height = Math.round(H * scale);
  const g = c.getContext('2d');
  g.scale(scale, scale);
  return g;
}

/** Opening to Experience: a folded walking map comes up and opens out to fill the screen. */
function map(el, { W, H }) {
  const cols = W < 700 ? 2 : 4, pw = W / cols, ph = H / 2, tile = 60 * rem();
  const dim = add(el, 'dim'), sheet = add(el, 'sheet');
  const parts = Array.from({ length: cols }, (_, c) => {
    const col = add(sheet, 'col');
    return { col, faces: [0, 1].map((r) => ['face', 'face back'].map((name) => {
      const f = add(col, name);
      // Half a pixel over, so no line of the page shows through a flat fold.
      f.style.cssText = `width:${pw + 0.6}px;height:${ph + 0.6}px;top:${r * ph}px`;
      if (name === 'face') { f.shade = add(f, 'shade'); f.style.backgroundSize = `${tile}px`; f.style.backgroundPosition = `${(W - tile) / 2 - c * pw}px ${-r * ph}px`; }
      return f;
    })) };
  });
  return { draw(p) {
    const rise = span(p, -0.12, 0.34), wide = Math.PI * (1 - span(p, 0.12, 0.68)), drop = 180 * (1 - span(p, 0.42, 0.98));
    dim.style.opacity = 0.35 * rise;
    let x = 0, z = 0, lo = 0, hi = 0;
    parts.forEach(({ col, faces }, c) => {
      const odd = c % 2, turn = odd ? wide * (c % 4 === 1 ? 1 : -1) : 0;
      col.style.transform = `translate3d(${x}px,0,${z - c * 0.4}px) rotateY(${turn}rad)`;
      x += pw * Math.cos(turn); z -= pw * Math.sin(turn);
      lo = Math.min(lo, x); hi = Math.max(hi, x);
      faces.forEach(([front, back], r) => {
        const fall = r ? -drop : 0, behind = r ? -(drop / 180) : 0;
        front.style.transform = `translateZ(${behind}px) rotateX(${fall}deg)`;
        back.style.transform = `translateZ(${behind - 0.2}px) rotateX(${fall}deg) rotateY(180deg)`;
        front.shade.style.opacity = (0.3 * Math.abs(Math.sin(turn)) + (r ? 0.3 * Math.sin((drop * Math.PI) / 180) : 0)).toFixed(3);
      });
    });
    const y = mix(H * 1.05, (ph / 2) * (drop / 180), rise);
    sheet.style.transform = `translate3d(${W / 2 - (lo + hi) / 2}px,${y}px,0) rotate(${(1 - span(p, 0.1, 0.7)) * -7}deg)`;
  } };
}

// The dunes and suns as they are drawn in suns.webp, 1920 by 900.
const DUNES = [[800, 5, 0.4, 13], [828, 4, 2.2, 14], [862, 3.2, 4.4, 12]];
const DUNE_COLOURS = ['#2b57dc', '#1f48c8', '#183aaa'];
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const duneAt = (k, u) => { const [y, f, ph, am] = DUNES[k]; return y - am * Math.sin(u * f + ph) - am * 0.35 * Math.sin(u * f * 2.3 + ph * 2); };
function desert(W, H) {
  const s = Math.max(W, 120 * rem()) / 1920, left = W <= 56 * rem() ? -11 * rem() : 0;
  return { s, x: (v) => left + v * s, y: (v) => H - (900 - v) * s, back: (px) => (px - left) / (1920 * s) };
}

// The same dunes seen from close up, filling the lower half of the screen: height, sway, phase and crest.
const NEAR_DUNES = [[0.6, 0.05, 3.9, 0.62], [0.72, 0.055, 0.9, 0.3], [0.87, 0.05, 3.3, 0.78]];
const NEAR_COLOURS = ['#3f74ee', '#2a59d6', '#1a3fb4'];

/** Experience to JediFy: the map's contour lines fall and lie along the dunes, two suns rise, and the view draws back. */
function dunes(el, { W, H, from, to, fromH, toH }) {
  const paper = ground(el, from, fromH, H - fromH), sky = add(el, 'sky');
  sky.style.background = 'linear-gradient(#1f4bd8 20%, #5b8bfa 72%)';
  const deep = add(el, 'deep'), g = canvas(el, W, H), end = ground(el, to, toH), d = desert(W, H), next = random(3);
  deep.style.background = 'linear-gradient(#1f4bd8 35%, #4676f0)';
  const tile = 60 * rem(), k = tile / 900, x0 = (W - tile) / 2, y0 = H - fromH, step = W < 700 ? 8 : 14;
  const near = (i, x) => { const [y, sway, ph] = NEAR_DUNES[i], u = (x / W) * (W < 700 ? 4.4 : 6.6); return H * (y - sway * Math.sin(u + ph) - sway * 0.3 * Math.sin(u * 2.1 + ph * 1.7)); };
  const real = (i, x) => d.y(duneAt(i, d.back(x))) + toH - H;
  const lines = [];
  for (let ty = Math.floor(-y0 / tile) * tile + y0; ty < H; ty += tile) for (let tx = x0 - Math.ceil(x0 / tile) * tile; tx < W; tx += tile) {
    for (const pts of contours) {
      const q = [];
      let top = Infinity, low = -Infinity, l = Infinity, r = -Infinity;
      for (let i = 0; i < pts.length; i += 2) {
        const x = tx + pts[i] * k, y = ty + pts[i + 1] * k;
        q.push([x, y]); top = Math.min(top, y); low = Math.max(low, y); l = Math.min(l, x); r = Math.max(r, x);
      }
      if (low < 0 || top > H || r < 0 || l > W) continue;
      // The lowest lines land first, on the nearest dune.
      const height = clamp(1 - (top + low) / 2 / H), dune = Math.min(2, Math.floor((1 - height) * 2.2 + next() * 0.9));
      lines.push({ dune, wait: height * 0.12, above: near(dune, (l + r) / 2) - (top + low) / 2, q: q.map(([x, y]) => [x, y, near(dune, x)]) });
    }
  }
  const suns = [[330, 745, 50, '#e2ebff', W < 700 ? 0.4 : 0.36, 0.47, W < 700 ? 0.15 : 0.085, 0], [432, 778, 30, '#b0c8ff', W < 700 ? 0.68 : 0.49, 0.545, W < 700 ? 0.085 : 0.05, 0.05]];
  return { draw(p) {
    // The view draws back to where the sign has its dunes while the words come in.
    const back = span(p, 0.6, 0.97);
    paper.style.opacity = span(p, 0, 0.14);
    sky.style.opacity = span(p, 0.14, 0.4);
    deep.style.opacity = back;
    end.style.opacity = span(p, 0.93, 1);
    g.clearRect(0, 0, W, H);
    for (const [x, y, r, colour, nx, ny, nr, late] of suns) {
      const up = span(p, 0.36 + late, 0.6 + late);
      if (!up) continue;
      const sx = mix(nx * W, d.x(x), back), sy = mix(ny * H + (1 - up) * H * 0.42, d.y(y) + toH - H, back), sr = mix(nr * W, r * d.s, back);
      g.fillStyle = '#fff'; g.globalAlpha = 0.1; g.beginPath(); g.arc(sx, sy, sr * 1.45, 0, 7); g.fill();
      g.fillStyle = colour; g.globalAlpha = 1; g.beginPath(); g.arc(sx, sy, sr, 0, 7); g.fill();
    }
    NEAR_DUNES.forEach(([, , , crest], i) => {
      const up = span(p, 0.16 + i * 0.04, 0.4 + i * 0.03);
      if (!up) return;
      const drop = (1 - up) * H * 0.55, at = (x) => mix(near(i, x) + drop, real(i, x), back), floor = H + 20;
      g.fillStyle = mixColour(rgb(NEAR_COLOURS[i]), rgb(DUNE_COLOURS[i]), back);
      g.beginPath(); g.moveTo(-step, floor);
      for (let x = -step; x <= W + step; x += step) g.lineTo(x, at(x));
      g.lineTo(W + step, floor); g.fill();
      // The side of the dune away from the suns.
      const cx = crest * W, cy = at(cx), tall = H * 0.32;
      g.fillStyle = '#0d2c93'; g.globalAlpha = 0.2 * (1 - back);
      g.beginPath(); g.moveTo(cx, cy);
      for (let x = cx; x <= W + step; x += step) g.lineTo(x, at(x));
      g.lineTo(W + step, floor); g.lineTo(cx - W * 0.1, floor);
      g.bezierCurveTo(cx + W * 0.16, cy + tall * 0.75, cx - W * 0.12, cy + tall * 0.4, cx, cy); g.fill();
      g.globalAlpha = 1;
    });
    // The map's bold lines make the trip; the fine ones stay behind on the paper.
    const alpha = span(p, 0.04, 0.14) * (1 - span(p, 0.52, 0.72));
    if (alpha) {
      g.lineJoin = 'round'; g.strokeStyle = mixColour([178, 192, 203], [225, 234, 255], span(p, 0.14, 0.34));
      g.globalAlpha = alpha; g.lineWidth = 2; g.beginPath();
      for (const { q, wait, above } of lines) {
        // Each loop closes into the curve of its dune where it is, then comes down to lie on it.
        const flat = span(p, 0.12 + wait, 0.29 + wait), high = above * (1 - span(p, 0.2 + wait, 0.42 + wait));
        for (let i = 0; i < q.length; i++) { const [x, y, land] = q[i], to = mix(y, land - high, flat); if (i) g.lineTo(x, to); else g.moveTo(x, to); }
      }
      g.stroke();
    }
    g.globalAlpha = 1;
  } };
}

/** JediFy to Lookahead Reader: the nearer sun turns pink and swells until it is the marbled paper. */
function sun(el, { W, H, to, toH }) {
  const gap = add(el, 'gap'), warm = add(el, 'warm'), glow = add(el, 'glow'), disc = add(el, 'disc'), rim = add(el, 'rim'), paper = ground(rim, to, toH);
  const d = desert(W, H), x0 = d.x(330), y0 = d.y(745), r0 = 50 * d.s, far = Math.hypot(W, H) / 2 + 40;
  const mid = Math.min(W, H) * 0.24, g = r0 * 1.9;
  // Sky where the sun was, down to the dune.
  gap.style.cssText = `left:${x0 - g}px;top:${y0 - g}px;width:${g * 2}px;height:${g * 2}px;clip-path:inset(0 0 ${y0 + g - d.y(duneAt(0, 330 / 1920)) - 1}px 0)`;
  // Full-size circles, scaled down. The paper is scaled back up by as much, so it stays put while its edge grows.
  const pale = add(disc, 'pale');
  for (const c of [disc, rim]) c.style.cssText = `width:${far * 2}px;height:${far * 2}px`;
  paper.style.cssText = `width:${W}px;height:${H}px`;
  return { draw(p) {
    const lift = span(p, 0.04, 0.62), x = mix(x0, W / 2, lift), y = mix(y0, H / 2, lift);
    const r = mix(mix(r0, mid, span(p, 0.02, 0.48)), far, part(p, 0.36, 1) ** 2.1);
    gap.style.opacity = part(p, 0.03, 0.06);
    const place = (radius) => `translate3d(${x - far}px,${y - far}px,0) scale(${radius / far})`;
    const inner = Math.max(1, r - mix(0, 14, span(p, 0.3, 0.5))), up = far / inner;
    pale.style.opacity = 1 - span(p, 0.02, 0.32);
    disc.style.transform = place(r);
    rim.style.transform = place(inner);
    paper.style.transform = `translate3d(${far - x * up}px,${far - y * up}px,0) scale(${up})`;
    rim.style.opacity = span(p, 0.24, 0.5);
    glow.style.transform = `translate(${x}px,${y}px) scale(${(r * 2.1) / 200})`;
    glow.style.opacity = span(p, 0.02, 0.3) * 0.8;
    warm.style.opacity = span(p, 0.05, 0.6) * 0.75;
  } };
}

/** Lookahead Reader to Cafe Finder: the page turns, and the tablecloth is under it. */
const OPENING = 'It is a truth universally acknowledged, that a single man in possession of a good fortune, must be in want of a wife. However little known the feelings or views of such a man may be on his first entering a neighbourhood, this truth is so well fixed in the minds of the surrounding families, that he is considered as the rightful property of some one or other of their daughters. ';
function page(el, { W, H, to, toH }) {
  // The next sign shows through a window whose left side is the fold. The window moves and its picture moves back, so neither is painted again.
  const leaf = add(el, 'leaf'), under = ground(leaf, to, toH), g = canvas(el, W, H), small = W < 700, reach = Math.hypot(W, H);
  leaf.style.cssText = `width:${reach * 2}px;height:${reach * 2}px`;
  under.style.cssText = `width:${W}px;height:${H}px`;
  // The back of the page, printed once.
  const back = document.createElement('canvas'), b = back.getContext('2d'), size = small ? 19 : 25, line = size * 1.62, edge = small ? 34 : W * 0.09;
  back.width = W; back.height = H;
  b.fillStyle = '#fdf6e9'; b.fillRect(0, 0, W, H);
  b.fillStyle = '#3a332a'; b.font = `${size}px Georgia, 'Noto Serif', serif`;
  const words = OPENING.repeat(6).split(' ');
  for (let y = H * 0.09, i = 0; y < H * 0.93; y += line) {
    let row = '';
    while (i < words.length && b.measureText(row + words[i]).width < W - edge * 2) row += `${words[i++]} `;
    b.fillText(row, edge, y);
  }
  return { draw(p) {
    // The fold runs from the right edge to the left, leaning as a page does when it is pulled from its lower corner.
    const e = span(p, 0, 1) * 0.55 + part(p, 0, 1) * 0.45, lean = 0.34 * (1 - e) + 0.02, tan = Math.tan(lean);
    const x = mix(W + H * 0.5 * Math.tan(0.36) + 4, -W * 0.06 - H * 0.02, e), at = (y) => x - (y - H / 2) * tan;
    leaf.style.transform = `translate3d(${x}px,${H / 2}px,0) rotate(${lean}rad) translateY(${-reach}px)`;
    under.style.transform = `translate3d(0,${reach}px,0) rotate(${-lean}rad) translate(${-x}px,${-H / 2}px)`;
    g.clearRect(0, 0, W, H);
    // Work along the fold: u points to the right of it, towards the new page.
    g.save(); g.translate(x, H / 2); g.rotate(lean);
    const wide = W * 0.16, shade = g.createLinearGradient(0, 0, wide, 0);
    shade.addColorStop(0, 'rgb(90 35 5 / 0.42)'); shade.addColorStop(0.35, 'rgb(90 35 5 / 0.14)'); shade.addColorStop(1, 'rgb(90 35 5 / 0)');
    g.globalAlpha = 1 - span(p, 0.8, 1); g.fillStyle = shade; g.fillRect(0, -reach, wide, reach * 2);
    g.restore();
    // The turned part is the page's right side, mirrored in the fold. Mirrored twice, its print reads the right way round.
    const c = Math.cos(2 * lean), s = Math.sin(2 * lean), flip = new DOMMatrix([-c, -s, -s, c, 0, 0]), centre = new DOMMatrix().translate(x, H / 2);
    const turned = centre.multiply(flip).multiply(new DOMMatrix().translate(-x, -H / 2)), base = g.getTransform();
    const corner = (px, py) => turned.transformPoint(new DOMPoint(px, py));
    const shape = [[at(0), 0], [W, 0], [W, H], [at(H), H]].filter(([px]) => px <= W + 0.01 || px === W).map(([px, py]) => corner(Math.min(px, W), py));
    if (at(H) < W || at(0) < W) {
      const top = Math.max(0, H / 2 + (x - W) / tan), q = at(0) < W ? shape : [corner(W, top), corner(W, H), corner(at(H), H)];
      g.beginPath(); q.forEach((v, i) => g[i ? 'lineTo' : 'moveTo'](v.x, v.y)); g.closePath();
      // Its free edge, which was the right side of the page, drops a shadow on the page below.
      const from = q.at(-3), end = q.at(-2), deep = small ? 26 : 46;
      g.save(); g.translate(from.x, from.y); g.rotate(Math.atan2(end.y - from.y, end.x - from.x) - Math.PI / 2);
      const shadow = g.createLinearGradient(-deep, 0, 0, 0);
      shadow.addColorStop(0, 'rgb(80 15 45 / 0)'); shadow.addColorStop(0.6, 'rgb(80 15 45 / 0.12)'); shadow.addColorStop(1, 'rgb(80 15 45 / 0.4)');
      g.fillStyle = shadow; g.fillRect(-deep, 0, deep + 1, Math.hypot(end.x - from.x, end.y - from.y)); g.restore();
      g.save(); g.clip();
      g.setTransform(base.multiply(turned).multiply(new DOMMatrix([-1, 0, 0, 1, W, 0])));
      g.drawImage(back, 0, 0);
      g.setTransform(base); g.translate(x, H / 2); g.rotate(lean);
      // Rounded where it bends.
      const bend = W * 0.3, curve = g.createLinearGradient(-bend, 0, 0, 0);
      curve.addColorStop(0, 'rgb(90 60 20 / 0)'); curve.addColorStop(0.55, 'rgb(90 60 20 / 0.16)'); curve.addColorStop(0.82, 'rgb(255 255 255 / 0.5)'); curve.addColorStop(1, 'rgb(90 60 20 / 0.34)');
      g.fillStyle = curve; g.fillRect(-bend, -reach, bend, reach * 2);
      g.restore();
    }
  } };
}

/** Cafe Finder to Game Solvers: a crossword is filled in across the page, word by word. */
const squares = photo('/textures/squared.webp');
function crossword(el, { W, H, to, toH }) {
  // Finished squares and letters stay on their own sheets; only the squares being written are drawn each frame.
  const page = canvas(el, W, H), words = canvas(el, W, H), g = canvas(el, W, H), end = ground(el, to, toH);
  const tile = (W <= 56 * rem() ? 44 : 56) * rem(), size = tile / 18, x0 = (W - tile) / 2 - Math.ceil((W - tile) / 2 / size) * size;
  const cols = Math.ceil((W - x0) / size), rows = Math.ceil(H / size), shift = Math.round(((W - tile) / 2 - x0) / size);
  const cells = growCrossword(cols, rows).map((c) => {
    const start = 0.02 + c.at * 0.72;
    return { ...c, start, stop: start + (c.letter ? 0.24 : 0.07), px: x0 + (c.x + 0.5) * size, py: (c.y + 0.5) * size };
  }).sort((a, b) => a.stop - b.stop);
  for (const c of [words, g]) { c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${size * 0.62}px "Barlow Condensed", sans-serif`; }
  const square = (to, c, s) => {
    if (ready(squares)) to.drawImage(squares, (((c.x - shift) % 18 + 18) % 18) * 50, (c.y % 18) * 50, 50, 50, c.px - s / 2, c.py - s / 2, s, s);
    else { to.fillStyle = '#006f62'; to.fillRect(c.px - s / 2, c.py - s / 2, s, s); }
  };
  words.fillStyle = 'rgb(255 255 255 / 0.75)';
  let done = 0;
  return { draw(p) {
    const at = p * 1.02, gone = 1 - span(p, 0.72, 0.9);
    end.style.opacity = span(p, 0.88, 1);
    words.canvas.style.opacity = gone;
    while (done < cells.length && cells[done].stop <= at) {
      const c = cells[done++];
      square(page, c, size + 0.6);
      if (c.letter) words.fillText(c.letter, c.px, c.py + size * 0.04);
    }
    // Scrolling back up takes them off again.
    while (done > 0 && cells[done - 1].stop > at) {
      const c = cells[--done];
      for (const sheet of [page, words]) sheet.clearRect(c.px - size / 2, c.py - size / 2, size, size);
    }
    g.clearRect(0, 0, W, H);
    for (let i = done; i < cells.length; i++) {
      const c = cells[i], t = part(at, c.start, c.start + 0.07);
      if (!t) continue;
      const s = (size + 0.6) * (0.5 + 0.5 * smooth(t)), x = c.px, y = c.py;
      // Written in white first, then the ink of the page comes up.
      const ink = c.letter ? part(at, c.start + 0.1, c.start + 0.24) : 1;
      if (ink < 1) { g.fillStyle = '#fff'; g.fillRect(x - s / 2, y - s / 2, s, s); }
      if (ink > 0) { g.globalAlpha = ink; square(g, c, s); g.globalAlpha = 1; }
      if (c.letter) {
        g.strokeStyle = '#006f62'; g.globalAlpha = 1 - ink; g.lineWidth = 1.5; g.strokeRect(x - s / 2 + 0.75, y - s / 2 + 0.75, s - 1.5, s - 1.5);
        g.globalAlpha = t * gone * mix(1, 0.75, ink); g.fillStyle = mixColour([0, 111, 98], [255, 255, 255], ink); g.fillText(c.letter, x, y + size * 0.04);
        g.globalAlpha = 1;
      }
    }
  } };
}

/** Game Solvers to About me: snow falls, settles on the puzzle's buttons, and drifts up over it. */
const snowPhoto = photo('/about/snow.webp');
function snow(el, { W, H, from, fromH, toH }) {
  const g = canvas(el, W, H), next = random(11), small = W < 700;
  const flakes = Array.from({ length: small ? 90 : 190 }, () => { const near = next(); return { x: next() * W, y: next(), r: 1 + near * near * 5, v: 0.7 + near * 1.5, sway: next() * 7 }; });
  // The next sign's snow, once, at screen size.
  const field = document.createElement('canvas');
  field.width = W; field.height = H;
  let painted = false;
  const paint = () => {
    if (painted || !ready(snowPhoto)) return;
    const f = field.getContext('2d'), s = Math.max(W / snowPhoto.naturalWidth, toH / snowPhoto.naturalHeight), w = snowPhoto.naturalWidth * s, h = snowPhoto.naturalHeight * s;
    f.drawImage(snowPhoto, (W - w) / 2, (toH - h) / 2, w, h);
    const m = f.createLinearGradient(0, 0, 0, toH * 0.22);
    m.addColorStop(0, 'transparent'); m.addColorStop(1, '#000');
    f.globalCompositeOperation = 'destination-in'; f.fillStyle = m; f.fillRect(0, 0, W, H);
    f.globalCompositeOperation = 'destination-over'; f.fillStyle = '#fff'; f.fillRect(0, 0, W, H);
    painted = true;
  };
  snowPhoto.decode().then(() => whenCalm(paint), () => {});
  const top = from.getBoundingClientRect().top, offset = H - fromH;
  const ledges = [...from.querySelectorAll('.btn, .card, .modes')].map((b) => b.getBoundingClientRect()).filter((r) => r.width)
    .map((r) => ({ x: r.left + 5, y: r.top - top + offset + 2, w: r.width - 10, bump: next() * 6 })).filter((r) => r.y > 0 && r.y < H);
  const bumps = [[0.9, 0.3, 0.5], [2.3, 1.9, 0.28], [5.1, 4.2, 0.12], [11, 0.8, 0.05]];
  const drift = (x, p) => { let b = 0; for (const [f, ph, a] of bumps) b += a * Math.sin((x / Math.max(W, 700)) * f * 6.28 + ph + p * 0.8); return b; };
  return { draw(p) {
    paint();
    g.clearRect(0, 0, W, H);
    const cap = span(p, 0.1, 0.5);
    g.fillStyle = '#fff';
    if (cap > 0) for (const { x, y, w, bump } of ledges) {
      const h = cap * 11, n = Math.max(2, Math.round(w / 26));
      g.beginPath(); g.moveTo(x, y);
      for (let i = 0; i < n; i++) g.quadraticCurveTo(x + (w * (i + 0.5)) / n, y - h * (1.3 + 0.5 * Math.sin(i * 2.4 + bump)), x + (w * (i + 1)) / n, y - (i < n - 1 ? h * 0.45 : 0));
      g.fill();
    }
    g.globalAlpha = part(p, 0, 0.1);
    for (const f of flakes) {
      const y = ((f.y + p * f.v * 1.6) % 1.1) * H - 10, x = f.x + Math.sin(p * 9 + f.sway) * 16;
      g.beginPath(); g.arc(x, y, f.r, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
    const high = H * 0.17, level = mix(H + high * 1.2, -high * 1.2, part(p, 0.1, 1) ** 1.35);
    const edge = (lift) => { g.beginPath(); g.moveTo(-10, H + 10); for (let x = -10; x <= W + 14; x += 14) g.lineTo(x, level + drift(x, p) * high - lift); g.lineTo(W + 14, H + 10); g.closePath(); };
    g.fillStyle = 'rgb(255 255 255 / 0.45)'; edge(high * 0.13); g.fill();
    g.save(); edge(0); g.clip();
    if (painted) g.drawImage(field, 0, 0, W, H); else g.fillRect(0, 0, W, H);
    g.restore();
    g.strokeStyle = '#fff'; g.lineWidth = 7; edge(-2); g.stroke();
  } };
}

/** About me to Get in touch: the sun goes down on the snow, and the mountains stand up against the night. */
function night(el, { W, H, to, toH }) {
  const tint = add(el, 'tint'), sky = add(el, 'sky'), ridge = add(el, 'ridge', 'img'), end = ground(el, to, toH);
  const wide = Math.max(W, 75 * rem());
  ridge.alt = ''; ridge.src = '/textures/ridge.webp';
  ridge.style.cssText = `width:${wide}px;left:${(W - wide) / 2}px`;
  return { draw(p) {
    tint.style.opacity = span(p, 0, 0.42);
    sky.style.opacity = span(p, 0.3, 0.8);
    ridge.style.transform = `translate3d(0,${(1 - span(p, 0.12, 0.86)) * 105}%,0)`;
    end.style.opacity = span(p, 0.8, 1);
  } };
}

export const SCENES = [['map', map, { length: 0.6 }], ['dunes', dunes, { take: 0.62, over: true }], ['sun', sun], ['page', page], ['crossword', crossword], ['snow', snow], ['night', night]];
