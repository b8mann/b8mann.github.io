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
const swipe = (d, right, start = 0) => [0, 1, 2, 3, 4, 5].map((i) => d.accept(palm(right ? 0.2 + i * 0.06 : 0.8 - i * 0.06), start + i * 100)).filter(Boolean);
const times = (n, f) => Array.from({ length: n }, (_, i) => f(i)).filter(Boolean);

test('swipe: right is next, left is previous, and moving never also pauses', () => {
  const d = new SwipeDetector();
  assert.deepEqual(swipe(d, true), ['next']);
  assert.deepEqual(times(25, (i) => d.accept(palm(), 600 + i * 100)), []);
  assert.deepEqual(swipe(new SwipeDetector(), false), ['previous']);
});

test('swipe: a still palm pauses once until the hand leaves', () => {
  const d = new SwipeDetector();
  assert.deepEqual(times(41, (i) => d.accept(palm(), i * 100)), ['pause']);
  d.accept(null, 4100); d.accept(null, 4500);
  assert.deepEqual(times(11, (i) => d.accept(palm(), 4600 + i * 100)), ['pause']);
});

test('swipe: vertical motion, jitter and dropped frames are ignored', () => {
  const v = new SwipeDetector(), j = new SwipeDetector(), g = new SwipeDetector();
  assert.deepEqual(times(6, (i) => v.accept(palm(0.5, 0.2 + i * 0.06, false), i * 100)), []);
  assert.deepEqual(times(31, (i) => j.accept(palm(i % 2 ? 0.52 : 0.48, 0.5, false), i * 100)), []);
  g.accept(palm(0.2), 0); g.accept(palm(0.25), 100);
  assert.equal(g.accept(palm(0.7), 700), null);
});

test('swipe: a brief loss of tracking does not re-arm; bad hands are rejected', () => {
  const d = new SwipeDetector();
  swipe(d, true);
  d.accept(null, 2000);
  assert.deepEqual(swipe(d, false, 2100), []);
  d.accept(null, 3000);
  assert.deepEqual(swipe(d, false, 3500), ['previous']);
  assert.equal(handFrom([]), null);
  assert.equal(handFrom(Array(21).fill({ x: 0.5, y: 0.5 })), null);
  assert.equal(handFrom(OPEN).open, true);
});

const by = (r) => Object.fromEntries(r.places.map((p) => [p.id, p]));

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
