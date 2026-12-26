// JavaScript ports of JediFy's GestureDetector.kt (swipes and held palm) and PeaceDetector.kt, v0.3.0.
// Points are MediaPipe's 21 hand landmarks, with x and y from 0 to 1.

export function matchesPeace(points, aspect = 1) {
  if (points.length !== 21) return false;
  if (points.some((p) => !(p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1))) return false;
  const p = points.map(({ x, y }) => ({ x: x * aspect, y }));
  const dist = (a, b) => Math.hypot(p[a].x - p[b].x, p[a].y - p[b].y);
  const size = dist(0, 9);
  if (size < 0.04) return false;
  const extended = (tip, pip) => dist(tip, 0) > dist(pip, 0) * 1.25 && dist(tip, pip) > size * 0.45;
  if (!extended(8, 6) || !extended(12, 10)) return false;
  if (dist(16, 0) > dist(14, 0) * 1.1 || dist(20, 0) > dist(18, 0) * 1.1) return false;
  if (dist(8, 12) < size * 0.35) return false;
  const dx1 = p[8].x - p[5].x, dy1 = p[8].y - p[5].y;
  const dx2 = p[12].x - p[9].x, dy2 = p[12].y - p[9].y;
  return dx1 * dx2 > 0 && Math.abs(dx1) > Math.abs(dy1) * 1.4 && Math.abs(dx2) > Math.abs(dy2) * 1.4;
}

/**
 * The app's timings assume about 30 frames a second. A browser on a phone can be
 * much slower, so this eases them to match the real gap between frames.
 * At 60 ms a frame or faster, these are exactly the app's own numbers.
 */
export function pace(frameMs) {
  const slow = frameMs > 60;
  return {
    swipeGap: slow ? Math.min(500, Math.max(150, frameMs * 2.5)) : 150,
    peaceGap: slow ? Math.min(500, Math.max(200, frameMs * 2.5)) : 200,
    swipeMs: slow ? Math.min(1100, Math.max(700, frameMs * 5)) : 700,
    minFrames: frameMs > 110 ? 2 : 3,
    maxStep: slow ? 0.65 : 0.4,
  };
}

export const HOLD_MS = 600;
export const REARM_MS = 500;

export class PeaceDetector {
  #since = null; #last = null; #absent = null; #latched = false; #origin = null;

