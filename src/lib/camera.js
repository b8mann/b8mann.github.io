import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import { matchesPeace, PeaceDetector, SwipeDetector, handFrom, centerOf, pace } from './gesture.js';
import { BONES } from './hand.js';

// Phone graphics chips are unreliable with this tracker, so phones use the processor.
const PHONE = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform));
const MODEL = '/models/hand_landmarker.task';
const TOTAL = 21.7e6; // unpacked size of the two files, for the progress figure

async function download(url, onBytes) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`download failed, ${response.status}`);
  const reader = response.body.getReader(), parts = [];
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    onBytes(value.length);
  }
  return new Blob(parts, { type: url.endsWith('.wasm') ? 'application/wasm' : 'application/octet-stream' });
}

async function loadTracker(onProgress) {
  const files = await FilesetResolver.forVisionTasks('/mediapipe');
  let bytes = 0;
  const count = (n) => { bytes += n; onProgress?.(Math.min(0.99, bytes / TOTAL)); };
  const [wasm, model] = await Promise.all([download(files.wasmBinaryPath, count), download(MODEL, count)]);
  const wasmUrl = URL.createObjectURL(wasm);
  const buffer = new Uint8Array(await model.arrayBuffer());
  const make = (delegate) => HandLandmarker.createFromOptions({ ...files, wasmBinaryPath: wasmUrl }, {
    baseOptions: { modelAssetBuffer: buffer.slice(), delegate },
    canvas: document.createElement('canvas'),
    runningMode: 'VIDEO',
    numHands: 1,
  });
  return { make, free: () => URL.revokeObjectURL(wasmUrl) };
}

export async function startCamera({ mode, onGesture, onStop, onProgress }) {
  const stream = await navigator.mediaDevices.getUserMedia({
    video: { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 }, facingMode: 'user' }, audio: false,
  });
  const video = document.createElement('video');
  let hands, tracker, kind = PHONE ? 'CPU' : 'GPU';
  try {
    tracker = await loadTracker(onProgress);
    hands = await tracker.make(kind).catch((error) => {
      if (kind === 'CPU') throw error;
      kind = 'CPU';
      return tracker.make(kind);
    });
    video.muted = true;
    video.playsInline = true;
    video.setAttribute('playsinline', '');
    video.srcObject = stream;
    await video.play();
  } catch (error) {
    stream.getTracks().forEach((t) => t.stop());
    tracker?.free();
    throw error;
  }

  const panel = document.createElement('div');
  panel.className = 'camera-panel';
  panel.innerHTML = '<canvas width="320" height="240" role="img" aria-label="Your webcam with the tracked hand drawn on it"></canvas><p role="status">Show a hand</p><button type="button">Turn off</button>';
  panel.prepend(video); // iPhones only decode video that is in the page
  document.body.append(panel);
  const canvas = panel.querySelector('canvas'), label = panel.querySelector('p');
  const g = canvas.getContext('2d');

  const peace = new PeaceDetector(), swipe = new SwipeDetector();
  let frame = 0, lastTime = -1, lastTick = 0, flash = null, frameMs = 33, frames = 0, stopped = false, swapping = false;
  const say = (text) => { if (label.textContent !== text) label.textContent = text; };

  // Move from the graphics chip to the processor, once, if the first fails or is too slow.
  async function detectFailed(error) {
    if (kind === 'CPU' || swapping) { if (!swapping) { say('The tracker stopped working.'); cancelAnimationFrame(frame); } console.warn(error); return; }
    swapping = true;
    kind = 'CPU';
    hands.close();
    hands = await tracker.make(kind);
    if (stopped) hands.close();
    lastTick = 0;
    frameMs = 33;
    swapping = false;
  }

  function tick() {
    if (stopped) return;
    frame = requestAnimationFrame(tick);
    if (swapping || video.readyState < 2 || video.currentTime === lastTime) return;
    lastTime = video.currentTime;
    const now = performance.now();
    if (lastTick) frameMs += (Math.min(600, now - lastTick) - frameMs) * 0.2;
    lastTick = now;
    peace.pace = swipe.pace = pace(frameMs);
    if (kind === 'GPU' && ++frames > 15 && frameMs > 100) { detectFailed(new Error('slow')); return; }

    const { videoWidth: vw, videoHeight: vh } = video; // these swap when a phone is turned
    let raw;
    try { raw = hands.detectForVideo(video, now).landmarks[0]; } catch (error) { detectFailed(error); return; }
    const points = raw?.map((p) => ({ x: 1 - p.x, y: p.y })); // mirrored, like the preview
    const hand = handFrom(points);
    const good = Boolean(points && matchesPeace(points, vw / vh));
    const swiping = mode() === 'swipe';
    const detector = swiping ? swipe : peace;
    const fired = swiping ? swipe.accept(hand, now)
      : peace.accept(good, Boolean(points), points ? centerOf(points) : null, now) && 'next';

    const w = canvas.width, h = Math.round((w * vh) / vw);
    if (canvas.height !== h) canvas.height = h;
    g.save(); g.scale(-1, 1); g.drawImage(video, -w, 0, w, h); g.restore();
    if (points) {
      g.lineWidth = 5; g.lineCap = g.lineJoin = 'round';
      g.strokeStyle = (good && !swiping) || detector.latched ? '#ffd21f' : '#fff';
      for (const bone of BONES) {
        g.beginPath();
        bone.forEach((i, n) => g[n ? 'lineTo' : 'moveTo'](points[i].x * w, points[i].y * h));
        g.stroke();
      }
    }
    g.fillStyle = '#ffd21f';
    g.fillRect(0, h - 10, w * (detector.latched ? 1 : detector.progress ?? 0), 10);
    panel.dataset.ms = String(Math.round(frameMs));
    if (fired) flash = { text: { next: 'Next', previous: 'Previous', pause: 'Paused' }[fired], until: now + 1200 };
    say(flash && now < flash.until ? flash.text : detector.latched ? 'Take your hand away to reset'
      : !points ? 'Show a hand'
      : swiping ? (!hand && Math.hypot(points[0].x - points[9].x, points[0].y - points[9].y) > 0.55 ? 'Move your hand back a little' : 'Swipe right out of view')
      : good ? 'Hold it' : 'Turn it sideways, two fingers out');
    if (fired) onGesture(fired);
  }
  tick();

  const stop = () => {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(frame);
    stream.getTracks().forEach((t) => t.stop());
    if (!swapping) hands.close();
    tracker.free();
    panel.remove();
    onStop();
  };
  panel.querySelector('button').addEventListener('click', stop);
  stream.getVideoTracks()[0].addEventListener('ended', stop);
  return stop;
}
