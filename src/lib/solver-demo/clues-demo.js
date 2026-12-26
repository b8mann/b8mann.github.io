// Steps through a solved board: read a clue, cross out boards, prove a suspect.
const OPPOSITE = { innocent: 'a criminal', criminal: 'innocent' };
const fits = (n) => `${n.toLocaleString('en')} of 1,048,576 possible boards still ${n === 1 ? 'fits' : 'fit'}.`;

/** What to show after k steps: { known, target, evidence, title, lead, quotes, count }. */
export function viewAt(board, k) {
  const name = (p) => board.people[p].name, quote = (p) => ({ name: name(p), text: board.clues[p] });
  const known = new Map([[board.start, board.labels[board.start]]]);
  for (const s of board.steps.slice(0, k)) if (s.kind === 'proof') known.set(s.person, s.label);
  const s = board.steps[k - 1];
  if (s.kind === 'clue') return { known, target: null, evidence: [s.person], title: `${name(s.person)} gives a clue`, lead: '', quotes: [quote(s.person)], count: fits(s.after) };
  const n = s.because.length;
  return {
    known, target: s.person, evidence: s.because, title: `${name(s.person)} is ${s.label === 'criminal' ? 'a criminal' : 'innocent'}`,
    lead: `Suppose ${name(s.person)} were ${OPPOSITE[s.label]}. With the cards already open, ${n === 1 ? 'this clue could not be true' : `these ${n} clues could not all be true`}:`,
    quotes: s.because.map(quote), count: k === board.steps.length ? 'All 20 suspects are settled, without a guess.' : fits(s.boards),
  };
}

function el(tag, text, cls) {
  const e = document.createElement(tag);
  if (text) e.textContent = text;
  if (cls) e.className = cls;
  return e;
}

export function mountCluesDemo(root) {
  const $ = (s) => root.querySelector(s);
  const cards = [...root.querySelectorAll('[data-card]')], next = $('[data-next]'), play = $('[data-play]'), fresh = $('[data-new]'), status = $('[data-status]');
  let board = JSON.parse($('[data-board]').textContent), k = 1, timer;

  function draw() {
    const v = viewAt(board, k);
    cards.forEach((card, p) => {
      const label = v.known.get(p), { name, profession } = board.people[p];
      card.className = `card ${label ?? 'unknown'}${p === v.target ? ' target' : ''}${v.evidence.includes(p) ? ' evidence' : ''}`;
      card.querySelector('b').textContent = name;
      card.querySelector('small').textContent = profession;
      card.disabled = !label;
      card.setAttribute('aria-label', `${name}, ${profession}, ${label ?? 'not known yet'}`);
    });
    status.replaceChildren(el('p', v.title, 'title'), ...(v.lead ? [el('p', v.lead)] : []),
      ...v.quotes.map((q) => { const b = el('blockquote'); b.append(el('b', `${q.name}: `), q.text); return b; }), el('p', v.count, 'count'));
    $('[data-step]').textContent = `Step ${k} of ${board.steps.length}`;
    next.textContent = k === board.steps.length ? 'Start again' : 'Next step';
  }
  function stop() {
    clearInterval(timer);
    timer = undefined;
    play.textContent = 'Play';
  }
  function advance() {
    k = k === board.steps.length ? 1 : k + 1;
    draw();
    if (k === board.steps.length) stop();
  }

  next.addEventListener('click', () => { stop(); advance(); });
  play.addEventListener('click', () => {
    if (timer) return stop();
    play.textContent = 'Pause';
    timer = setInterval(advance, 1400);
    advance();
  });
  // A settled suspect takes you back to the step that proved them.
  cards.forEach((card, p) => card.addEventListener('click', () => {
    stop();
    k = Math.max(1, board.steps.findIndex((s) => s.kind === 'proof' && s.person === p) + 1);
    draw();
  }));
  fresh.addEventListener('click', () => {
    stop();
    const buttons = [next, play, fresh, ...cards], worker = new Worker(new URL('./clues-worker.js', import.meta.url), { type: 'module' });
    buttons.forEach((b) => { b.disabled = true; });
    fresh.textContent = 'Making one…';
    const done = () => {
      worker.terminate();
      buttons.forEach((b) => { b.disabled = false; });
      fresh.textContent = 'New board';
    };
    worker.onmessage = (e) => { board = e.data; k = 1; done(); draw(); };
    worker.onerror = () => { done(); draw(); status.prepend(el('p', 'A new board could not be made. Here is the last one.')); };
    worker.postMessage(`sign ${Math.random()}`);
  });
  draw();
  next.disabled = play.disabled = fresh.disabled = false;
}
