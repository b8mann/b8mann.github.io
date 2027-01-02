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

/** The front of the book, drawn once: cloth boards, a stamped frame, and JediFy's two suns. */
function boards(c) {
  const w = c.width = 620, h = c.height = Math.round(620 / 0.72), g = c.getContext('2d'), next = random(7);
  g.fillStyle = '#7c1b45'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) { g.fillStyle = i % 2 ? 'rgb(255 190 215 / 0.05)' : 'rgb(40 0 20 / 0.08)'; const x = next() * w, y = next() * h; if (i % 3) g.fillRect(x, y, 26, 1); else g.fillRect(x, y, 1, 26); }
  // The groove where the cover bends.
  const hinge = g.createLinearGradient(0, 0, 70, 0);
  hinge.addColorStop(0, 'rgb(30 0 15 / 0.35)'); hinge.addColorStop(0.5, 'rgb(30 0 15 / 0.05)'); hinge.addColorStop(0.68, 'rgb(30 0 15 / 0.5)'); hinge.addColorStop(0.8, 'rgb(255 190 215 / 0.18)'); hinge.addColorStop(1, 'rgb(255 190 215 / 0)');
  g.fillStyle = hinge; g.fillRect(0, 0, 70, h);
  g.strokeStyle = g.fillStyle = '#ffd6e4'; g.lineWidth = 5; g.strokeRect(96, 44, w - 140, h - 88); g.lineWidth = 2; g.strokeRect(108, 56, w - 164, h - 112);
  const mid = 96 + (w - 140) / 2;
  g.beginPath(); g.arc(mid - 32, 250, 66, 0, 7); g.fill(); g.beginPath(); g.arc(mid + 72, 284, 28, 0, 7); g.fill();
  g.lineWidth = 4; g.lineCap = 'round';
  for (const [y, a] of [[342, 15], [366, 11]]) { g.beginPath(); for (let x = mid - 150; x <= mid + 150; x += 6) g.lineTo(x, y + Math.sin((x - mid) / 48 + y) * a); g.stroke(); }
  g.textAlign = 'center'; g.font = `600 62px Georgia, 'Noto Serif', serif`;
  g.fillText('Pride', mid, 500); g.fillText('and Prejudice', mid, 574);
  g.font = `34px Georgia, 'Noto Serif', serif`; g.fillText('Jane Austen', mid, 720);
}

/** JediFy to Raconteur Reader: a book rises out of the dunes and its cover opens on the marbled endpaper. */
function book(el, { W, H, to, toH }) {
  const dusk = add(el, 'dusk'), tome = add(el, 'tome');
  // Built a little larger than it is when closed, and scaled up from there: layers as big as the last frame are too heavy.
  const ph = Math.round(Math.min(H * 0.62, (W * 0.7) / 0.72) * 1.3), pw = Math.round(ph * 0.72), edge = pw * 0.018;
  const closed = 1 / 1.3, full = (Math.max(W, H * 0.72) * 1.14) / pw;
  const box = (e, grow = 0) => { e.style.cssText = `left:${-pw / 2 - grow}px;top:${-ph / 2 - grow}px;width:${pw + grow * 2}px;height:${ph + grow * 2}px`; return e; };
  const block = box(add(tome, 'block'), edge), leaf = box(add(tome, 'leaf')), paper = ground(leaf, to, toH), gutter = add(leaf, 'gutter');
  // Two single-sided covers, never both showing: one that turns over in 3D costs several times as much.
  const front = box(add(tome, 'front', 'canvas'), edge), inside = box(add(tome, 'inside'), edge), deep = `perspective(${pw * 2.6}px)`;
  paper.style.cssText = `width:${W}px;height:${H}px`;
  boards(front);
  block.style.setProperty('--edge', `${edge}px`);
  const show = (e, on) => { e.style.visibility = on ? 'visible' : 'hidden'; };
  return { draw(p) {
    const rise = span(p, 0, 0.34), open = span(p, 0.32, 0.8), near = part(p, 0.46, 1) ** 1.7, turn = open * 176;
    // Pulled towards the middle of the open book while both halves show.
    const aside = Math.min((pw * closed) / 2, W * 0.13) * span(p, 0.33, 0.56) * (1 - span(p, 0.6, 0.94));
    // It is straight before it opens, so the window onto the paper is never cut at an angle.
    const k = mix(closed * mix(0.8, 1, rise), full, near), x = W / 2 + aside, y = mix(H + ph * closed * 0.62, H / 2, rise), tilt = -0.16 * (1 - span(p, 0.06, 0.32));
    tome.style.transform = `translate(${x}px,${y}px) rotate(${tilt}rad) scale(${k})`;
    show(leaf, open > 0); show(front, turn < 90);
    show(inside, turn >= 90 && x - (pw / 2) * k > 0);
    if (open > 0) {
      // The window moves and its picture moves back, so the endpaper is already where the next sign has it.
      paper.style.transform = `translate(${pw / 2}px,${ph / 2}px) scale(${1 / k}) translate(${-x}px,${-y}px)`;
      gutter.style.opacity = 1 - span(p, 0.55, 0.96);
      if (turn < 90) front.style.transform = `${deep} rotateY(${-turn}deg)`; else inside.style.transform = `${deep} rotateY(${180 - turn}deg)`;
    } else front.style.transform = 'none';
    dusk.style.opacity = span(p, 0, 0.4) * 0.6;
  } };
}

