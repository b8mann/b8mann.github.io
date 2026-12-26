import { matchesPeace, PeaceDetector, SwipeDetector, handFrom, centerOf } from './gesture.js';
import { OPEN, PEACE, VIEW, mix, upright, place, handPaths } from './hand.js';

const PALM_UP = upright(OPEN);
const POSE_MS = 180; // time for the drawn hand to change shape
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function mountGestureDemo(root) {
  const $ = (name) => root.querySelector(`[data-${name}]`);
  const hold = $('hold'), bar = $('bar'), status = $('status'), track = $('track'), playing = $('playing');
  const stage = $('stage'), palms = root.querySelectorAll('[data-palm]'), edges = root.querySelectorAll('[data-edge]');
  const fingers = [...root.querySelectorAll('[data-finger]')];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let mode = 'swipe', song = 1, frame = 0, last = 0;

  const say = (text) => { if (status.textContent !== text) status.textContent = text; };
  const act = (gesture) => {
    if (gesture === 'pause') { playing.textContent = 'Paused'; return; }
    song = gesture === 'next' ? (song % 9) + 1 : ((song + 7) % 9) + 1;
    playing.textContent = 'Playing';
    track.textContent = `sample track ${song}`;
  };
  const DONE = { next: 'Next track.', previous: 'Previous track.', pause: 'Paused. Swipe to play on.' };
  const HINT = { swipe: 'Swipe the hand off the side. Hold it still to pause.', peace: 'Hold the button for 600 ms to skip.' };

  function draw(points) {
    const paths = handPaths(points);
    palms.forEach((el) => el.setAttribute('d', paths.palm));
    edges.forEach((el, i) => el.setAttribute('d', paths.fingers[i]));
    fingers.forEach((el, i) => el.setAttribute('d', paths.fingers[i >> 1]));
  }
  const fill = (v) => { bar.style.transform = `scaleX(${v})`; };
  const start = () => { if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); } };
  function tick(now) {
    const dt = Math.min(50, now - last);
    last = now;
    frame = (mode === 'swipe' ? swipeTick : peaceTick)(now, dt) ? requestAnimationFrame(tick) : 0;
  }

  // Swipe: the drawn hand follows the pointer. Let go while it is moving and it carries on, like a real
  // swipe. The detector sees the whole blue sign as its camera view, so it fires as the hand leaves the sign.
  const s = { detector: new SwipeDetector(), x: 0.5, y: 0.5, v: 0, phase: 'idle', grab: null, trail: [], from: 0, dir: 1, fired: null, moved: 0 };
  const edgesOfSign = () => {
    const sign = (root.closest('.sign') || root).getBoundingClientRect(), r = stage.getBoundingClientRect();
    return { left: (sign.left - r.left) / r.width, right: (sign.right - r.left) / r.width };
  };
  const light = (g) => root.querySelectorAll('[data-way]').forEach((p) => p.classList.toggle('on', p.dataset.way === g));

  // The hand as the detector should see it: its own shape, positioned within the whole sign.
  function handInSign(left, right) {
    const hand = handFrom(place(PALM_UP, 0.5, s.y));
    if (!hand) return null;
    const x = (s.x + hand.center.x - 0.5 - left) / (right - left), half = 0.09 / (right - left);
    return x - half < 0 || x + half > 1 ? null : { ...hand, center: { x, y: hand.center.y } };
  }

  function swipeTick(now, dt) {
    const { left, right } = edgesOfSign();
    if (s.phase === 'windup') { // a small pull back before a scripted swipe
      s.x -= s.dir * dt * 0.0006;
      if (now - s.from > 160) { s.phase = 'fling'; s.v = s.dir * 0.0006; }
    }
    if (s.phase === 'fling') {
      s.v += (Math.sign(s.v) * 0.0032 - s.v) * (1 - Math.exp(-dt / 70));
      s.x = clamp(s.x + s.v * dt, left - 0.4, right + 0.4);
    }
    const looking = s.phase === 'held' || s.phase === 'windup' || s.phase === 'fling';
    const got = s.detector.accept(looking ? handInSign(left, right) : null, now);
    if (got) {
      s.fired = got; act(got); light(got); say(DONE[got]); fill(1);
      if (got !== 'pause') { s.phase = 'gone'; s.from = now; }
    } else if (looking && !s.fired) fill(clamp(Math.abs(s.x - 0.5) / ((s.x > 0.5 ? right : left) - 0.5) * (s.x > 0.5 ? 1 : -1), 0, 1));
    if (s.phase === 'fling' && (s.x <= left - 0.4 || s.x >= right + 0.4) && now - s.from > 900) back(right); // safety: never leave the hand lost
    if (s.phase === 'gone' && now - s.from > 550) back(right);
    if (s.phase === 'back') {
      const k = 1 - Math.exp(-dt / 130);
      s.x += (0.5 - s.x) * k; s.y += (0.5 - s.y) * k;
      if (Math.abs(s.x - 0.5) < 0.002 && Math.abs(s.y - 0.5) < 0.002) { s.x = s.y = 0.5; if (s.detector.readyAt(now)) s.phase = 'idle'; }
    }
    draw(place(PALM_UP, s.x, s.y));
    return s.phase !== 'idle';
  }
  function back(right) { s.phase = 'back'; s.x = right + 0.3; s.y = 0.5; s.fired = null; light(null); fill(0); }
  const free = () => (s.phase === 'idle' || s.phase === 'back') && s.detector.readyAt(performance.now());
  const at = (e) => { const r = stage.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }; };
  stage.addEventListener('pointerdown', (e) => {
    if (mode !== 'swipe' || e.button !== 0 || !free()) return;
    stage.setPointerCapture(e.pointerId);
    const p = at(e);
    Object.assign(s, { phase: 'held', grab: { x: p.x - s.x, y: p.y - s.y }, trail: [], fired: null, moved: 0 });
    start();
  });
  stage.addEventListener('pointermove', (e) => {
    if (s.phase !== 'held' || !s.grab) return;
    const p = at(e), { left, right } = edgesOfSign();
    s.x = clamp(p.x - s.grab.x, left - 0.4, right + 0.4);
    s.y = clamp(p.y - s.grab.y, 0.1, 0.9);
    s.moved = Math.max(s.moved, Math.abs(s.x - 0.5));
    s.trail.push({ x: s.x, t: performance.now() });
    if (s.trail.length > 6) s.trail.shift();
  });
  const drop = () => {
    if (!s.grab) return;
    s.grab = null;
    if (s.phase !== 'held') return;
    const now = performance.now(), a = s.trail.find((p) => now - p.t < 120);
    const speed = a && now - a.t > 8 ? (s.x - a.x) / (now - a.t) : 0;
    if (!s.fired && Math.abs(speed) > 0.0005) { s.phase = 'fling'; s.v = speed; s.from = now; return; }
    if (s.fired) { fill(0); light(null); } else if (s.moved > 0.02) say('Not a swipe yet. The hand has to leave the view.');
    s.phase = 'back';
    s.fired = null;
    fill(0);
  };
  stage.addEventListener('pointerup', drop);
  stage.addEventListener('pointercancel', drop);
  const run = (dir) => {
    if (!free()) return;
    Object.assign(s, { x: 0.5, y: 0.5, phase: 'windup', from: performance.now(), dir, fired: null, moved: 0 });
    start();
  };
  root.querySelectorAll('[data-swipe]').forEach((b) => b.addEventListener('click', () => run(b.dataset.swipe === 'next' ? 1 : -1)));

  // Peace sign: hold the button and the hand makes the pose.
  const p = { detector: new PeaceDetector(), pressed: false, pose: 0, away: 0, leaving: false };
  function peaceTick(now, dt) {
    p.pose = clamp(p.pose + (p.pressed ? dt : -dt) / POSE_MS, 0, 1);
    p.away = clamp(p.away + (p.leaving ? dt : -dt) / 250, 0, 1);
    const points = place(mix(OPEN, PEACE, p.pose * p.pose * (3 - 2 * p.pose)), 0.5 + p.away * (edgesOfSign().right - 0.1));
    const present = p.away < 0.4;
    // The app checks the pose in the camera's own proportions.
    const good = present && matchesPeace(points, VIEW.w / VIEW.h);
    if (p.detector.accept(good, present, present ? centerOf(points) : null, now)) { act('next'); say('Next track. Let go, and the hand leaves to reset.'); }
    draw(points);
    fill(p.detector.latched ? 1 : p.detector.progress);
    if (p.leaving && !p.detector.latched) { p.leaving = false; say('Ready again.'); }
    const more = p.pressed || p.pose > 0 || p.away > 0 || p.leaving;
    if (!more) fill(0);
    return more;
  }
  const press = () => { if (!p.pressed && !p.leaving) { p.pressed = true; say('Holding…'); start(); } };
  const release = () => {
    if (!p.pressed) return;
    p.pressed = false;
    if (p.detector.latched) p.leaving = true; else say('Let go too early. It needs the full 600 ms.');
    start();
  };
  hold.addEventListener('pointerdown', (e) => { if (e.button === 0) { hold.setPointerCapture(e.pointerId); press(); } });
  hold.addEventListener('pointerup', release);
  hold.addEventListener('pointercancel', release);
  hold.addEventListener('contextmenu', (e) => e.preventDefault());
  hold.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); press(); } });
  hold.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') release(); });
  hold.addEventListener('blur', release);

  root.querySelectorAll('[data-pick]').forEach((b) => b.addEventListener('click', () => {
    if (mode === b.dataset.pick) return;
    mode = root.dataset.mode = b.dataset.pick;
    root.querySelectorAll('[data-pick]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    Object.assign(s, { x: 0.5, y: 0.5, grab: null, phase: 'idle', fired: null });
    Object.assign(p, { pressed: false, pose: 0, away: 0, leaving: false });
    s.detector = new SwipeDetector(); p.detector = new PeaceDetector();
    light(null); fill(0); say(HINT[mode]);
    draw(mode === 'swipe' ? place(PALM_UP, 0.5) : place(OPEN, 0.5));
  }));

  // Show one swipe the first time the demo is seen.
  if (!still) {
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      setTimeout(() => { if (mode === 'swipe' && s.phase === 'idle') run(1); }, 500);
    }, { threshold: 0.8 });
    io.observe(stage);
  }

  const camera = $('camera');
  if (!camera) return;
  $('webcam').hidden = false;
  if (!navigator.mediaDevices?.getUserMedia) { // common inside chat and social apps
    camera.hidden = true;
    $('camera-note').textContent = 'To try this with your own hand, open the page in Chrome or Safari. This browser does not allow cameras.';
    return;
  }
  let stop = null;
  camera.addEventListener('click', async () => {
    if (stop) return stop();
    camera.disabled = true;
    camera.textContent = 'Loading hand tracker…';
    try {
      const { startCamera } = await import('./camera.js');
      stop = await startCamera({
        mode: () => mode,
        onProgress: (part) => { camera.textContent = `Loading hand tracker… ${Math.round(part * 100)}%`; },
        onGesture: (g) => { act(g); say(DONE[g]); if (g !== 'pause') window.dispatchEvent(new CustomEvent(`sign:${g}`)); },
        onStop: () => { stop = null; camera.textContent = 'Use my webcam'; say('Webcam off.'); },
      });
      camera.textContent = 'Turn webcam off';
      say(mode === 'swipe' ? 'Webcam on. Swipe a hand right out of view.' : 'Webcam on. Hold a sideways peace sign.');
    } catch (error) {
      camera.textContent = 'Use my webcam';
      say(error?.name === 'NotAllowedError' ? 'Webcam blocked. Allow it in your browser settings, or use the drawn hand.'
        : error?.name === 'NotFoundError' ? 'No webcam found. Use the drawn hand instead.'
        : error?.name === 'NotReadableError' ? 'Another app is using the camera. Close it and try again.'
        : `The hand tracker could not start (${error?.message || error?.name || 'unknown error'}).`);
    }
    camera.disabled = false;
  });
}
