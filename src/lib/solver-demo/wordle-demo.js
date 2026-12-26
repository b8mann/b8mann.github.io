// Two ways to solve the same hidden word, side by side. The solvers are the project's own.
import { RIGHT, ELSEWHERE, walkthrough } from './fiveletter.js';
import { lookAhead } from './fiveletter-tree.js';

export const TRIES = 6;
const CLASS = { [RIGHT]: 'right', [ELSEWHERE]: 'elsewhere' };
const NAMES = { 0: 'not in the word', [RIGHT]: 'right place', [ELSEWHERE]: 'wrong place' };
const times = (n) => `${n} ${n === 1 ? 'guess' : 'guesses'}`;

/** One sentence on how the two methods did, given how many guesses each needed. */
export function verdict(word, greedy, ahead) {
  const missed = [greedy > TRIES && 'the greedy method', ahead > TRIES && 'looking ahead'].filter(Boolean);
  const lost = missed.length === 2 ? ' Both miss the limit of six.' : missed.length ? ` That is past the limit of six, so ${missed[0]} loses.` : '';
  if (greedy === ahead) return `Both find “${word}” in ${times(greedy)}.${lost}`;
  return `Looking ahead finds “${word}” in ${times(ahead)}. Greedy takes ${greedy}.${lost}`;
}

let data;
function load() {
  const get = async (file) => {
    const r = await fetch(`/solver/${file}`);
    if (!r.ok) throw new Error(`${file}: ${r.status}`);
    return r.text();
  };
  data ??= Promise.all([get('everyday.txt'), get('all.txt'), get('opening.json')])
    .then(([everyday, all, opening]) => ({ everyday: everyday.trim().split('\n'), all: all.trim().split('\n'), opening: JSON.parse(opening) }));
  data.catch(() => { data = undefined; });
  return data;
}

export function mountWordleDemo(root) {
  const form = root.querySelector('form'), input = root.querySelector('input'), status = root.querySelector('[data-status]');
  const boards = ['greedy', 'ahead'].map((k) => [...root.querySelectorAll(`[data-board="${k}"] li`)]);
  const picks = [...root.querySelectorAll('[data-word]')];
  let timer, asked = 0;

  function paint(row, turn) {
    const [word, left] = row.children;
    [...word.children].forEach((tile, i) => {
      tile.textContent = turn ? turn.guess[i] : '';
      tile.className = turn ? CLASS[turn.marks[i]] ?? 'absent' : '';
    });
    if (turn) {
      word.setAttribute('role', 'img');
      word.setAttribute('aria-label', [...turn.guess].map((l, i) => `${l}, ${NAMES[turn.marks[i]]}`).join('; '));
    } else {
      word.removeAttribute('role');
      word.removeAttribute('aria-label');
    }
    left.textContent = !turn ? '' : turn.marks.every((m) => m === RIGHT) ? 'Found' : turn.after.toLocaleString('en');
  }

  async function solve(word, animate) {
    const mine = ++asked;
    clearTimeout(timer);
    let d;
    try { d = await load(); } catch {
      if (mine === asked) status.textContent = 'The word list did not load. Check your connection and try again.';
      return;
    }
    if (mine !== asked) return;
    if (!d.all.includes(word)) {
      status.textContent = /^[a-z]{5}$/.test(word) ? `“${word}” is not in the dictionary. Try another word.` : 'Type five letters, A to Z.';
      return;
    }
    for (const b of picks) b.setAttribute('aria-pressed', String(b.dataset.word === word));
    const runs = [walkthrough(word, d.everyday), lookAhead(word, d.everyday, d.all, d.opening)];
    boards.flat().forEach((row) => paint(row));
    const done = () => { status.textContent = verdict(word, runs[0].length, runs[1].length); };
    const show = (k) => boards.forEach((rows, b) => { if (runs[b][k]) paint(rows[k], runs[b][k]); });
    const last = Math.min(TRIES, Math.max(...runs.map((r) => r.length)));
    if (!animate || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      for (let k = 0; k < last; k++) show(k);
      return done();
    }
    status.textContent = 'Solving. Neither method can see the word, only the marks.';
    const step = (k) => {
      if (k === last) return done();
      show(k);
      timer = setTimeout(step, 550, k + 1);
    };
    step(0);
  }

  form.addEventListener('submit', (e) => { e.preventDefault(); solve(input.value.trim().toLowerCase(), true); });
  for (const b of picks) b.addEventListener('click', () => { input.value = b.dataset.word; solve(b.dataset.word, true); });
  solve(input.value, false);
}