/** Raconteur Reader to Cafe Finder: a tablecloth is thrown over the page, ripples, and settles flat. */
const napkin = photo('/textures/napkin.webp');
function cloth(el, { W, H, to, toH }) {
  // Upright strips, each slid and slanted to meet the next, so the whole cloth bends without being painted again.
  const n = W < 700 ? 16 : 24, wide = Math.ceil(W / n), tall = Math.round(H * 1.2), tile = 56 * rem(), size = Math.max(W, 620);
  const wave = (u, t) => Math.sin(u * 5.2 + t) * 0.62 + Math.sin(u * 11.3 - t * 1.4 + 1) * 0.3;
  // The hem's shadow: soft, so an eighth of the size is enough, and only a band that follows the hem down.
  const shade = add(el, 'shade', 'canvas'), g = shade.getContext('2d'), deep = 232;
  shade.width = Math.ceil(W / 8); shade.height = deep / 8;
  // Each strip is a picture drawn once, folds and hem included: as an element with a background, Chrome repainted it every frame.
  const scale = Math.min(devicePixelRatio || 1, 1.5);
  const strips = Array.from({ length: n }, (_, i) => {
    const s = add(el, 'strip', 'canvas');
    s.width = Math.ceil((wide + 1) * scale); s.height = Math.ceil(tall * scale);
    s.style.cssText = `left:${i * wide}px;width:${wide + 1}px;height:${tall}px`;
    return s;
  });
  function weave() {
    strips.forEach((s, i) => {
      const g = s.getContext('2d'), x = i * wide, folds = g.createLinearGradient(0, 0, wide, 0);
      g.scale(s.width / (wide + 1), s.height / tall);
      g.fillStyle = '#ff8a4c'; g.fillRect(0, 0, wide + 1, tall);
      for (let top = 0; top < tall; top += tile) for (let left = (W - tile) / 2 - Math.ceil((W - tile) / 2 / tile) * tile; left < W; left += tile) if (left < x + wide + 1 && left + tile > x) g.drawImage(napkin, left - x, top, tile, tile);
      for (let q = 0; q <= 4; q++) {
        const at = (x + (q * wide) / 4) / size, slope = wave(at + 0.012, 1.6) - wave(at - 0.012, 1.6);
        folds.addColorStop(q / 4, slope < 0 ? `rgb(255 240 220 / ${Math.min(0.4, -slope * 2.6)})` : `rgb(110 35 0 / ${Math.min(0.36, slope * 2.1)})`);
      }
      g.fillStyle = folds; g.fillRect(0, 0, wide + 1, tall);
      g.fillStyle = 'rgb(150 55 10 / 0.4)'; g.fillRect(0, tall - 14, wide + 1, 1.5);
      g.fillStyle = 'rgb(255 235 215 / 0.8)'; g.fillRect(0, tall - 2, wide + 1, 2);
    });
  }
  napkin.decode().then(weave, () => {});
  const end = ground(el, to, toH);
  return { draw(p) {
    const fall = span(p, 0, 0.92) * 0.6 + part(p, 0, 0.92) * 0.4, loose = span(p, 0, 0.2) * (1 - span(p, 0.6, 0.95));
    const hang = mix(-H * 0.1, tall, fall), high = Math.min(H * 0.075, 70) * loose, t = p * 3.2;
    const hem = (x) => hang + wave(x / size, t) * high;
    strips.forEach((s, i) => {
      const a = hem(i * wide), b = hem((i + 1) * wide);
      s.style.transform = `matrix(1,${(b - a) / wide},0,1,0,${a - tall})`;
    });
    shade.style.transform = `translateY(${hang - deep / 2}px)`;
    if (hang < H + deep) {
      g.clearRect(0, 0, shade.width, shade.height);
      g.strokeStyle = 'rgb(70 10 40 / 0.1)';
      for (const thick of [2, 4, 6, 8]) { g.lineWidth = thick; g.beginPath(); for (let x = -2; x <= shade.width + 2; x += 2) g.lineTo(x, (hem(x * 8) - hang + deep / 2) / 8); g.stroke(); }
    }
    end.style.opacity = span(p, 0.82, 1);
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

export const SCENES = [['map', map, { length: 0.6 }], ['dunes', dunes, { take: 0.62, over: true }], ['book', book], ['cloth', cloth], ['crossword', crossword], ['snow', snow], ['night', night]];
