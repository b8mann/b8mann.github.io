import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import { matchesPeace, PeaceDetector, SwipeDetector, handFrom, centerOf } from './gesture.js';
import { BONES } from './hand.js';

export async function startCamera({ mode, onGesture, onStop }) {
  const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: 'user' }, audio: false });
  let hands;
  try {
    const files = await FilesetResolver.forVisionTasks('/mediapipe');
    const options = (delegate) => ({
      baseOptions: { modelAssetPath: '/models/hand_landmarker.task', delegate },
      runningMode: 'VIDEO',
      numHands: 1,
    });
    hands = await HandLandmarker.createFromOptions(files, options('GPU'))
      .catch(() => HandLandmarker.createFromOptions(files, options('CPU')));
  } catch (error) {
    stream.getTracks().forEach((t) => t.stop());
    throw error;
  }

  const video = Object.assign(document.createElement('video'), { muted: true, playsInline: true, srcObject: stream });
  await video.play();

  const panel = document.createElement('div');
  panel.className = 'camera-panel';
  panel.innerHTML = '<canvas width="320" height="240" role="img" aria-label="Your webcam with the tracked hand drawn on it"></canvas><p role="status">Show a hand</p><button type="button">Turn off</button>';
  document.body.append(panel);
  const canvas = panel.querySelector('canvas'), label = panel.querySelector('p');
  const g = canvas.getContext('2d');
  canvas.height = Math.round((320 * video.videoHeight) / video.videoWidth) || 240;

  const peace = new PeaceDetector(), swipe = new SwipeDetector();
  let frame = 0, lastTime = -1;
  const say = (text) => { if (label.textContent !== text) label.textContent = text; };

  function tick() {
    frame = requestAnimationFrame(tick);
    if (video.currentTime === lastTime) return;
    lastTime = video.currentTime;
    const now = performance.now();
    const raw = hands.detectForVideo(video, now).landmarks[0];
    const points = raw?.map((p) => ({ x: 1 - p.x, y: p.y })); // mirrored, like the preview
    const good = Boolean(points && matchesPeace(points, video.videoWidth / video.videoHeight));
    const swiping = mode() === 'swipe';
    const detector = swiping ? swipe : peace;
    const fired = swiping ? swipe.accept(handFrom(points), now)
      : peace.accept(good, Boolean(points), points ? centerOf(points) : null, now) && 'next';

    const { width: w, height: h } = canvas;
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
    g.fillRect(0, h - 10, w * (detector.latched ? 1 : detector.progress), 10);
    say(detector.latched ? 'Take your hand away to reset' : swiping && points ? 'Swipe left or right' : good ? 'Hold it' : points ? 'Turn it sideways, two fingers out' : 'Show a hand');
    if (fired) onGesture(fired);
  }
  tick();

  const stop = () => {
    cancelAnimationFrame(frame);
    stream.getTracks().forEach((t) => t.stop());
    hands.close();
    panel.remove();
    onStop();
  };
  panel.querySelector('button').addEventListener('click', stop);
  stream.getVideoTracks()[0].addEventListener('ended', stop);
  return stop;
}
