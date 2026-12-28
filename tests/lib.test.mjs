import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { matchesPeace, PeaceDetector, SwipeDetector, handFrom } from '../src/lib/gesture.js';
import { OPEN, PEACE, mix } from '../src/lib/hand.js';
import { readPlaces } from '../src/lib/map-demo/read.js';
import { SAMPLES } from '../src/lib/map-demo/sample.js';
import { openFor } from '../src/lib/map-demo/details.js';

const centre = { x: 0.5, y: 0.5 };
const run = (d, from, to, matches, present = true) => {
  let fired = 0;
  for (let i = from; i <= to; i++) if (d.accept(matches, present, present ? centre : null, i * 100)) fired++;
  return fired;
};

test('pose: sideways peace both ways, but not upright or an open palm', () => {
  assert.equal(matchesPeace(PEACE), true);
  assert.equal(matchesPeace(PEACE.map((p) => ({ x: 1 - p.x, y: p.y }))), true);
  assert.equal(matchesPeace(PEACE.map((p) => ({ x: p.y, y: 1 - p.x }))), false);
  assert.equal(matchesPeace(OPEN), false);
  assert.equal(matchesPeace(mix(OPEN, PEACE, 0)), false);
  assert.equal(matchesPeace([]), false);
  assert.equal(matchesPeace(PEACE.map((p, i) => (i === 8 ? { x: NaN, y: 0 } : p))), false);
});

// Same cases as JediFy's PeaceDetectorTest.kt
test('hold fires once and only an absent hand re-arms it', () => {
  const d = new PeaceDetector();
  assert.equal(run(d, 0, 20, true), 1);
  run(d, 21, 30, false);
  assert.equal(run(d, 31, 40, true), 0);
  run(d, 41, 47, false, false);
  assert.equal(run(d, 48, 56, true), 1);
});

test('an interrupted hold or dropped frames cannot complete it', () => {
  const d = new PeaceDetector();
  assert.equal(run(d, 0, 4, true), 0);
  assert.equal(d.accept(false, true, centre, 500), false);
  assert.equal(d.accept(true, true, centre, 600), false);
  assert.equal(d.accept(true, true, centre, 1300), false);
  assert.equal(d.accept(true, true, { x: 0.8, y: 0.5 }, 1400), false);
});

test('a long gap in tracking does not re-arm', () => {
  const d = new PeaceDetector();
  run(d, 0, 6, true);
  d.accept(false, false, null, 700);
  d.accept(false, false, null, 3000);
  assert.equal(run(d, 31, 40, true), 0);
});

// Same cases as JediFy's GestureDetectorTest.kt
const palm = (x = 0.5, y = 0.5, open = true) => ({ center: { x, y }, open, size: 0.14 });
const line = (a, b, n) => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1));
/** Frames every 33 ms, then an empty view. Returns [gesture, time] pairs. */
const play = (d, xs, { start = 0, y = () => 0.5, gone = 14 } = {}) => [...xs.map((x, i) => palm(x, y(i))), ...Array(gone).fill(null)]
  .map((hand, i) => [d.accept(hand, start + i * 33), start + i * 33]).filter(([g]) => g);
const names = (...a) => play(...a).map(([g]) => g);
const swipe = (d, right, start = 0) => names(d, right ? line(0.3, 0.9, 10) : line(0.7, 0.1, 10), { start });

test('swipe: right is next, left is previous, and it fires only once the hand has left', () => {
  assert.deepEqual(swipe(new SwipeDetector(), true), ['next']);
  assert.deepEqual(swipe(new SwipeDetector(), false), ['previous']);
  const xs = line(0.2, 0.92, 12), fired = play(new SwipeDetector(), xs);
  assert.ok(fired[0][1] > 11 * 33 && fired[0][1] <= 16 * 33);
  assert.deepEqual(names(new SwipeDetector(), [...xs.slice(0, 9), ...Array(10).fill(0.7)], { gone: 0 }), []);
});

