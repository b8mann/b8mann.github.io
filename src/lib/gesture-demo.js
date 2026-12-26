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
  const HINT = { swipe: 'Drag the hand left or right. Hold it still to pause.', peace: 'Hold the button for 600 ms to skip.' };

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

  // Swipe: the drawn hand follows the pointer, or a scripted path when a button is used.
  const s = { detector: new SwipeDetector(), x: 0.5, y: 0.5, held: false, grab: null, script: null, away: 0, side: 1, phase: 'idle', fired: null };
  // The hand is free to cross the whole sign. These are the sign's edges, measured in camera widths.
  const edgesOfSign = () => {
    const sign = (root.closest('.sign') || root).getBoundingClientRect(), r = stage.getBoundingClientRect();
    return { left: (sign.left - r.left) / r.width, right: (sign.right - r.left) / r.width };
  };
  const light = (g) => root.querySelectorAll('[data-way]').forEach((p) => p.classList.toggle('on', p.dataset.way === g));
  function letGo(now) {
    s.held = false;
    s.script = null;
    if (s.fired) { s.phase = 'leave'; s.away = now; } else {
      s.phase = 'back';
      if (s.moved > 0.02) say('Not a swipe yet. Go a bit further, or quicker.');
    }
  }
  function swipeTick(now, dt) {
    if (s.script) {
      const t = (now - s.script.from) / 420;
      s.x = 0.5 + s.script.dir * (0.34 * clamp(t, 0, 1) - 0.12 * Math.sin(clamp(t, 0, 1) * Math.PI) * (1 - clamp(t, 0, 1)));
      if (t >= 1) letGo(now);
    }
    if (s.held) {
      const got = s.detector.accept(handFrom(place(PALM_UP, s.x, s.y)), now);
      if (got) { s.fired = got; act(got); light(got); say(DONE[got]); if (got !== 'pause') s.side = got === 'next' ? 1 : -1; }
      fill(s.fired ? 1 : s.detector.progress);
    } else {
      s.detector.accept(null, now);
      if (s.phase === 'leave') { // the hand leaves the view, which re-arms the detector
        const { left, right } = edgesOfSign();
        s.x = clamp(s.x + s.side * dt * 0.0028, left - 0.35, right + 0.35);
        if (now - s.away > 420 && s.detector.readyAt(now)) { s.phase = 'back'; s.x = right + 0.3; s.y = 0.5; s.fired = null; light(null); fill(0); }
      } else if (s.phase === 'back') {
        const k = 1 - Math.exp(-dt / 130);
        s.x += (0.5 - s.x) * k; s.y += (0.5 - s.y) * k;
        if (Math.abs(s.x - 0.5) < 0.002 && Math.abs(s.y - 0.5) < 0.002) { s.x = s.y = 0.5; s.phase = 'idle'; fill(0); }
      }
    }
    draw(place(PALM_UP, s.x, s.y));
    return s.held || s.phase !== 'idle';
  }
  const busy = () => s.held || s.fired || s.phase === 'leave';
  function begin(script) {
    Object.assign(s, { held: true, phase: 'held', fired: null, moved: 0, script });
    start();
  }
  const at = (e) => { const r = stage.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }; };
  stage.addEventListener('pointerdown', (e) => {
    if (mode !== 'swipe' || e.button !== 0 || busy()) return;
    stage.setPointerCapture(e.pointerId);
    const p = at(e);
    s.grab = { x: p.x - s.x, y: p.y - s.y };
    begin(null);
  });
  stage.addEventListener('pointermove', (e) => {
    if (!s.held || !s.grab) return;
    const p = at(e);
    const { left, right } = edgesOfSign();
    s.x = clamp(p.x - s.grab.x, left, right);
    s.y = clamp(p.y - s.grab.y, 0.1, 0.9);
    s.moved = Math.max(s.moved, Math.abs(s.x - 0.5));
  });
  const drop = () => { if (s.held && s.grab) { s.grab = null; letGo(performance.now()); } };
  stage.addEventListener('pointerup', drop);
  stage.addEventListener('pointercancel', drop);
  const run = (dir) => { if (!busy()) { s.x = s.y = 0.5; begin({ from: performance.now(), dir }); } };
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
    Object.assign(s, { x: 0.5, y: 0.5, held: false, grab: null, script: null, phase: 'idle', fired: null });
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
      say(mode === 'swipe' ? 'Webcam on. Swipe a hand left or right.' : 'Webcam on. Hold a sideways peace sign.');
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
