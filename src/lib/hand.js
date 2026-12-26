// Two poses as 21 landmarks, and the pictogram drawn from them.
const pts = (list) => list.map(([x, y]) => ({ x: x / 100, y: y / 100 }));

export const OPEN = pts([
  [16, 54], [25, 41], [33, 30], [41, 22], [48, 14],
  [47, 37], [62, 33], [73, 30], [84, 27],
  [50, 47], [66, 46], [78, 45], [90, 44],
  [48, 57], [64, 59], [75, 60], [86, 61],
  [44, 67], [57, 71], [66, 74], [74, 77],
]);

export const PEACE = pts([
  [16, 54], [25, 41], [35, 42], [45, 49], [53, 58],
  [47, 37], [61, 30], [72, 24], [84, 18],
  [50, 47], [66, 49], [78, 51], [91, 53],
  [48, 57], [60, 61], [56, 67], [46, 65],
  [44, 67], [54, 72], [50, 77], [42, 74],
]);

export const mix = (a, b, t) => a.map((p, i) => ({ x: p.x + (b[i].x - p.x) * t, y: p.y + (b[i].y - p.y) * t }));

/** The camera view the hand is drawn in. */
export const VIEW = { w: 160, h: 100 };
/** Fingers up instead of sideways. */
export const upright = (p) => p.map(({ x, y }) => ({ x: y, y: 1 - x }));
/** Put a hand in the camera view: cx is where its middle sits, from 0 to 1. Returns 0-1 landmarks. */
export const place = (p, cx, cy = 0.5, scale = 0.96) => p.map(({ x, y }) => ({ x: cx + ((x - 0.5) * scale * VIEW.h) / VIEW.w, y: cy + (y - 0.5) * scale }));

const line = (points, ids) => ids.map((i, n) => `${n ? 'L' : 'M'}${(points[i].x * VIEW.w).toFixed(2)} ${(points[i].y * VIEW.h).toFixed(2)}`).join('');

// A corner of the wrist: across the line from wrist to middle knuckle, and a little behind it.
function wrist(p, side) {
  const dx = (p[9].x - p[0].x) * VIEW.w, dy = (p[9].y - p[0].y) * VIEW.h;
  return { x: p[0].x + (-dy * 0.32 * side - dx * 0.15) / VIEW.w, y: p[0].y + (dx * 0.32 * side - dy * 0.15) / VIEW.h };
}

/** Path data in drawing order: palm, then the fingers, then the thumb on top. */
export const handPaths = (p) => ({
  // Landmark 0 is the middle of the wrist, so give the wrist some width.
  palm: `${line([wrist(p, -1), wrist(p, 1), p[17], p[13], p[9], p[5], p[1]], [0, 1, 2, 3, 4, 5, 6])}Z`,
  fingers: [[17, 18, 19, 20], [13, 14, 15, 16], [9, 10, 11, 12], [5, 6, 7, 8], [1, 2, 3, 4]].map((f) => line(p, f)),
});

export const BONES = [
  [0, 1, 2, 3, 4], [0, 5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [0, 17, 18, 19, 20], [5, 9, 13, 17],
];