  pace = pace(33);
  /** 0 to 1: how much of the hold is done. */
  progress = 0;
  get latched() { return this.#latched; }

  /** Returns true once, when the pose has been held long enough. */
  accept(matches, handPresent, center, now) {
    if (this.#last !== null && now - this.#last > this.pace.peaceGap) this.#since = this.#origin = this.#absent = null;
    this.#last = now;
    if (!handPresent) {
      this.#absent ??= now;
      if (now - this.#absent >= REARM_MS) this.#latched = false;
    } else this.#absent = null;
    if (!matches || this.#latched || !center) {
      this.#since = this.#origin = null;
      this.progress = 0;
      return false;
    }
    const o = this.#origin;
    if (!o || Math.hypot(center.x - o.x, center.y - o.y) > 0.07) {
      this.#origin = center;
      this.#since = now;
    }
    this.progress = Math.min(1, (now - this.#since) / HOLD_MS);
    if (now - this.#since >= HOLD_MS) {
      this.#latched = true;
      this.#since = null;
      return true;
    }
    return false;
  }
}

export const centerOf = (points) => ({
  x: points.reduce((s, p) => s + p.x, 0) / points.length,
  y: points.reduce((s, p) => s + p.y, 0) / points.length,
});

const PALM = [0, 5, 9, 13, 17];

/** 21 landmarks → palm centre, size and whether the hand is open, or null if it is not usable. */
export function handFrom(points) {
  if (points?.length !== 21) return null;
  if (points.some((p) => !(p.x >= -0.15 && p.x <= 1.15 && p.y >= -0.15 && p.y <= 1.15))) return null;
  const inside = (i) => points[i].x >= 0 && points[i].x <= 1 && points[i].y >= 0 && points[i].y <= 1;
  if (!PALM.every(inside)) return null;
  const dist = (a, b) => Math.hypot(points[a].x - points[b].x, points[a].y - points[b].y);
  const size = dist(0, 9);
  if (size < 0.04 || size > 0.55) return null;
  const extended = [[8, 6], [12, 10], [16, 14], [20, 18]].every(([tip, pip]) => dist(tip, 0) > dist(pip, 0) * 1.16);
  return {
    center: centerOf(PALM.map((i) => points[i])),
    open: [4, 8, 12, 16, 20].every(inside) && extended && dist(4, 9) > size * 0.6,
    size,
  };
}

export const SWIPE_DISTANCE = 0.15;
export const PALM_MS = 900;
const PALM_JITTER = 0.055, COOLDOWN_MS = 1200, AWAY_MS = 350;

/** Right swipe → 'next', left swipe → 'previous', open palm held still → 'pause'. */
export class SwipeDetector {
  #history = []; #lastSeen = -1; #absent = null; #latched = false; #cooldown = 0; #palmSince = null; #palmOrigin = null;
  pace = pace(33);
  progress = 0;
  get latched() { return this.#latched; }
  readyAt(now) { return !this.#latched && now >= this.#cooldown; }

  accept(hand, now) {
    if (!hand) {
      this.#absent ??= now;
      if (now - this.#absent >= AWAY_MS) this.#latched = false;
      if (this.#lastSeen >= 0 && now - this.#lastSeen > this.pace.swipeGap) this.#clear();
      this.#palmSince = this.#palmOrigin = null;
      this.progress = 0;
      return null;
    }
    if (this.#absent !== null && now - this.#absent >= AWAY_MS) this.#latched = false;
    this.#absent = null;
    if (this.#lastSeen >= 0 && now - this.#lastSeen > this.pace.swipeGap) this.#clear();
    this.#lastSeen = now;
    if (this.#latched || now < this.#cooldown) return null;
    const { center } = hand, prev = this.#history.at(-1);
    if (prev) {
      const ratio = hand.size / prev.hand.size;
      if (Math.hypot(center.x - prev.hand.center.x, center.y - prev.hand.center.y) > this.pace.maxStep || ratio < 0.5 || ratio > 2) this.#clear();
    }
    this.#history.push({ time: now, hand });
    while (now - this.#history[0].time > this.pace.swipeMs) this.#history.shift();
    const h = this.#history, first = h[0];
    const dx = center.x - first.hand.center.x;
    const ys = h.map((f) => f.hand.center.y);
    let path = 0;
    for (let i = 1; i < h.length; i++) path += Math.abs(h[i].hand.center.x - h[i - 1].hand.center.x);
    this.progress = Math.min(1, Math.abs(dx) / SWIPE_DISTANCE);
    if (h.length >= this.pace.minFrames && now - first.time >= 40 && Math.abs(dx) >= SWIPE_DISTANCE
      && Math.max(...ys) - Math.min(...ys) < 0.13 && path > 0 && Math.abs(dx) / path > 0.8) {
      return this.#emit(dx > 0 ? 'next' : 'previous', now);
    }
    const o = this.#palmOrigin;
    if (!hand.open) this.#palmSince = this.#palmOrigin = null;
    else if (!o || Math.hypot(center.x - o.x, center.y - o.y) > PALM_JITTER) {
      this.#palmSince = now;
      this.#palmOrigin = center;
    } else if (now - this.#palmSince >= PALM_MS) return this.#emit('pause', now);
    return null;
  }

  #emit(gesture, now) { this.#latched = true; this.#cooldown = now + COOLDOWN_MS; this.#clear(); return gesture; }
  #clear() { this.#history = []; this.#palmSince = this.#palmOrigin = null; }
}
