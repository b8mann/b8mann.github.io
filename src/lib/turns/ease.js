export const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
/** How far p has got from a to b, 0 to 1. */
export const part = (p, a, b) => clamp((p - a) / (b - a));
export const smooth = (t) => t * t * (3 - 2 * t);
export const span = (p, a, b) => smooth(part(p, a, b));
export const mix = (a, b, t) => a + (b - a) * t;
export const mixColour = (a, b, t) => `rgb(${a.map((v, i) => Math.round(mix(v, b[i], t))).join(' ')})`;

/** The same numbers on every visit. */
export const random = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const WORDS = ['CLUES', 'SUDOKU', 'WORDLE', 'PANGRAM', 'LOGIC', 'SOLVE', 'GUESS', 'HINT', 'PROOF', 'ALPHA'];
/** Fill a grid the way a crossword grows: each word crosses one already there. Returns every cell with its turn, 0 to 1. */
export function growCrossword(cols, rows, seed = 7) {
  const next = random(seed), pick = (a) => a[Math.floor(next() * a.length)];
  const cells = new Map(), key = (x, y) => y * cols + x, total = cols * rows;
  const inside = (x, y) => x >= 0 && y >= 0 && x < cols && y < rows;
  const put = (x, y, letter = '') => { if (inside(x, y) && !cells.has(key(x, y))) cells.set(key(x, y), { x, y, letter, at: cells.size }); };
  const cx = cols >> 1, cy = rows >> 1;
  [...'PUZZLE'].forEach((l, i) => put(cx - 3 + i, cy, l));
  for (let tries = 0; tries < total * 3 && cells.size < total * 0.7; tries++) {
    const from = pick([...cells.values()]), word = pick(WORDS), across = next() < 0.5;
    const at = word.indexOf(from.letter);
    if (from.letter && at < 0) continue;
    const start = Math.max(0, at), spots = [...word].map((l, i) => [from.x + (across ? i - start : 0), from.y + (across ? 0 : i - start), l]);
    // Letters must agree where words cross.
    if (spots.some(([x, y, l]) => { const c = inside(x, y) && cells.get(key(x, y)); return c && c !== from && c.letter !== l; })) continue;
    spots.forEach(([x, y, l]) => put(x, y, l));
  }
  // What is left fills from the middle out.
  const rest = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (!cells.has(key(x, y))) rest.push([x, y, Math.hypot(x - cx, (y - cy) * 1.4) + next() * 4]);
  const placed = [...cells.values()], n = placed.length;
  const out = placed.map((c) => ({ ...c, at: (c.at / n) * 0.85 }));
  const far = Math.max(1, ...rest.map((r) => r[2]));
  for (const [x, y, d] of rest) out.push({ x, y, letter: '', at: 0.3 + 0.7 * (d / far) });
  return out;
}