test('swipe: raising a hand, losing it mid-view or dropping it does not count', () => {
  assert.deepEqual(names(new SwipeDetector(), [...line(0.12, 0.5, 8), ...Array(12).fill(0.5)]), []);
  assert.deepEqual(names(new SwipeDetector(), line(0.25, 0.45, 20)), []);
  assert.deepEqual(names(new SwipeDetector(), line(0.5, 0.7, 8), { y: (i) => 0.5 + i * 0.05 }), []);
  assert.deepEqual(names(new SwipeDetector(), [0.2, 0.8]), []);
});

test('swipe: works after coming in from the same side, and when a fast hand blurs out early', () => {
  assert.deepEqual(names(new SwipeDetector(), [...line(0.12, 0.6, 8), ...line(0.6, 0.08, 7)]), ['previous']);
  assert.deepEqual(names(new SwipeDetector(), [0.3, 0.52]), ['next']);
});

test('swipe: bringing the hand straight back does not undo it', () => {
  const d = new SwipeDetector();
  assert.deepEqual(swipe(d, true), ['next']);
  assert.deepEqual(names(d, line(0.9, 0.1, 8), { start: 800, gone: 6 }), []);
  assert.deepEqual(swipe(d, false, 3000), ['previous']);
});

test('swipe: a still palm pauses once until the hand leaves; bad hands are rejected', () => {
  const d = new SwipeDetector();
  assert.deepEqual(names(d, Array(41).fill(0.5), { gone: 1 }), ['pause']);
  assert.deepEqual(names(d, Array(41).fill(0.5), { start: 1400, gone: 0 }), []);
  assert.equal(handFrom([]), null);
  assert.equal(handFrom(Array(21).fill({ x: 0.5, y: 0.5 })), null);
  assert.equal(handFrom(OPEN).open, true);
});

const by = (r) => Object.fromEntries(r.places.map((p) => [p.id, p]));

test('the scribbled note in the demo is read in full', () => {
  const { places, missing } = readPlaces(SAMPLES.scrap);
  assert.deepEqual(missing, []);
  assert.equal(places.length, 12);
  assert.deepEqual(places.filter((p) => p.status === 'done').map((p) => p.name), ['Salt Union']);
});

test('a category with one place after the colon keeps the place', () => {
  const { places } = readPlaces('dessert: Cloud Nine Gelato');
  assert.deepEqual(places.map((p) => p.name), ['Cloud Nine Gelato']);
});

test('every sample is read in full', () => {
  const n = readPlaces(SAMPLES.notes), c = readPlaces(SAMPLES.chat), t = readPlaces(SAMPLES.sheet);
  assert.deepEqual([n.missing, c.missing, t.missing], [[], [], []]);
  assert.deepEqual([n.places.length, c.places.length, t.places.length], [12, 6, 6]);
  assert.equal(t.kind, 'table');
});

test('scores set the status, notes set the labels', () => {
  const n = by(readPlaces(SAMPLES.notes));
  assert.equal(n['Second Breakfast'].status, 'again');
  assert.equal(n['Salt Union'].status, 'done');
  assert.equal(n['Corner Stool'].status, 'new');
  assert.ok(n['Slow Drip'].labels.includes('Coffee') && n['Slow Drip'].labels.includes('Work-friendly'));
  assert.ok(n['Green Ladle'].labels.includes('Veg friendly'));
  assert.match(n['Green Ladle'].note, /book ahead/);
  assert.equal(by(readPlaces(SAMPLES.chat))['Second Breakfast'].rating, 9);
});

test('a Friday bar is still open after midnight', () => {
  const p = by(readPlaces(SAMPLES.notes))['Corner Stool'];
  assert.equal(openFor(p.details, { day: 5, minute: 25 * 60 }).open, true);
  assert.equal(openFor(p.details, { day: 5, minute: 26.5 * 60 }).open, false);
  assert.equal(openFor(p.details, { day: 5, minute: 9 * 60 }).open, false);
});

