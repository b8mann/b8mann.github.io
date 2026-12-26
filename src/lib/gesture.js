// JavaScript ports of JediFy's GestureDetector.kt (swipes and held palm) and PeaceDetector.kt.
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
const PALM_JITTER = 0.055, COOLDOWN_MS = 1200, AWAY_MS = 350, EXIT_CONFIRM_MS = 60, SPEED_MS = 80;

/**
 * Right swipe → 'next', left swipe → 'previous', open palm held still → 'pause'.
 * A swipe counts only once the hand has carried on out of view.
 */
export class SwipeDetector {
  #history = []; #lastSeen = -1; #absent = null; #latched = false; #cooldown = 0; #palmSince = null; #palmOrigin = null;
  pace = pace(33);
  get latched() { return this.#latched; }
  readyAt(now) { return !this.#latched && now >= this.#cooldown; }

  accept(hand, now) {
    if (!hand) {
      this.#absent ??= now;
      this.#palmSince = this.#palmOrigin = null;
      const exit = this.readyAt(now) ? this.#exitSwipe(now) : null;
      if (exit) return this.#emit(exit, now);
      if (now - this.#absent >= AWAY_MS) this.#latched = false;
      if (this.#lastSeen >= 0 && now - this.#lastSeen > this.#exitWindow) this.#clear();
      return null;
    }
    if (this.#absent !== null && now - this.#absent >= AWAY_MS) this.#latched = false;
    this.#absent = null;
    if (this.#lastSeen >= 0 && now - this.#lastSeen > this.pace.swipeGap) this.#clear();
    this.#lastSeen = now;
    if (!this.readyAt(now)) return null;
    const { center } = hand, prev = this.#history.at(-1);
    if (prev) {
      const ratio = hand.size / prev.hand.size;
      if (Math.hypot(center.x - prev.hand.center.x, center.y - prev.hand.center.y) > this.pace.maxStep || ratio < 0.5 || ratio > 2) this.#clear();
    }
    this.#history.push({ time: now, hand });
    while (now - this.#history[0].time > this.pace.swipeMs) this.#history.shift();
    const o = this.#palmOrigin;
    if (!hand.open) this.#palmSince = this.#palmOrigin = null;
    else if (!o || Math.hypot(center.x - o.x, center.y - o.y) > PALM_JITTER) {
      this.#palmSince = now;
      this.#palmOrigin = center;
    } else if (now - this.#palmSince >= PALM_MS) return this.#emit('pause', now);
    return null;
  }

  get #exitWindow() { return Math.max(AWAY_MS, this.pace.swipeGap); }

  /** The hand is gone: did it leave sideways, or did tracking drop out? Its last speed decides. */
  #exitSwipe(now) {
    const h = this.#history, last = h.at(-1);
    if (h.length < 2) return null;
    const gone = now - last.time;
    if (gone < EXIT_CONFIRM_MS || gone > this.#exitWindow) return null;
    const x = (f) => f.hand.center.x;
    const recent = h.slice(0, -1).findLast((f) => last.time - f.time >= SPEED_MS) ?? h[0];
    const dir = Math.sign(x(last) - x(recent));
    if (!dir) return null;
    // Only the final sweep counts, not the movement that brought the hand into view.
    let start = h.length - 1;
    while (start > 0 && (x(h[start]) - x(h[start - 1])) * dir >= -0.015) start--;
    const sweep = h.slice(start), first = sweep[0];
    if (sweep.length < 2 || last.time - first.time < 25 || (x(last) - x(first)) * dir < SWIPE_DISTANCE) return null;
    const ys = sweep.map((f) => f.hand.center.y);
    if (Math.max(...ys) - Math.min(...ys) >= 0.13) return null;
    const from = recent.time < first.time ? first : recent;
    const reach = x(last) + ((x(last) - x(from)) / Math.max(1, last.time - from.time)) * gone;
    const margin = Math.min(0.25, last.hand.size * 0.6);
    if (dir > 0 && reach >= 1 - margin) return 'next';
    if (dir < 0 && reach <= margin) return 'previous';
    return null;
  }

  #emit(gesture, now) { this.#latched = true; this.#cooldown = now + COOLDOWN_MS; this.#clear(); return gesture; }
  #clear() { this.#history = []; this.#palmSince = this.#palmOrigin = null; }
}
