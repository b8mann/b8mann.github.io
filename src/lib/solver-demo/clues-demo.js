// Steps through a solved board: read a clue, then prove a suspect by assuming the opposite.
const be = (label) => (label === 'criminal' ? 'a criminal' : 'innocent');
const OPPOSITE = { innocent: 'criminal', criminal: 'innocent' };
const list = (words) => (words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`);

/** The solver's proof as sentences: [{ text, depth }]. Steps in a row from the same clues are joined. */
export function proofLines(board, { person, label, proof }) {
  const name = (p) => board.people[p].name;
  const says = (clues) => `${list(clues.map((c) => `${name(c)}’s`))} clue${clues.length === 1 ? '' : 's'}`;
  const write = ({ steps, end, split, cases }, depth) => {
    const runs = [];
    for (const s of steps) {
      const last = runs.at(-1);
      if (last && last.label === s.label && String(last.clues) === String(s.clues)) last.people.push(s.person);
      else runs.push({ label: s.label, clues: s.clues, people: [s.person] });
    }
    const out = runs.map((r) => ({ depth, text: `Then ${says(r.clues)} would make ${list(r.people.map(name))} ${r.people.length === 1 ? be(r.label) : r.label === 'criminal' ? 'criminals' : 'innocent'}.` }));
    if (end) out.push({ depth, text: `But then ${says(end.clues)} could not ${end.clues.length === 1 ? 'be' : 'all be'} true.` });
    if (cases) {
      out.push({ depth, text: `${name(split)} would have to be one or the other, and both fail.` });
      cases.forEach((c, i) => out.push({ depth: depth + 1, text: `Say ${name(split)} is ${be(i ? 'innocent' : 'criminal')}.` }, ...write(c, depth + 1)));
    }
    return out;
  };
  return [{ depth: 0, text: `Suppose ${name(person)} were ${be(OPPOSITE[label])}.` }, ...write(proof, 0), { depth: 0, text: `So ${name(person)} is ${be(label)}.` }];
}

/** What to show after k steps: { known, target, evidence, title, quotes, lines, note }. */
export function viewAt(board, k) {
  const name = (p) => board.people[p].name, quote = (p) => ({ name: name(p), text: board.clues[p] });
  const known = new Map([[board.start, board.labels[board.start]]]);
  for (const s of board.steps.slice(0, k)) if (s.kind === 'proof') known.set(s.person, s.label);
  const s = board.steps[k - 1];
  if (s.kind === 'clue') {
    return { known, target: null, evidence: [s.person], title: `${name(s.person)} gives a clue`, quotes: [quote(s.person)], lines: [],
      note: `The solver turns it into logic. It now has ${s.total.clauses.toLocaleString('en')} statements to reason with.` };
  }
  return { known, target: s.person, evidence: s.because, title: `${name(s.person)} is ${be(s.label)}`, quotes: s.because.map(quote), lines: proofLines(board, s),
    note: k === board.steps.length ? 'All 20 suspects are settled, without a guess.' : '' };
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
    const proof = el('ol');
    proof.append(...v.lines.map((l) => { const li = el('li', l.text); li.style.setProperty('--depth', l.depth); return li; }));
    status.replaceChildren(el('p', v.title, 'title'),
      ...v.quotes.map((q) => { const b = el('blockquote'); b.append(el('b', `${q.name}: `), q.text); return b; }),
      ...(v.lines.length ? [proof] : []), ...(v.note ? [el('p', v.note, 'note')] : []));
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