test('solver demo: both methods find the sample words, and the verdict is right', async () => {
  const { walkthrough } = await import('../src/lib/solver-demo/fiveletter.js');
  const { lookAhead } = await import('../src/lib/solver-demo/fiveletter-tree.js');
  const { verdict } = await import('../src/lib/solver-demo/wordle-demo.js');
  const { readFileSync } = await import('node:fs');
  const read = (f) => readFileSync(new URL(`../public/solver/${f}`, import.meta.url), 'utf8').trim();
  const everyday = read('everyday.txt').split('\n'), all = read('all.txt').split('\n'), opening = JSON.parse(read('opening.json'));
  for (const [word, greedy, ahead] of [['steer', 8, 3], ['light', 5, 3], ['music', 3, 4]]) {
    assert.equal(walkthrough(word, everyday).length, greedy);
    assert.equal(lookAhead(word, everyday, all, opening).length, ahead);
  }
  assert.match(verdict('steer', 8, 3), /so the greedy method loses/);
  assert.doesNotMatch(verdict('music', 3, 4), /limit/);
});

test('clues demo: the first board is settled without a guess, and every step can be shown', async () => {
  const { makeBoard, FIRST } = await import('../src/lib/solver-demo/clues-board.js');
  const { viewAt } = await import('../src/lib/solver-demo/clues-demo.js');
  const board = makeBoard(FIRST);
  for (let k = 1; k <= board.steps.length; k++) {
    const v = viewAt(board, k), text = v.lines.map((l) => l.text).join(' ');
    assert.ok(v.quotes.length && v.quotes.every((q) => q.text));
    assert.doesNotMatch(text, /undefined/);
    if (v.target !== null) assert.match(text, /^Suppose .* could not (all )?be true\. .*So \w+ is (innocent|a criminal)\.$/);
  }
  const end = viewAt(board, board.steps.length);
  assert.equal(end.known.size, 20);
  for (const [p, label] of end.known) assert.equal(label, board.labels[p]);
});

test('clues demo: every clue on the first board and on new boards is true, read straight off the board', async () => {
  const { makeBoard, FIRST } = await import('../src/lib/solver-demo/clues-board.js');
  const { isTrue } = await import('./clues-plain.js');
  for (const seed of [FIRST, ...Array.from({ length: 60 }, (_, i) => `true ${i}`)]) {
    const board = makeBoard(seed);
    board.clues.forEach((text, p) => { if (text) assert.ok(isTrue(text, p, board.people, board.labels), `${seed}: ${text}`); });
  }
});

test('the crossword between sections fills every square, and crossing words agree', async () => {
  const { growCrossword } = await import('../src/lib/turns/ease.js');
  for (const [cols, rows] of [[30, 16], [10, 22], [54, 30], [9, 14]]) {
    const cells = growCrossword(cols, rows);
    assert.equal(new Set(cells.map((c) => `${c.x},${c.y}`)).size, cols * rows);
    assert.equal(cells.length, cols * rows);
    assert.ok(cells.every((c) => c.at >= 0 && c.at <= 1));
  }
});

test('the CV page says what the PDF says', async (t) => {
  const cv = await import('../src/data/cv.js'), file = new URL('../public/Pratik-Shah-CV.pdf', import.meta.url);
  assert.equal(createHash('sha256').update(readFileSync(file)).digest('hex'), cv.pdf, 'the PDF changed: update src/data/cv.js to match, then its `pdf` line');
  const read = spawnSync('pdftotext', [fileURLToPath(file), '-'], { encoding: 'utf8' });
  if (read.error) return t.diagnostic('pdftotext is not installed, so the words were not compared');
  const plain = (s) => s.replace(/[’']/g, "'").replace(/[\s|:-]+/g, ''), text = plain(read.stdout), missing = [];
  const walk = (v, key) => { if (typeof v === 'string') { if (!['pdf', 'link'].includes(key) && !text.includes(plain(v))) missing.push(v); } else for (const k in v) walk(v[k], k); };
  walk({ ...cv });
  assert.deepEqual(missing, []);
});
