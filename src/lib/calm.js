// Heavy work waits for a pause in scrolling, so it never lands in the middle of an animation.
const QUIET = 180;
let last = -Infinity, timer = 0;
const waiting = new Set();
const idle = globalThis.requestIdleCallback ?? ((f) => setTimeout(f, 1));

function check() {
  timer = 0;
  if (!waiting.size) return;
  const left = QUIET - (performance.now() - last);
  if (left > 0) { timer = setTimeout(check, left); return; }
  idle(() => {
    // One job at a time: scrolling may start again between them.
    if (performance.now() - last >= QUIET) {
      const job = waiting.values().next().value;
      waiting.delete(job);
      job?.();
    }
    if (waiting.size) timer ||= setTimeout(check, 0);
  }, { timeout: 600 });
}
globalThis.addEventListener?.('scroll', () => { last = Math.max(last, performance.now()); }, { passive: true });

/** An animation is about to play: hold heavy work back until it is over. */
export function hold(ms) { last = Math.max(last, performance.now() + ms - QUIET); }

/** Run a job once the visitor has stopped scrolling. */
export function whenCalm(job) { waiting.add(job); timer ||= setTimeout(check, 0); }

/** Run a job at the first pause after an element comes within a few screens. */
export function whenNear(el, job, screens = 2.5) {
  const io = new IntersectionObserver((entries) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    io.disconnect();
    whenCalm(job);
  }, { rootMargin: `${screens * 100}%` });
  io.observe(el);
}
